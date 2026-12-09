-- Public clients must submit analytics through the rate-limited edge function.
DROP POLICY IF EXISTS "analytics_events insert" ON public.analytics_events;
REVOKE INSERT ON public.analytics_events FROM anon, authenticated;
