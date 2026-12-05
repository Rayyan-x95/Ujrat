-- Recovered from live migration history on 2026-12-05 (was applied directly
-- to production without a repo file).
SELECT cron.unschedule('ujrat-log-retention') WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'ujrat-log-retention');
SELECT cron.schedule('ujrat-log-retention','37 20 * * *', $$
  DELETE FROM public.activity_logs WHERE created_at < now() - interval '18 months';
  DELETE FROM public.email_logs WHERE created_at < now() - interval '18 months';
  DELETE FROM public.tax_audit_logs WHERE created_at < now() - interval '18 months';
$$);
