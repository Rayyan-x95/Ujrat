-- Security hardening round 2 (full-repo audit):
-- 1) Issued invoices: outstanding_balance must always equal
--    GREATEST(total - completed payments, 0) whenever it changes — previously
--    pairing a balance change with a status change skipped the check, letting
--    a client write arbitrary balances (and thus arbitrary portal/Stripe
--    charge amounts). Drafts leaving draft must issue with total > 0 and a
--    faithful balance.
-- 2) Legacy anon portal RPCs: hide drafts like get_portal_bundle does, and
--    match the hashed-token columns (raw portal_token is nulled at rest).
-- 3) submit_portal_payment: normalize pay_method before the UTR rule (case
--    bypass), allow-list methods, require screenshot URLs to be http(s).
-- 4) submit_portal_signature: bound sig_name, allow-list sig_type, bound
--    sig_image — rows are append-only evidence and cannot be cleaned up.
-- 5) get_portal_bundle: per-project throttle (60/min) so a leaked portal
--    token cannot be scripted into repeated full-bundle aggregation.

-- ---------------------------------------------------------------------------
-- 1a. enforce_invoice_immutability: balance guard on ANY status combination.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.enforce_invoice_immutability()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_completed_sum NUMERIC;
BEGIN
  IF OLD.status <> 'draft' THEN
    IF OLD.project_id IS DISTINCT FROM NEW.project_id
       OR OLD.invoice_number IS DISTINCT FROM NEW.invoice_number
       OR OLD.invoice_date IS DISTINCT FROM NEW.invoice_date
       OR OLD.due_date IS DISTINCT FROM NEW.due_date
       OR OLD.notes IS DISTINCT FROM NEW.notes
       OR OLD.gstin IS DISTINCT FROM NEW.gstin
       OR OLD.subtotal IS DISTINCT FROM NEW.subtotal
       OR OLD.cgst IS DISTINCT FROM NEW.cgst
       OR OLD.sgst IS DISTINCT FROM NEW.sgst
       OR OLD.igst IS DISTINCT FROM NEW.igst
       OR OLD.total IS DISTINCT FROM NEW.total
       OR OLD.taxable_amount IS DISTINCT FROM NEW.taxable_amount
       OR OLD.discount_amount IS DISTINCT FROM NEW.discount_amount
       OR OLD.discount_type IS DISTINCT FROM NEW.discount_type
       OR OLD.discount_scope IS DISTINCT FROM NEW.discount_scope
       OR OLD.cess_amount IS DISTINCT FROM NEW.cess_amount
       OR OLD.tds_section IS DISTINCT FROM NEW.tds_section
       OR OLD.tds_rate IS DISTINCT FROM NEW.tds_rate
       OR OLD.tds_amount IS DISTINCT FROM NEW.tds_amount
       OR OLD.net_receivable IS DISTINCT FROM NEW.net_receivable
       OR OLD.round_off IS DISTINCT FROM NEW.round_off
       OR OLD.currency IS DISTINCT FROM NEW.currency
       OR OLD.exchange_rate IS DISTINCT FROM NEW.exchange_rate
       OR OLD.inr_total IS DISTINCT FROM NEW.inr_total
       OR OLD.supply_type IS DISTINCT FROM NEW.supply_type
       OR OLD.tax_scheme IS DISTINCT FROM NEW.tax_scheme
       OR OLD.freelancer_gstin IS DISTINCT FROM NEW.freelancer_gstin
       OR OLD.client_gstin IS DISTINCT FROM NEW.client_gstin
       OR OLD.freelancer_state IS DISTINCT FROM NEW.freelancer_state
       OR OLD.client_state IS DISTINCT FROM NEW.client_state
       OR OLD.is_interstate IS DISTINCT FROM NEW.is_interstate
       OR OLD.is_zero_rated IS DISTINCT FROM NEW.is_zero_rated
       OR OLD.is_reverse_charge IS DISTINCT FROM NEW.is_reverse_charge
       OR OLD.prefix IS DISTINCT FROM NEW.prefix
       OR OLD.year IS DISTINCT FROM NEW.year
       OR OLD.serial_number IS DISTINCT FROM NEW.serial_number
       OR OLD.revision_number IS DISTINCT FROM NEW.revision_number
    THEN
      RAISE EXCEPTION 'Issued invoices are financially immutable and cannot be modified';
    END IF;

    -- outstanding_balance may only ever hold the faithful recomputation:
    -- total minus completed (non-deleted) payments, clamped at zero. This
    -- applies on every status combination — pairing a balance change with a
    -- status change must not skip the check (settlement RPCs write exactly
    -- this value under the invoice lock, so they pass).
    IF OLD.outstanding_balance IS DISTINCT FROM NEW.outstanding_balance THEN
      SELECT COALESCE(SUM(amount), 0) INTO v_completed_sum
      FROM public.payments
      WHERE invoice_id = NEW.id AND status = 'completed' AND deleted_at IS NULL;
      IF NEW.outstanding_balance IS DISTINCT FROM GREATEST(NEW.total - v_completed_sum, 0) THEN
        RAISE EXCEPTION 'Invoice balance must equal total minus completed payments';
      END IF;
    END IF;
  END IF;

  -- F19: settled invoices cannot be erased.
  IF OLD.deleted_at IS NULL AND NEW.deleted_at IS NOT NULL THEN
    IF NEW.status = 'paid' THEN
      RAISE EXCEPTION 'Paid invoices cannot be deleted';
    END IF;
    SELECT COALESCE(SUM(amount), 0) INTO v_completed_sum
    FROM public.payments
    WHERE invoice_id = NEW.id AND status = 'completed' AND deleted_at IS NULL;
    IF v_completed_sum > 0 THEN
      RAISE EXCEPTION 'Invoices with completed payments cannot be deleted';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

-- ---------------------------------------------------------------------------
-- 1b. validate_invoice_status_transition: drafts can only leave draft with
-- a positive total and a faithful outstanding balance.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.validate_invoice_status_transition()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_completed_sum NUMERIC;
BEGIN
  IF OLD.status = NEW.status THEN
    RETURN NEW;
  END IF;

  -- Disallow arbitrary moves out of terminal 'paid' or 'cancelled' status
  IF OLD.status = 'paid' AND NEW.status <> 'paid' THEN
    RAISE EXCEPTION 'Cannot change status of a paid invoice';
  END IF;

  IF OLD.status = 'cancelled' AND NEW.status <> 'cancelled' THEN
    RAISE EXCEPTION 'Cannot change status of a cancelled invoice';
  END IF;

  -- Issuing (leaving draft) requires a positive total and a balance that
  -- matches completed payments, so a draft can never be sent with arbitrary
  -- money figures attached.
  IF OLD.status = 'draft' THEN
    IF NEW.total IS NULL OR NEW.total <= 0 THEN
      RAISE EXCEPTION 'Cannot issue an invoice with a non-positive total';
    END IF;
    SELECT COALESCE(SUM(amount), 0) INTO v_completed_sum
    FROM public.payments
    WHERE invoice_id = NEW.id AND status = 'completed' AND deleted_at IS NULL;
    IF NEW.outstanding_balance IS DISTINCT FROM GREATEST(NEW.total - v_completed_sum, 0) THEN
      RAISE EXCEPTION 'Invoice balance must equal total minus completed payments';
    END IF;
  END IF;

  -- When status changes to paid, assert full settlement
  IF NEW.status = 'paid' THEN
    SELECT COALESCE(SUM(amount), 0) INTO v_completed_sum
    FROM public.payments
    WHERE invoice_id = NEW.id AND status = 'completed' AND deleted_at IS NULL;

    IF v_completed_sum < NEW.total THEN
      RAISE EXCEPTION 'Cannot mark invoice as paid: completed payments (%) do not cover total (%)',
        v_completed_sum, NEW.total;
    END IF;

    NEW.outstanding_balance := 0;
  END IF;

  RETURN NEW;
END;
$$;

-- ---------------------------------------------------------------------------
-- 2. Legacy anon portal RPCs: bundle-equivalent filters + hashed tokens.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_portal_proposal(token_val text)
RETURNS SETOF public.proposals
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT prop.* FROM public.proposals prop
  JOIN public.projects p ON p.id = prop.project_id
  WHERE (p.portal_token_hash = encode(sha256(token_val::bytea), 'hex')
         OR (p.portal_token_prev_hash = encode(sha256(token_val::bytea), 'hex')
             AND p.portal_token_prev_expires_at > now()))
    AND p.deleted_at IS NULL
    AND prop.deleted_at IS NULL
    AND prop.status <> 'draft'
    AND public.portal_token_is_live(p.created_at, p.portal_token_expires_at);
END;
$$;

CREATE OR REPLACE FUNCTION public.get_portal_contract(token_val text)
RETURNS SETOF public.contracts
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT contr.* FROM public.contracts contr
  JOIN public.projects p ON p.id = contr.project_id
  WHERE (p.portal_token_hash = encode(sha256(token_val::bytea), 'hex')
         OR (p.portal_token_prev_hash = encode(sha256(token_val::bytea), 'hex')
             AND p.portal_token_prev_expires_at > now()))
    AND p.deleted_at IS NULL
    AND contr.deleted_at IS NULL
    AND contr.status IN ('sent', 'signed')
    AND public.portal_token_is_live(p.created_at, p.portal_token_expires_at);
END;
$$;

CREATE OR REPLACE FUNCTION public.get_portal_invoice_items(token_val text)
RETURNS SETOF public.invoice_items
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT ii.* FROM public.invoice_items ii
  JOIN public.invoices inv ON inv.id = ii.invoice_id
  JOIN public.projects p ON p.id = inv.project_id
  WHERE (p.portal_token_hash = encode(sha256(token_val::bytea), 'hex')
         OR (p.portal_token_prev_hash = encode(sha256(token_val::bytea), 'hex')
             AND p.portal_token_prev_expires_at > now()))
    AND p.deleted_at IS NULL
    AND inv.deleted_at IS NULL
    AND inv.status <> 'draft'
    -- public.invoice_items has no deleted_at column; do not filter it
    AND public.portal_token_is_live(p.created_at, p.portal_token_expires_at);
END;
$$;

-- ---------------------------------------------------------------------------
-- 3. submit_portal_payment: method normalization + allow-list, screenshot
-- scheme check. (Body otherwise unchanged from 20261123000001.)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.submit_portal_payment(
  token_val text,
  invoice_id_val uuid,
  amt numeric,
  pay_method text,
  tx_ref text,
  p_screenshot_url text DEFAULT NULL,
  p_notes text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_project_id UUID;
  v_workspace_id UUID;
  v_invoice_exists BOOLEAN;
  v_invoice_status TEXT;
  v_invoice_total NUMERIC;
  v_outstanding_balance NUMERIC;
  v_recent_attempts INT;
  v_method TEXT;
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

  IF amt IS NULL OR amt <= 0 THEN
    RAISE EXCEPTION 'Payment amount must be greater than zero';
  END IF;

  -- Paise precision: NUMERIC(12,2) would silently round sub-paise input.
  IF amt <> round(amt, 2) THEN
    RAISE EXCEPTION 'Payment amount must have at most 2 decimal places';
  END IF;

  IF tx_ref IS NULL OR btrim(tx_ref) = '' OR char_length(btrim(tx_ref)) > 64 THEN
    RAISE EXCEPTION 'A valid transaction reference is required';
  END IF;

  -- Normalize before every method rule: 'upi'/' UPI ' must not bypass the
  -- UTR check, and only known methods may create claims at all.
  v_method := upper(btrim(COALESCE(pay_method, '')));
  IF v_method NOT IN ('UPI', 'BANK_TRANSFER', 'CARD', 'CASH', 'OTHER') THEN
    RAISE EXCEPTION 'Unsupported payment method';
  END IF;

  -- One shared UTR rule with the UI: UPI references are exactly 12 digits.
  IF v_method = 'UPI' AND btrim(tx_ref) !~ '^\d{12}$' THEN
    RAISE EXCEPTION 'UPI payments require a 12-digit UTR number';
  END IF;

  -- Screenshot proof is rendered to the freelancer as a link: only http(s).
  IF p_screenshot_url IS NOT NULL AND btrim(p_screenshot_url) <> ''
     AND btrim(p_screenshot_url) !~ '^https?://' THEN
    RAISE EXCEPTION 'Screenshot URL must be an http(s) link';
  END IF;

  SELECT total, COALESCE(outstanding_balance, total), status, EXISTS(
    SELECT 1 FROM public.invoices
    WHERE id = invoice_id_val
      AND project_id = v_project_id
      AND deleted_at IS NULL
  ) INTO v_invoice_total, v_outstanding_balance, v_invoice_status, v_invoice_exists
  FROM public.invoices
  WHERE id = invoice_id_val
  FOR UPDATE;

  IF v_invoice_exists IS NOT TRUE THEN
    RAISE EXCEPTION 'Invoice does not belong to the verified project';
  END IF;

  IF amt > v_outstanding_balance THEN
    RAISE EXCEPTION 'Payment amount (%) exceeds outstanding balance (%)', amt, v_outstanding_balance;
  END IF;

  IF v_invoice_status = 'draft' THEN
    RAISE EXCEPTION 'Invoice has not been issued yet';
  ELSIF v_invoice_status = 'paid' THEN
    RAISE EXCEPTION 'Invoice is already paid';
  ELSIF v_invoice_status = 'cancelled' THEN
    RAISE EXCEPTION 'Invoice is cancelled';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.payments
    WHERE invoice_id = invoice_id_val
      AND workspace_id = v_workspace_id
      AND deleted_at IS NULL
      AND status IN ('pending', 'pending_verification')
  ) THEN
    RAISE EXCEPTION 'A payment for this invoice is already awaiting verification';
  END IF;

  IF EXISTS(SELECT 1 FROM public.payments WHERE workspace_id = v_workspace_id AND transaction_reference = tx_ref) OR
     EXISTS(SELECT 1 FROM public.payment_attempts WHERE workspace_id = v_workspace_id AND utr_number = tx_ref) THEN
    RAISE EXCEPTION 'Duplicate transaction reference (UTR) already used';
  END IF;

  SELECT COUNT(*) INTO v_recent_attempts
  FROM public.payment_attempts
  WHERE invoice_id = invoice_id_val
    AND workspace_id = v_workspace_id
    AND attempted_at > now() - interval '10 minutes';

  IF v_recent_attempts >= 5 THEN
    RAISE EXCEPTION 'Too many payment submissions for this invoice. Please try again in a few minutes.';
  END IF;

  BEGIN
    INSERT INTO public.payments (id, workspace_id, invoice_id, amount, payment_method, transaction_reference, status, payment_date)
    VALUES (gen_random_uuid(), v_workspace_id, invoice_id_val, amt, v_method, tx_ref, 'pending', now());

    INSERT INTO public.payment_attempts (id, workspace_id, invoice_id, utr_number, amount, status, attempted_at, screenshot_url, notes)
    VALUES (gen_random_uuid(), v_workspace_id, invoice_id_val, tx_ref, amt, 'pending_verification', now(),
            NULLIF(btrim(p_screenshot_url), ''), NULLIF(btrim(p_notes), ''));
  EXCEPTION WHEN unique_violation THEN
    RAISE EXCEPTION 'Duplicate transaction reference (UTR) already used';
  END;

  UPDATE public.invoices
  SET status = 'pending_verification', updated_at = now()
  WHERE id = invoice_id_val;

  INSERT INTO public.activity_logs (id, workspace_id, project_id, action, details)
  VALUES (
    gen_random_uuid(), v_workspace_id, v_project_id, 'Payment Submitted',
    jsonb_build_object('invoice_id', invoice_id_val, 'amount', amt, 'transaction_reference', tx_ref)
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.submit_portal_payment(text, uuid, numeric, text, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_portal_payment(text, uuid, numeric, text, text, text, text) TO anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 4. submit_portal_signature: bound the evidence fields (append-only rows
-- can never be cleaned up afterwards).
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.submit_portal_signature(
  token_val text,
  sig_name text,
  ip_addr text DEFAULT NULL,
  sig_image text DEFAULT NULL,
  sig_type text DEFAULT 'drawn'
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_project_id UUID;
  v_workspace_id UUID;
  v_contract_id UUID;
  v_freelancer_profile_id UUID;
  v_project_name TEXT;
  v_client_name TEXT;
  v_headers jsonb;
  v_xff_parts text[];
  v_server_ip TEXT;
  v_inserted_id UUID;
  v_sig_type TEXT;
BEGIN
  IF sig_name IS NULL OR char_length(btrim(sig_name)) < 2 THEN
    RAISE EXCEPTION 'Signature name is required';
  END IF;

  IF char_length(sig_name) > 200 THEN
    RAISE EXCEPTION 'Signature name is too long';
  END IF;

  v_sig_type := lower(btrim(COALESCE(sig_type, 'drawn')));
  IF v_sig_type NOT IN ('drawn', 'typed') THEN
    RAISE EXCEPTION 'Unsupported signature type';
  END IF;

  IF sig_image IS NOT NULL AND char_length(sig_image) > 524288 THEN
    RAISE EXCEPTION 'Signature image is too large';
  END IF;

  SELECT p.id, p.workspace_id, p.name, cl.name INTO v_project_id, v_workspace_id, v_project_name, v_client_name
  FROM public.projects p
  JOIN public.clients cl ON cl.id = p.client_id
  WHERE (p.portal_token_hash = encode(sha256(token_val::bytea), 'hex')
         OR (p.portal_token_prev_hash = encode(sha256(token_val::bytea), 'hex')
             AND p.portal_token_prev_expires_at > now()))
    AND p.deleted_at IS NULL
    AND public.portal_token_is_live(p.created_at, p.portal_token_expires_at);

  IF v_project_id IS NULL THEN
    RAISE EXCEPTION 'Invalid or expired portal token';
  END IF;

  -- A client can only sign a contract that was sent (or one already signed,
  -- for idempotent re-signing); draft/void contracts are not signable.
  SELECT c.id INTO v_contract_id
  FROM public.contracts c
  WHERE c.project_id = v_project_id
    AND c.deleted_at IS NULL
    AND c.status IN ('sent', 'signed');

  IF v_contract_id IS NULL THEN
    RAISE EXCEPTION 'Contract is not available for signing';
  END IF;

  -- Legal-signature IP evidence must not be client-supplied. PostgREST
  -- exposes the request headers; the edge proxy appends the real client IP
  -- last, so the last x-forwarded-for entry is the unspoofable one. The
  -- ip_addr parameter is kept for cached clients but deliberately ignored.
  v_headers := COALESCE(current_setting('request.headers', true)::jsonb, '{}'::jsonb);
  v_xff_parts := regexp_split_to_array(COALESCE(v_headers->>'x-forwarded-for', ''), '\s*,\s*');
  v_server_ip := COALESCE(NULLIF(btrim(v_xff_parts[array_upper(v_xff_parts, 1)]), ''), 'unknown');

  SELECT w.profile_id INTO v_freelancer_profile_id
  FROM public.workspaces w
  WHERE w.id = v_workspace_id;

  INSERT INTO public.contract_signatures (
    id, workspace_id, contract_id, signature_name, signature_image,
    signature_type, ip_address, signature_date
  ) VALUES (
    gen_random_uuid(), v_workspace_id, v_contract_id, sig_name, sig_image,
    v_sig_type, v_server_ip, now()
  )
  ON CONFLICT (contract_id) DO NOTHING
  RETURNING id INTO v_inserted_id;

  UPDATE public.contracts
  SET status = 'signed', updated_at = now()
  WHERE id = v_contract_id;

  -- Only advance the project from its valid predecessor. A project that has
  -- already moved on keeps its status instead of raising and rolling the
  -- signature insert away.
  UPDATE public.projects
  SET status = 'contract_signed', updated_at = now()
  WHERE id = v_project_id AND status = 'approved';

  -- Audit log only for the call that stored the signature. A re-sign keeps
  -- the first row, so logging the caller's name/image here would attribute
  -- signing to evidence that was never saved.
  IF v_inserted_id IS NOT NULL THEN
    INSERT INTO public.activity_logs (
      workspace_id, profile_id, project_id, action, details
    ) VALUES (
      v_workspace_id, v_freelancer_profile_id, v_project_id,
      'contract_signed_by_client',
      jsonb_build_object(
        'signature_name', sig_name,
        'signature_type', v_sig_type,
        'contract_id', v_contract_id,
        'project_name', v_project_name,
        'client_name', v_client_name,
        'signed_at', now(),
        'has_signature_image', (sig_image IS NOT NULL)
      )
    );
  END IF;

  RETURN NULL;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.submit_portal_signature(text, text, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_portal_signature(text, text, text, text, text) TO anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 5. get_portal_bundle throttle: 60 bundle builds per project per minute.
-- One row per project (upsert), so storage stays bounded by project count.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.portal_bundle_throttle (
  project_id uuid PRIMARY KEY,
  window_start timestamptz NOT NULL DEFAULT date_trunc('minute', now()),
  hits integer NOT NULL DEFAULT 0
);

ALTER TABLE public.portal_bundle_throttle ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.portal_bundle_throttle FROM PUBLIC, anon, authenticated;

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
  v_hits integer;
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

  INSERT INTO public.portal_bundle_throttle (project_id, window_start, hits)
  VALUES (v_project_id, date_trunc('minute', now()), 1)
  ON CONFLICT (project_id) DO UPDATE
  SET window_start = CASE
        WHEN public.portal_bundle_throttle.window_start < date_trunc('minute', now())
        THEN date_trunc('minute', now()) ELSE public.portal_bundle_throttle.window_start END,
      hits = CASE
        WHEN public.portal_bundle_throttle.window_start < date_trunc('minute', now()) THEN 1
        ELSE public.portal_bundle_throttle.hits + 1 END
  RETURNING hits INTO v_hits;

  IF v_hits > 60 THEN
    RAISE EXCEPTION 'Too many portal requests. Please try again shortly.';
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
