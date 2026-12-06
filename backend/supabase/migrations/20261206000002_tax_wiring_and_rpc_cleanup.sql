-- Audit 3: make the export / SEZ tax rules reachable, and clean up the
-- settlement RPC surface.

-- ---------------------------------------------------------------------------
-- 1. Client tax fields the engine already reads but the schema never stored.
-- ---------------------------------------------------------------------------

ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS country TEXT;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS is_sez BOOLEAN NOT NULL DEFAULT false;

-- ---------------------------------------------------------------------------
-- 2. verify_payment_transactional: p_profile_id was never read (the actor
--    always comes from auth.uid()), yet it was REQUIRED, so every caller had
--    to invent an identity value. It is now optional; the frontend stops
--    sending it. Dropping the parameter outright is deferred on purpose:
--    a hard drop would break whichever deploy lands second (old bundles send
--    it, new code omits it), and a second overload with the same names would
--    make PostgREST reject every call as ambiguous.
-- shortcut: remove p_profile_id once no bundle older than this release is live.
-- ---------------------------------------------------------------------------

-- The reordered signature is a different type list, so it is a new function:
-- drop the old one in the same transaction to avoid an ambiguous overload.
DROP FUNCTION IF EXISTS public.verify_payment_transactional(uuid, uuid, uuid, uuid, boolean, text);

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

      IF v_completed_sum < v_invoice.total THEN
        RAISE EXCEPTION 'Cannot mark paid: completed payments (%) do not cover invoice total (%)',
          v_completed_sum, v_invoice.total;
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
    IF v_payment.amount > COALESCE(v_invoice.outstanding_balance, v_invoice.total) THEN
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
    IF p_payment_id IS NULL AND v_completed_sum < v_invoice.total THEN
      RAISE EXCEPTION 'Cannot mark paid: completed payments (%) do not cover invoice total (%)',
        v_completed_sum, v_invoice.total;
    END IF;

    v_new_balance := GREATEST(0, v_invoice.total - v_completed_sum);
    v_new_status := CASE
      WHEN v_completed_sum >= v_invoice.total THEN 'paid'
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
      v_new_balance := GREATEST(0, v_invoice.total - v_completed_sum);
      v_new_status := CASE
        WHEN v_completed_sum >= v_invoice.total THEN 'paid'
        WHEN v_completed_sum > 0 THEN (CASE WHEN v_is_overdue THEN 'overdue' ELSE 'partially_paid' END)
        ELSE (CASE WHEN v_is_overdue THEN 'overdue' ELSE 'sent' END)
      END;
    ELSE
      v_new_balance := COALESCE(v_invoice.outstanding_balance, v_invoice.total);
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

-- ---------------------------------------------------------------------------
-- 3. Remove the compatibility alias. No caller has used it since the frontend
--    moved to verify_payment_transactional on 2026-11-23.
-- ---------------------------------------------------------------------------

DROP FUNCTION IF EXISTS public.mark_invoice_paid_transactional(uuid, uuid, uuid);
