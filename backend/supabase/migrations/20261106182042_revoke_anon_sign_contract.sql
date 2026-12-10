-- Recovered from live migration history on 2026-12-05 (was applied directly
-- to production without a repo file).
-- Fresh installs create this RPC in a later migration. Keep this recovered
-- production hardening idempotent when the function does not exist yet; the
-- creating migration also revokes anon after defining the function.
DO $$
BEGIN
  IF to_regprocedure('public.sign_contract_transactional(uuid, uuid, text, text, text, text)') IS NOT NULL THEN
    EXECUTE 'REVOKE EXECUTE ON FUNCTION public.sign_contract_transactional(uuid, uuid, text, text, text, text) FROM anon';
  END IF;
END;
$$;
