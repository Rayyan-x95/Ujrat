-- Audit 4 (Wave 2): settlement choke points.
--
-- 1. reconcile_gateway_payment settled DRAFT invoices. The manual path
--    refuses drafts, but the gateway RPC only denied paid/cancelled/
--    pending_verification, so a checkout completed after an invoice was
--    reverted to draft booked real money against a document that was never
--    issued. Draft joins the deny-list, after the idempotency check so
--    replays of already-settled transactions stay no-ops.
-- 2. approve_portal_proposal set the project to 'approved' unconditionally.
--    Re-sending an already-approved proposal (nothing blocked the save)
--    made the client's approval die on the status-transition trigger with a
--    raw database error. The project update is now guarded to the
--    'proposal' predecessor and fails with a readable message otherwise.
--    This copy also spells the token lookup with the current hash + grace
--    predicate instead of relying on the string-rewrite migrations.

CREATE OR REPLACE FUNCTION public.reconcile_gateway_payment(
  p_invoice_id UUID,
  p_amount NUMERIC,
  p_transaction_id TEXT,
  p_gateway TEXT,
  p_metadata JSONB DEFAULT '{}'::jsonb
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_invoice RECORD;
  v_existing_payment_id UUID;
  v_payment_id UUID;
  v_new_balance NUMERIC;
  v_new_status TEXT;
BEGIN
  IF p_amount IS NULL OR p_amount <= 0 THEN
    RAISE EXCEPTION 'Payment amount must be greater than zero';
  END IF;

  IF p_transaction_id IS NULL OR btrim(p_transaction_id) = '' THEN
    RAISE EXCEPTION 'Transaction id is required';
  END IF;

  SELECT * INTO v_invoice
  FROM public.invoices
  WHERE id = p_invoice_id AND deleted_at IS NULL
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invoice with ID % not found', p_invoice_id;
  END IF;

  -- Idempotency scoped to this invoice comes BEFORE the status guards: a
  -- replayed event for a transaction that already settled is a no-op no
  -- matter what happened to the invoice since (partial settlement, a later
  -- UPI claim). A transaction id bound to a DIFFERENT invoice in the same
  -- workspace is a replay/confusion and still fails below.
  SELECT id INTO v_existing_payment_id
  FROM public.payments
  WHERE invoice_id = p_invoice_id AND transaction_reference = p_transaction_id;

  IF v_existing_payment_id IS NOT NULL THEN
    RETURN jsonb_build_object(
      'success', true,
      'idempotent', true,
      'message', 'Transaction already reconciled',
      'payment_id', v_existing_payment_id
    );
  END IF;

  IF v_invoice.status = 'paid' THEN
    RAISE EXCEPTION 'Invoice is already fully settled';
  END IF;

  IF v_invoice.status = 'cancelled' THEN
    RAISE EXCEPTION 'Cancelled invoices cannot be reconciled';
  END IF;

  -- A draft was never issued (no GST snapshot, no demand on the client);
  -- gateway money must not settle it into existence.
  IF v_invoice.status = 'draft' THEN
    RAISE EXCEPTION 'Draft invoices cannot be reconciled';
  END IF;

  -- A UPI claim is awaiting manual review: settling here too would double-
  -- count the money. The webhook treats this as a business conflict (200).
  IF v_invoice.status = 'pending_verification' THEN
    RAISE EXCEPTION 'Invoice has a payment awaiting verification';
  END IF;

  -- UTR uniqueness is workspace-scoped (20261114184606): a reference reused
  -- in another workspace is legitimate, within this workspace it is a replay.
  IF EXISTS (
    SELECT 1 FROM public.payments
    WHERE transaction_reference = p_transaction_id
      AND invoice_id <> p_invoice_id
      AND workspace_id = v_invoice.workspace_id
  ) THEN
    RAISE EXCEPTION 'Transaction id already reconciled against a different invoice';
  END IF;

  IF p_amount > COALESCE(v_invoice.outstanding_balance, v_invoice.total) THEN
    RAISE EXCEPTION 'Reconciliation amount (%) exceeds outstanding balance (%)',
      p_amount, COALESCE(v_invoice.outstanding_balance, v_invoice.total);
  END IF;

  BEGIN
    INSERT INTO public.payments (
      workspace_id,
      invoice_id,
      amount,
      payment_method,
      transaction_reference,
      status,
      notes
    ) VALUES (
      v_invoice.workspace_id,
      v_invoice.id,
      p_amount,
      COALESCE(p_gateway, 'gateway_webhook'),
      p_transaction_id,
      'completed',
      'Automated reconciliation via ' || COALESCE(p_gateway, 'webhook')
    ) RETURNING id INTO v_payment_id;
  EXCEPTION WHEN unique_violation THEN
    SELECT id INTO v_existing_payment_id
    FROM public.payments
    WHERE invoice_id = p_invoice_id AND transaction_reference = p_transaction_id;

    RETURN jsonb_build_object(
      'success', true,
      'idempotent', true,
      'message', 'Transaction already reconciled',
      'payment_id', v_existing_payment_id
    );
  END;

  v_new_balance := GREATEST(0, COALESCE(v_invoice.outstanding_balance, v_invoice.total) - p_amount);
  v_new_status := CASE WHEN v_new_balance = 0 THEN 'paid' ELSE 'partially_paid' END;

  UPDATE public.invoices
  SET outstanding_balance = v_new_balance,
      status = v_new_status,
      updated_at = now()
  WHERE id = v_invoice.id;

  INSERT INTO public.financial_audit_trail (
    workspace_id,
    invoice_id,
    payment_id,
    event_type,
    amount,
    details
  ) VALUES (
    v_invoice.workspace_id,
    v_invoice.id,
    v_payment_id,
    'gateway_reconcile',
    p_amount,
    jsonb_build_object(
      'gateway', p_gateway,
      'transaction_id', p_transaction_id,
      'new_balance', v_new_balance,
      'new_status', v_new_status,
      'metadata', p_metadata
    )
  );

  RETURN jsonb_build_object(
    'success', true,
    'idempotent', false,
    'payment_id', v_payment_id,
    'invoice_id', v_invoice.id,
    'reconciled_amount', p_amount,
    'new_balance', v_new_balance,
    'invoice_status', v_new_status
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.approve_portal_proposal(token_val text)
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

  UPDATE public.proposals
  SET status = 'approved',
      updated_at = timezone('utc'::text, now())
  WHERE project_id = v_project_id
    AND status = 'sent'
    AND deleted_at IS NULL;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'No sent proposal to approve for this project';
  END IF;

  -- Only a project still in 'proposal' may advance. Anything else (already
  -- approved, contract signed, in progress) means the proposal was re-sent
  -- after the workflow moved on; failing here with a readable message beats
  -- the transition trigger's raw error, and the whole approval rolls back.
  UPDATE public.projects
  SET status = 'approved',
      updated_at = timezone('utc'::text, now())
  WHERE id = v_project_id
    AND status = 'proposal';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Project is not awaiting proposal approval';
  END IF;

  INSERT INTO public.activity_logs (workspace_id, project_id, action, details)
  VALUES (
    v_workspace_id,
    v_project_id,
    'proposal_approved',
    jsonb_build_object('approved_at', now())
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.approve_portal_proposal(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.approve_portal_proposal(text) TO anon, authenticated, service_role;
