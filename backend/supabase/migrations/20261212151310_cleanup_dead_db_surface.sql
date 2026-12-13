-- Deep-scan cleanup (2026-12-12): drop DB surface that nothing calls or
-- writes. Verified across all migrations + frontend/edge code:
--   * get_portal_{project,client,settings,proposal,contract,invoices,
--     deliverables,invoice_items} — granular portal reads granted to anon
--     with zero callers (the portal uses get_portal_bundle only, which
--     calls none of them) and last redefined piecemeal, so their
--     projections had drifted from the bundle.
--   * sign_contract_transactional — granted to authenticated, zero
--     callers (clients sign via submit_portal_signature; the freelancer
--     lane only creates/updates contract rows).
--   * create_invoice_transactional_service — referenced only by its own
--     migration; the client uses create_invoice_transactional.
--   * payment_receipts / payment_requests / payment_audit_logs /
--     tax_audit_logs — zero INSERTs in any migration and no frontend
--     reads. The retention job is rescheduled without the two audit
--     tables it used to prune.
-- invoice_versions is intentionally kept: its trigger backs the statutory
-- audit snapshots (see 20261103125200), and the client now surfaces them.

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
      DELETE FROM public.email_logs
      WHERE id IN (SELECT id FROM public.email_logs WHERE created_at < now() - interval '18 months' LIMIT 5000);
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

-- payment_attempts references payment_requests; the FK must go first.
DO $$
DECLARE
  r record;
BEGIN
  FOR r IN
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'public.payment_attempts'::regclass
      AND confrelid = 'public.payment_requests'::regclass
  LOOP
    EXECUTE 'ALTER TABLE public.payment_attempts DROP CONSTRAINT ' || quote_ident(r.conname);
  END LOOP;
END $$;

DROP TABLE IF EXISTS public.payment_requests CASCADE;
DROP TABLE IF EXISTS public.payment_receipts CASCADE;
DROP TABLE IF EXISTS public.payment_audit_logs CASCADE;
DROP TABLE IF EXISTS public.tax_audit_logs CASCADE;

DROP FUNCTION IF EXISTS public.get_portal_project(text);
DROP FUNCTION IF EXISTS public.get_portal_client(text);
DROP FUNCTION IF EXISTS public.get_portal_settings(text);
DROP FUNCTION IF EXISTS public.get_portal_proposal(text);
DROP FUNCTION IF EXISTS public.get_portal_contract(text);
DROP FUNCTION IF EXISTS public.get_portal_invoices(text);
DROP FUNCTION IF EXISTS public.get_portal_deliverables(text);
DROP FUNCTION IF EXISTS public.get_portal_invoice_items(text);
DROP FUNCTION IF EXISTS public.sign_contract_transactional(uuid, uuid, text, text, text, text);
DROP FUNCTION IF EXISTS public.create_invoice_transactional_service(uuid, jsonb, jsonb);
