-- Invoice party/payment snapshots + portal client projection.
--
-- Printed invoices must show the supplier/recipient/payment details as they
-- were at issue time. Amounts and GSTIN/state were already stored, but
-- names, addresses, phones, and bank/UPI details were read live from
-- current settings/client rows, so reprints changed after edits. This
-- migration adds snapshot columns, fills them on insert and while the
-- invoice is still a draft (including the draft->sent transition), and
-- backfills existing rows from current settings/clients.
--
-- It also narrows get_portal_bundle's client projection to id/name/company
-- (the portal UI needs nothing else once invoices carry their own bill-to
-- snapshot) and caps invoices/deliverables at the newest 500 rows.

ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS freelancer_name TEXT;
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS freelancer_address TEXT;
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS freelancer_phone TEXT;
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS client_name TEXT;
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS client_company TEXT;
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS client_address TEXT;
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS client_phone TEXT;
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS bank_name TEXT;
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS bank_account_no TEXT;
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS bank_ifsc TEXT;
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS upi_id TEXT;

CREATE OR REPLACE FUNCTION public.fill_invoice_snapshot()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_settings public.workspace_settings%ROWTYPE;
  v_client public.clients%ROWTYPE;
  v_client_id UUID;
BEGIN
  -- Issued invoices never refresh: their snapshot is history.
  IF TG_OP = 'UPDATE' AND OLD.status <> 'draft' THEN
    RETURN NEW;
  END IF;

  SELECT * INTO v_settings FROM public.workspace_settings WHERE workspace_id = NEW.workspace_id;
  SELECT client_id INTO v_client_id FROM public.projects WHERE id = NEW.project_id;
  IF v_client_id IS NOT NULL THEN
    SELECT * INTO v_client FROM public.clients WHERE id = v_client_id;
  END IF;

  NEW.freelancer_name := v_settings.company_name;
  NEW.freelancer_address := v_settings.address;
  NEW.freelancer_phone := v_settings.phone;
  NEW.freelancer_gstin := v_settings.gstin;
  NEW.freelancer_state := v_settings.state;

  NEW.client_name := v_client.name;
  NEW.client_company := v_client.company;
  NEW.client_address := v_client.address;
  NEW.client_phone := v_client.phone;
  NEW.client_gstin := v_client.gstin;
  NEW.client_state := v_client.state;

  NEW.bank_name := v_settings.bank_name;
  NEW.bank_account_no := v_settings.bank_account_no;
  NEW.bank_ifsc := v_settings.bank_ifsc;
  NEW.upi_id := v_settings.upi_id;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS fill_invoice_snapshot_trigger ON public.invoices;
CREATE TRIGGER fill_invoice_snapshot_trigger
  BEFORE INSERT OR UPDATE ON public.invoices
  FOR EACH ROW EXECUTE FUNCTION public.fill_invoice_snapshot();

UPDATE public.invoices i
SET freelancer_name = s.company_name,
    freelancer_address = s.address,
    freelancer_phone = s.phone,
    freelancer_gstin = s.gstin,
    freelancer_state = s.state,
    client_name = c.name,
    client_company = c.company,
    client_address = c.address,
    client_phone = c.phone,
    client_gstin = c.gstin,
    client_state = c.state,
    bank_name = s.bank_name,
    bank_account_no = s.bank_account_no,
    bank_ifsc = s.bank_ifsc,
    upi_id = s.upi_id
FROM public.projects p,
     public.workspace_settings s
LEFT JOIN public.clients c ON c.id = p.client_id
WHERE p.id = i.project_id
  AND s.workspace_id = i.workspace_id
  AND i.freelancer_name IS NULL;

-- Portal bundle: latest definition (20261206000007) with a narrowed client
-- projection and capped invoice/deliverable lists.
CREATE OR REPLACE FUNCTION public.get_portal_bundle(token_val text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_project_id UUID;
  v_workspace_id UUID;
  v_project jsonb;
  v_client jsonb;
  v_settings jsonb;
  v_proposal jsonb;
  v_contract jsonb;
  v_brief jsonb;
  v_invoices jsonb;
  v_deliverables jsonb;
  v_view_count bigint;
  v_last_viewed timestamptz;
BEGIN
  SELECT p.id, p.workspace_id INTO v_project_id, v_workspace_id
  FROM public.projects p
  WHERE (p.portal_token_hash = encode(sha256(token_val::bytea), 'hex')
         OR (p.portal_token_prev_hash = encode(sha256(token_val::bytea), 'hex')
             AND p.portal_token_prev_expires_at > now()))
    AND p.deleted_at IS NULL
    AND public.portal_token_is_live(p.created_at, p.portal_token_expires_at);

  IF v_project_id IS NULL THEN
    RETURN jsonb_build_object(
      'project', NULL, 'client', NULL, 'settings', NULL,
      'proposal', NULL, 'contract', NULL, 'brief', NULL, 'invoices', '[]'::jsonb,
      'deliverables', '[]'::jsonb, 'lastViewedAt', NULL, 'viewCount', 0
    );
  END IF;

  BEGIN
    INSERT INTO public.activity_logs (id, workspace_id, project_id, action, details)
    SELECT gen_random_uuid(), v_workspace_id, v_project_id, 'portal_view', jsonb_build_object('via', 'get_portal_bundle')
    WHERE NOT EXISTS (
      SELECT 1 FROM public.activity_logs
      WHERE project_id = v_project_id
        AND action = 'portal_view'
        AND created_at > now() - interval '1 hour'
    );
  EXCEPTION WHEN OTHERS THEN
    NULL;
  END;

  SELECT to_jsonb(proj) INTO v_project
  FROM (
    SELECT p.id, p.workspace_id, p.client_id, p.name, p.description, p.budget,
           p.timeline_start, p.timeline_end, p.status, p.created_at, p.updated_at
    FROM public.projects p WHERE p.id = v_project_id
  ) proj;

  SELECT to_jsonb(cli) INTO v_client
  FROM (
    SELECT c.id, c.name, c.company
    FROM public.clients c
    WHERE c.id = (SELECT client_id FROM public.projects WHERE id = v_project_id)
      AND c.deleted_at IS NULL
  ) cli;

  SELECT to_jsonb(s) INTO v_settings
  FROM (
    SELECT s.company_name, s.gstin, s.upi_id, s.logo_url, s.state,
           s.address, s.phone, s.bank_name, s.bank_account_no, s.bank_ifsc,
           s.is_gst_registered, s.tax_scheme, s.lut_number
    FROM public.workspace_settings s WHERE s.workspace_id = v_workspace_id
  ) s;

  SELECT to_jsonb(prop) INTO v_proposal
  FROM (
    SELECT prop.id, prop.workspace_id, prop.project_id, prop.introduction,
           prop.scope, prop.pricing, prop.timeline, prop.terms,
           prop.status, prop.created_at, prop.updated_at
    FROM public.proposals prop
    WHERE prop.project_id = v_project_id AND prop.deleted_at IS NULL
      AND prop.status <> 'draft'
  ) prop LIMIT 1;

  SELECT to_jsonb(contr) INTO v_contract
  FROM (
    SELECT contr.id, contr.workspace_id, contr.project_id, contr.title,
           contr.introduction, contr.payment_schedule, contr.terms,
           contr.status, contr.created_at, contr.updated_at
    FROM public.contracts contr
    WHERE contr.project_id = v_project_id AND contr.deleted_at IS NULL
      AND contr.status IN ('sent', 'signed')
  ) contr LIMIT 1;

  SELECT to_jsonb(br) INTO v_brief
  FROM (
    SELECT br.id, br.description, br.goals, br.deadline, br.budget, br.references, br.submitted_at
    FROM public.project_briefs br
    WHERE br.project_id = v_project_id AND br.deleted_at IS NULL
  ) br LIMIT 1;

  SELECT COALESCE(jsonb_agg(to_jsonb(inv) || jsonb_build_object('invoice_items', COALESCE(items, '[]'::jsonb))), '[]'::jsonb)
  INTO v_invoices
  FROM (
    SELECT i.* FROM public.invoices i
    WHERE i.project_id = v_project_id AND i.deleted_at IS NULL AND i.status <> 'draft'
    ORDER BY i.created_at DESC
    LIMIT 500
  ) inv,
  LATERAL (
    SELECT COALESCE(jsonb_agg(to_jsonb(ii.*)), '[]'::jsonb) AS items
    FROM public.invoice_items ii WHERE ii.invoice_id = inv.id
  ) items_holder;

  SELECT COALESCE(jsonb_agg(to_jsonb(d.*)), '[]'::jsonb) INTO v_deliverables
  FROM (
    SELECT d.* FROM public.deliverables d
    WHERE d.project_id = v_project_id AND d.deleted_at IS NULL
    ORDER BY d.created_at DESC
    LIMIT 500
  ) d;

  SELECT COUNT(*)::bigint, MAX(created_at)
  INTO v_view_count, v_last_viewed
  FROM public.activity_logs
  WHERE project_id = v_project_id AND action = 'portal_view';

  RETURN jsonb_build_object(
    'project', v_project, 'client', v_client, 'settings', v_settings,
    'proposal', v_proposal, 'contract', v_contract, 'brief', v_brief, 'invoices', v_invoices,
    'deliverables', v_deliverables,
    'lastViewedAt', v_last_viewed, 'viewCount', v_view_count
  );
END;
$$;
