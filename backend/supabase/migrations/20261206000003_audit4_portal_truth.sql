-- Audit 4 (Wave 1): portal truthfulness.
--
-- 1. get_portal_bundle's proposal projection (20261114184606) dropped
--    pricing/timeline/terms, so the portal rendered a ₹0 proposal value and
--    hid the timeline and terms the client was asked to approve. The UI reads
--    exactly those three fields, so they are projected again.
-- 2. Draft proposals and draft/void contracts were readable in the portal
--    before being sent (approve/sign were gated, reads were not). Reads now
--    match: proposal visible once sent, contract only when sent or signed.
-- 3. submit_portal_brief_feedback wrote revision notes to project_briefs,
--    which no surface renders. The notes now land on the proposal the client
--    was reviewing (client_feedback + status 'revision_requested'), and the
--    RPC fails loudly when there is no sent proposal to attach them to
--    instead of reporting success for a zero-row update.
--
-- Based on the 20261114184606 bundle body (latest full definition), keeping
-- its hash + 30-day grace token lookup unchanged.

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
      'proposal', NULL, 'contract', NULL, 'invoices', '[]'::jsonb,
      'deliverables', '[]'::jsonb, 'lastViewedAt', NULL, 'viewCount', 0
    );
  END IF;

  -- Fire-and-forget view tracking: a failed insert never fails the read.
  BEGIN
    INSERT INTO public.activity_logs (id, workspace_id, project_id, action, details)
    VALUES (gen_random_uuid(), v_workspace_id, v_project_id, 'portal_view', jsonb_build_object('via', 'get_portal_bundle'));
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
    SELECT c.id, c.workspace_id, c.name, c.company, c.email, c.phone,
           c.whatsapp, c.address, c.state, c.gstin, c.currency,
           c.created_at, c.updated_at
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

  SELECT COALESCE(jsonb_agg(to_jsonb(inv) || jsonb_build_object('invoice_items', COALESCE(items, '[]'::jsonb))), '[]'::jsonb)
  INTO v_invoices
  FROM (
    SELECT i.* FROM public.invoices i
    WHERE i.project_id = v_project_id AND i.deleted_at IS NULL AND i.status <> 'draft'
  ) inv,
  LATERAL (
    SELECT COALESCE(jsonb_agg(to_jsonb(ii.*)), '[]'::jsonb) AS items
    FROM public.invoice_items ii WHERE ii.invoice_id = inv.id
  ) items_holder;

  SELECT COALESCE(jsonb_agg(to_jsonb(d.*)), '[]'::jsonb) INTO v_deliverables
  FROM public.deliverables d
  WHERE d.project_id = v_project_id AND d.deleted_at IS NULL;

  SELECT COUNT(*)::bigint, MAX(created_at)
  INTO v_view_count, v_last_viewed
  FROM public.activity_logs
  WHERE project_id = v_project_id AND action = 'portal_view';

  RETURN jsonb_build_object(
    'project', v_project, 'client', v_client, 'settings', v_settings,
    'proposal', v_proposal, 'contract', v_contract, 'invoices', v_invoices,
    'deliverables', v_deliverables,
    'lastViewedAt', v_last_viewed, 'viewCount', v_view_count
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.submit_portal_brief_feedback(token_val text, feedback_val text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_project_id UUID;
  v_workspace_id UUID;
BEGIN
  SELECT p.id, p.workspace_id INTO v_project_id, v_workspace_id
  FROM public.projects p
  WHERE (p.portal_token_hash = encode(sha256(token_val::bytea), 'hex')
         OR (p.portal_token_prev_hash = encode(sha256(token_val::bytea), 'hex')
             AND p.portal_token_prev_expires_at > now()))
    AND p.deleted_at IS NULL
    AND public.portal_token_is_live(p.created_at, p.portal_token_expires_at);

  IF v_project_id IS NULL THEN
    RAISE EXCEPTION 'Invalid portal token';
  END IF;

  -- The notes belong to the proposal under review. Writing them to
  -- project_briefs (the old body) put them where no freelancer surface
  -- renders them, and a project with no brief row still reported success.
  UPDATE public.proposals
  SET client_feedback = feedback_val,
      client_feedback_at = timezone('utc'::text, now()),
      status = 'revision_requested',
      updated_at = timezone('utc'::text, now())
  WHERE project_id = v_project_id
    AND deleted_at IS NULL
    AND status = 'sent';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'No sent proposal awaiting feedback';
  END IF;

  INSERT INTO public.activity_logs (workspace_id, project_id, action, details)
  VALUES (
    v_workspace_id,
    v_project_id,
    'brief_feedback',
    jsonb_build_object('feedback', feedback_val)
  );
END;
$$;
