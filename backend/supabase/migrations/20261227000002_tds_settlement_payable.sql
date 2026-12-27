-- TDS settlement fix (2026-12-27 audit, must-fix):
--
-- The tax engine computes grand_total WITHOUT TDS and
-- net_receivable = grand_total - tds_amount. The app stored
-- total = grand_total and outstanding_balance = grand_total, and every
-- settlement guard keyed off total/outstanding_balance. net_receivable was
-- display-only. Result: a client who did what Indian payers do — deducted
-- TDS and paid the net — left the invoice permanently partially_paid
-- ("completed payments do not cover invoice total"), and the portal kept
-- presenting the TDS delta as still payable, i.e. a double-charge prompt
-- at a client who already settled net and holds the TDS certificate.
--
-- One rule now applies everywhere settlement happens: the payable is
--   payable = GREATEST(total - tds_amount, 0)
-- (equal to total when no TDS applies, so non-TDS behaviour is unchanged).
-- The app stores outstanding_balance = net_receivable at create/edit, so
-- outstanding_balance IS the payable from day one; reconcile_gateway_payment
-- and submit_portal_payment already key off outstanding_balance and need no
-- change. This migration moves the three total-keyed guards onto the same
-- rule: enforce_invoice_immutability (balance guard), 
-- validate_invoice_status_transition (issue + mark-paid guards) and
-- verify_payment_transactional (coverage + recomputation).
--
-- Pre-launch product: no production invoices carry TDS yet, so no data
-- backfill is needed. An invoice issued before this migration with TDS set
-- keeps outstanding = total; its next settlement event recomputes onto the
-- new rule.

-- ---------------------------------------------------------------------------
-- 1. enforce_invoice_immutability: balance guard on ANY status combination.
--    Balance is now measured against the payable, not the gross total.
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
    -- the payable (total less TDS, clamped at zero) minus completed
    -- (non-deleted) payments, clamped at zero. TDS is a deduction the client
    -- has already made, not a payment still owed. This applies on every
    -- status combination — pairing a balance change with a status change
    -- must not skip the check (settlement RPCs write exactly this value
    -- under the invoice lock, so they pass).
    IF OLD.outstanding_balance IS DISTINCT FROM NEW.outstanding_balance THEN
      SELECT COALESCE(SUM(amount), 0) INTO v_completed_sum
      FROM public.payments
      WHERE invoice_id = NEW.id AND status = 'completed' AND deleted_at IS NULL;
      IF NEW.outstanding_balance IS DISTINCT FROM GREATEST(GREATEST(NEW.total - COALESCE(NEW.tds_amount, 0), 0) - v_completed_sum, 0) THEN
        RAISE EXCEPTION 'Invoice balance must equal payable minus completed payments';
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
-- 2. validate_invoice_status_transition: issue and mark-paid guards on the
--    same payable rule.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.validate_invoice_status_transition()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_completed_sum NUMERIC;
  v_payable NUMERIC;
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

  v_payable := GREATEST(COALESCE(NEW.total, 0) - COALESCE(NEW.tds_amount, 0), 0);

  -- Issuing (leaving draft) requires a positive total and a balance that
  -- matches completed payments against the payable, so a draft can never be
  -- sent with arbitrary money figures attached.
  IF OLD.status = 'draft' THEN
    IF NEW.total IS NULL OR NEW.total <= 0 THEN
      RAISE EXCEPTION 'Cannot issue an invoice with a non-positive total';
    END IF;
    SELECT COALESCE(SUM(amount), 0) INTO v_completed_sum
    FROM public.payments
    WHERE invoice_id = NEW.id AND status = 'completed' AND deleted_at IS NULL;
    IF NEW.outstanding_balance IS DISTINCT FROM GREATEST(v_payable - v_completed_sum, 0) THEN
      RAISE EXCEPTION 'Invoice balance must equal payable minus completed payments';
    END IF;
  END IF;

  -- When status changes to paid, assert full settlement against the payable.
  IF NEW.status = 'paid' THEN
    SELECT COALESCE(SUM(amount), 0) INTO v_completed_sum
    FROM public.payments
    WHERE invoice_id = NEW.id AND status = 'completed' AND deleted_at IS NULL;

    IF v_completed_sum < v_payable THEN
      RAISE EXCEPTION 'Cannot mark invoice as paid: completed payments (%) do not cover the payable amount (%)',
        v_completed_sum, v_payable;
    END IF;

    NEW.outstanding_balance := 0;
  END IF;

  RETURN NEW;
END;
$$;

-- ---------------------------------------------------------------------------
-- 3. verify_payment_transactional: coverage + recomputation on the payable.
--    Same signature as 20261206000002, so grants and trigger bindings carry
--    over; REVOKE/GRANT restated for explicitness.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.verify_payment_transactional(
  p_workspace_id uuid,
  p_invoice_id uuid,
  p_payment_id uuid DEFAULT NULL,
  p_approve boolean DEFAULT true,
  p_notes text DEFAULT NULL,
  p_profile_id uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_invoice RECORD;
  v_payment RECORD;
  v_latest_utr TEXT;
  v_attempt_id UUID;
  v_completed_sum NUMERIC;
  v_payable NUMERIC;
  v_new_balance NUMERIC;
  v_new_status TEXT;
  v_is_overdue BOOLEAN;
  v_invoice_json jsonb;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.workspaces
    WHERE id = p_workspace_id AND profile_id = auth.uid()
  ) THEN
    RAISE EXCEPTION 'Unauthorized workspace access';
  END IF;

  -- Lock the invoice first: every settlement writer (this RPC, reconcile,
  -- the amount-guard trigger) serializes on this row.
  SELECT * INTO v_invoice
  FROM public.invoices
  WHERE id = p_invoice_id AND workspace_id = p_workspace_id AND deleted_at IS NULL
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invoice not found in workspace';
  END IF;

  IF v_invoice.status IN ('draft', 'cancelled') THEN
    RAISE EXCEPTION 'Invoice cannot be verified in its current status';
  END IF;

  v_payable := GREATEST(COALESCE(v_invoice.total, 0) - COALESCE(v_invoice.tds_amount, 0), 0);

  IF p_payment_id IS NOT NULL THEN
    SELECT * INTO v_payment
    FROM public.payments
    WHERE id = p_payment_id AND invoice_id = p_invoice_id
      AND workspace_id = p_workspace_id AND deleted_at IS NULL
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Payment not found for invoice';
    END IF;
    -- Terminal payments cannot be re-verified (attribution overwrite).
    IF v_payment.status NOT IN ('pending', 'pending_verification') THEN
      RAISE EXCEPTION 'Payment is not awaiting verification';
    END IF;
  ELSE
    -- Legacy mark-paid entry point: promote the latest attempt's UTR.
    SELECT utr_number INTO v_latest_utr
    FROM public.payment_attempts
    WHERE invoice_id = p_invoice_id AND workspace_id = p_workspace_id
    ORDER BY attempted_at DESC
    LIMIT 1;

    SELECT * INTO v_payment
    FROM public.payments
    WHERE invoice_id = p_invoice_id AND workspace_id = p_workspace_id
      AND deleted_at IS NULL
      AND status IN ('pending', 'pending_verification')
      AND (v_latest_utr IS NULL OR transaction_reference = v_latest_utr)
    ORDER BY created_at DESC
    LIMIT 1
    FOR UPDATE;
  END IF;

  v_is_overdue := v_invoice.due_date < CURRENT_DATE;

  IF p_approve THEN
    IF v_payment.id IS NULL THEN
      -- Idempotent mark-paid retry: nothing pending, require real coverage.
      SELECT COALESCE(SUM(amount), 0) INTO v_completed_sum
      FROM public.payments
      WHERE invoice_id = p_invoice_id AND workspace_id = p_workspace_id
        AND status = 'completed' AND deleted_at IS NULL;

      IF v_completed_sum < v_payable THEN
        RAISE EXCEPTION 'Cannot mark paid: completed payments (%) do not cover the payable amount (total less TDS) (%)',
          v_completed_sum, v_payable;
      END IF;

      UPDATE public.invoices
      SET status = 'paid', outstanding_balance = 0, updated_at = now()
      WHERE id = p_invoice_id AND workspace_id = p_workspace_id
      RETURNING to_jsonb(public.invoices.*) INTO v_invoice_json;

      RETURN jsonb_build_object('success', true, 'invoice', v_invoice_json, 'payment', NULL);
    END IF;

    IF EXISTS (
      SELECT 1 FROM public.payments
      WHERE invoice_id = p_invoice_id AND workspace_id = p_workspace_id
        AND id <> v_payment.id AND deleted_at IS NULL
        AND status IN ('pending', 'pending_verification')
    ) THEN
      RAISE EXCEPTION 'Other payment attempts are still pending verification for this invoice.';
    END IF;

    -- Server-side balance cap (the client check is only a fast UX error).
    -- outstanding_balance is the payable from creation onward.
    IF v_payment.amount > COALESCE(v_invoice.outstanding_balance, v_payable) THEN
      RAISE EXCEPTION 'Payment amount exceeds outstanding invoice balance';
    END IF;

    UPDATE public.payments
    SET status = 'completed',
        verifier_id = auth.uid(),
        verified_at = now(),
        notes = COALESCE(p_notes, notes)
    WHERE id = v_payment.id
    RETURNING * INTO v_payment;

    UPDATE public.payment_attempts
    SET status = 'verified'
    WHERE invoice_id = p_invoice_id AND workspace_id = p_workspace_id
      AND status = 'pending_verification'
      AND utr_number = v_payment.transaction_reference;
  ELSE
    IF v_payment.id IS NULL THEN
      RAISE EXCEPTION 'No pending payment to reject';
    END IF;

    UPDATE public.payments
    SET status = 'failed',
        verifier_id = auth.uid(),
        verified_at = now(),
        notes = COALESCE(p_notes, notes)
    WHERE id = v_payment.id
    RETURNING * INTO v_payment;

    UPDATE public.payment_attempts
    SET status = 'rejected'
    WHERE invoice_id = p_invoice_id AND workspace_id = p_workspace_id
      AND status = 'pending_verification'
      AND utr_number = v_payment.transaction_reference;
  END IF;

  -- Verification audit trail for both decisions.
  SELECT id INTO v_attempt_id
  FROM public.payment_attempts
  WHERE invoice_id = p_invoice_id AND workspace_id = p_workspace_id
    AND utr_number = v_payment.transaction_reference
  ORDER BY attempted_at DESC
  LIMIT 1;

  IF v_attempt_id IS NOT NULL THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.payment_verifications
      WHERE payment_attempt_id = v_attempt_id
    ) THEN
      INSERT INTO public.payment_verifications (
        payment_attempt_id, workspace_id, invoice_id, verifier_id,
        verification_status, bank_reference, notes, verified_at
      ) VALUES (
        v_attempt_id, p_workspace_id, p_invoice_id, auth.uid(),
        CASE WHEN p_approve THEN 'approved' ELSE 'rejected' END,
        v_payment.transaction_reference, p_notes, now()
      );
    ELSE
      UPDATE public.payment_verifications
      SET verification_status = CASE WHEN p_approve THEN 'approved' ELSE 'rejected' END,
          verifier_id = auth.uid(), verified_at = now()
      WHERE payment_attempt_id = v_attempt_id;
    END IF;
  END IF;

  -- Recompute settlement from the completed payments under the lock.
  SELECT COALESCE(SUM(amount), 0) INTO v_completed_sum
  FROM public.payments
  WHERE invoice_id = p_invoice_id AND workspace_id = p_workspace_id
    AND status = 'completed' AND deleted_at IS NULL;

  IF p_approve THEN
    -- The legacy mark-paid entry point is full settlement only.
    IF p_payment_id IS NULL AND v_completed_sum < v_payable THEN
      RAISE EXCEPTION 'Cannot mark paid: completed payments (%) do not cover the payable amount (total less TDS) (%)',
        v_completed_sum, v_payable;
    END IF;

    v_new_balance := GREATEST(0, v_payable - v_completed_sum);
    v_new_status := CASE
      WHEN v_completed_sum >= v_payable THEN 'paid'
      WHEN v_is_overdue THEN 'overdue'
      ELSE 'partially_paid'
    END;
  ELSE
    -- A rejection restores the balance-implied status only when no other
    -- claim is still awaiting verification.
    IF v_invoice.status = 'pending_verification' AND NOT EXISTS (
      SELECT 1 FROM public.payments
      WHERE invoice_id = p_invoice_id AND workspace_id = p_workspace_id
        AND id <> v_payment.id AND deleted_at IS NULL
        AND status IN ('pending', 'pending_verification')
    ) THEN
      v_new_balance := GREATEST(0, v_payable - v_completed_sum);
      v_new_status := CASE
        WHEN v_completed_sum >= v_payable THEN 'paid'
        WHEN v_completed_sum > 0 THEN (CASE WHEN v_is_overdue THEN 'overdue' ELSE 'partially_paid' END)
        ELSE (CASE WHEN v_is_overdue THEN 'overdue' ELSE 'sent' END)
      END;
    ELSE
      v_new_balance := COALESCE(v_invoice.outstanding_balance, v_payable);
      v_new_status := v_invoice.status;
    END IF;
  END IF;

  UPDATE public.invoices
  SET status = v_new_status, outstanding_balance = v_new_balance, updated_at = now()
  WHERE id = p_invoice_id AND workspace_id = p_workspace_id
  RETURNING to_jsonb(public.invoices.*) INTO v_invoice_json;

  RETURN jsonb_build_object(
    'success', true,
    'invoice', v_invoice_json,
    'payment', to_jsonb(v_payment)
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.verify_payment_transactional(uuid, uuid, uuid, boolean, text, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.verify_payment_transactional(uuid, uuid, uuid, boolean, text, uuid) TO authenticated, service_role;