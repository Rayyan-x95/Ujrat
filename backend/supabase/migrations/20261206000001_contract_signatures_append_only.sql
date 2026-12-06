-- Contract signatures are evidence: make the table append-only.
--
-- The baseline shipped UPDATE and DELETE RLS policies on
-- public.contract_signatures, so a workspace owner could rewrite or remove the
-- acceptance record they are supposed to be bound by. This migration:
--   1. drops those policies and revokes the UPDATE/DELETE table grants;
--   2. adds a trigger that rejects edits for every role (service_role included),
--      while still allowing ON DELETE CASCADE when the parent contract is gone.

DROP POLICY IF EXISTS "Update contract signatures" ON public.contract_signatures;
DROP POLICY IF EXISTS "Delete contract signatures" ON public.contract_signatures;

REVOKE UPDATE, DELETE ON TABLE public.contract_signatures FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.reject_contract_signature_mutation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Parent deletes cascade (hard delete of workspace/contract): the contract row
  -- is already gone when the RI trigger removes the signature row, so allow it.
  IF TG_OP = 'DELETE' AND NOT EXISTS (
    SELECT 1 FROM public.contracts WHERE id = OLD.contract_id
  ) THEN
    RETURN OLD;
  END IF;

  RAISE EXCEPTION 'contract_signatures is append-only; % is not permitted', TG_OP;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.reject_contract_signature_mutation() FROM PUBLIC;

DROP TRIGGER IF EXISTS contract_signatures_append_only ON public.contract_signatures;
CREATE TRIGGER contract_signatures_append_only
BEFORE UPDATE OR DELETE ON public.contract_signatures
FOR EACH ROW EXECUTE FUNCTION public.reject_contract_signature_mutation();
