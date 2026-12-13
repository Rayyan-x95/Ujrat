-- One live contract per project, enforced by the database.
--
-- ContractRepository.getByProjectId reads with `.single()` and treats a
-- multi-row result as "no contract", so a second live row blanked the whole
-- contract tab and made the next save create a third. The invariant was
-- app-only (two tabs saving at once could both insert).
--
-- Existing duplicates cannot be resolved automatically (a contract is a legal
-- document), so the index is skipped with a notice instead of failing the
-- deploy. Once the duplicate rows are cleared, rerun this migration.
DO $$
BEGIN
  CREATE UNIQUE INDEX IF NOT EXISTS contracts_project_id_live_key
    ON public.contracts (project_id) WHERE deleted_at IS NULL;
EXCEPTION WHEN unique_violation THEN
  RAISE NOTICE 'contracts_project_id_live_key skipped: duplicate live contracts exist; clean them up and rerun';
END
$$;
