-- 2026-12-13 close-out for the remaining audit items.
--
-- 1. submit_portal_payment accepts an uploaded payment proof. The
--    portal-upload-proof edge function mints the storage path and a one-shot
--    upload URL; this function allows exactly that path shape and still
--    allows the older http(s) screenshot links.
-- 2. email_logs is dropped: the last writer stopped queueing in
--    20261206000007 and nothing reads it. The retention job is rescheduled
--    without it.
-- 3. Dead columns with no reader or writer are dropped (verified across
--    migrations, edge functions, frontend selects and inserts).

-- ---------------------------------------------------------------------------
-- 1. Payment proof may be a project-folder storage path.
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
  v_proof TEXT;
  v_proof_prefix TEXT;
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

  -- Proof is either an external http(s) screenshot link or the storage path
  -- minted by portal-upload-proof. The path must sit inside this project's
  -- folder with the function's generated file name, so the freelancer's
  -- signed URL can never resolve another workspace's object.
  v_proof := NULLIF(btrim(p_screenshot_url), '');
  IF v_proof IS NOT NULL AND v_proof !~* '^https?://' THEN
    v_proof_prefix := v_workspace_id::text || '/' || v_project_id::text || '/payment-proof-';
    IF left(v_proof, length(v_proof_prefix)) <> v_proof_prefix
       OR substr(v_proof, length(v_proof_prefix) + 1)
          !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}[.](jpg|jpeg|png|pdf)$' THEN
      RAISE EXCEPTION 'Payment proof must be an http(s) link or an uploaded proof file';
    END IF;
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
            v_proof, NULLIF(btrim(p_notes), ''));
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
-- 2. Retention job without email_logs; then drop the table.
-- ---------------------------------------------------------------------------

SELECT cron.unschedule('ujrat-log-retention')
WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'ujrat-log-retention');

SELECT cron.schedule('ujrat-log-retention', '37 20 * * *', $job$
  DO $do$
  DECLARE
    v_deleted int;
    v_batches int;
  BEGIN
    v_batches := 0;
    LOOP
      DELETE FROM public.activity_logs
      WHERE id IN (SELECT id FROM public.activity_logs WHERE created_at < now() - interval '18 months' LIMIT 5000);
      GET DIAGNOSTICS v_deleted = ROW_COUNT;
      v_batches := v_batches + 1;
      EXIT WHEN v_deleted = 0 OR v_batches >= 20;
    END LOOP;

    v_batches := 0;
    LOOP
      DELETE FROM public.file_uploads
      WHERE id IN (SELECT id FROM public.file_uploads WHERE created_at < now() - interval '18 months' LIMIT 5000);
      GET DIAGNOSTICS v_deleted = ROW_COUNT;
      v_batches := v_batches + 1;
      EXIT WHEN v_deleted = 0 OR v_batches >= 20;
    END LOOP;

    v_batches := 0;
    LOOP
      DELETE FROM public.analytics_events
      WHERE id IN (SELECT id FROM public.analytics_events WHERE created_at < now() - interval '18 months' LIMIT 5000);
      GET DIAGNOSTICS v_deleted = ROW_COUNT;
      v_batches := v_batches + 1;
      EXIT WHEN v_deleted = 0 OR v_batches >= 20;
    END LOOP;
  END
  $do$;
$job$);

DROP TABLE IF EXISTS public.email_logs CASCADE;

-- ---------------------------------------------------------------------------
-- 3. Dead columns.
-- ---------------------------------------------------------------------------

ALTER TABLE public.project_briefs DROP COLUMN IF EXISTS attachments;
ALTER TABLE public.proposals DROP COLUMN IF EXISTS revision_policy;
ALTER TABLE public.contracts DROP COLUMN IF EXISTS scope;
ALTER TABLE public.deliverables
  DROP COLUMN IF EXISTS version,
  DROP COLUMN IF EXISTS status,
  DROP COLUMN IF EXISTS client_feedback;
