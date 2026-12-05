-- Audit remediation: drop leftover database probe function that was reachable
-- by anon/authenticated roles and mutable via search_path.
DROP FUNCTION IF EXISTS public.zz_probe_trans();

-- Audit remediation: revoke default PUBLIC execute on the auth trigger helper.
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC;
