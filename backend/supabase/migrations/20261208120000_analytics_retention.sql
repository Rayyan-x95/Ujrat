-- Analytics retention + insert tightening.
--
-- The first-party analytics table accepted anonymous inserts with only
-- path/referrer length checks and was never pruned by the retention cron.
-- This migration tightens the insert policy (event-name shape + field
-- lengths) and replaces the retention job with a capped version that also
-- prunes analytics_events. Each table deletes at most 20 batches of 5,000
-- rows per run, so a large backlog drains over days instead of one huge
-- transaction.

DROP POLICY IF EXISTS "analytics_events insert" ON public.analytics_events;
CREATE POLICY "analytics_events insert"
  ON public.analytics_events FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    event ~ '^[a-z0-9_]{1,64}$'
    AND char_length(coalesce(path, '')) <= 512
    AND char_length(coalesce(referrer, '')) <= 1024
    AND char_length(coalesce(utm_source, '')) <= 256
    AND char_length(coalesce(utm_medium, '')) <= 256
    AND char_length(coalesce(utm_campaign, '')) <= 256
    AND char_length(coalesce(anon_id, '')) <= 128
    AND char_length(coalesce(user_id, '')) <= 128
  );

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
      DELETE FROM public.tax_audit_logs
      WHERE id IN (SELECT id FROM public.tax_audit_logs WHERE created_at < now() - interval '18 months' LIMIT 5000);
      GET DIAGNOSTICS v_deleted = ROW_COUNT;
      v_batches := v_batches + 1;
      EXIT WHEN v_deleted = 0 OR v_batches >= 20;
    END LOOP;

    v_batches := 0;
    LOOP
      DELETE FROM public.payment_audit_logs
      WHERE id IN (SELECT id FROM public.payment_audit_logs WHERE created_at < now() - interval '18 months' LIMIT 5000);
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
