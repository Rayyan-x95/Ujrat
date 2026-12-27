-- Deep-scan cleanup (2026-12-27 audit): drop DB surface with zero
-- readers/writers, verified across all migrations, frontend and edge code:
--   * proposal_sections — no frontend/edge/RPC reference. It was kept alive
--     only by a soft_delete_record branch that itself had no caller.
--   * tds_certificates — zero INSERTs and zero reads anywhere in the repo.
--   * html_escape() — its last caller was the signature-email body, removed
--     in 20261211031448; no current function references it.
-- soft_delete_record is redefined without the proposal_sections branch so
-- the whitelist never names a dropped table.

DROP TABLE IF EXISTS public.proposal_sections CASCADE;
DROP TABLE IF EXISTS public.tds_certificates CASCADE;
DROP FUNCTION IF EXISTS public.html_escape(text);

CREATE OR REPLACE FUNCTION public.soft_delete_record(p_table text, p_workspace_id uuid, p_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.workspaces w
    WHERE w.id = p_workspace_id AND w.profile_id = auth.uid() AND w.deleted_at IS NULL
  ) THEN
    RAISE EXCEPTION 'Workspace not found';
  END IF;

  IF p_table = 'projects' THEN
    UPDATE public.projects SET deleted_at = now()
    WHERE id = p_id AND workspace_id = p_workspace_id AND deleted_at IS NULL;
  ELSIF p_table = 'clients' THEN
    UPDATE public.clients SET deleted_at = now()
    WHERE id = p_id AND workspace_id = p_workspace_id AND deleted_at IS NULL;
  ELSIF p_table = 'deliverables' THEN
    UPDATE public.deliverables SET deleted_at = now()
    WHERE id = p_id AND workspace_id = p_workspace_id AND deleted_at IS NULL;
  ELSIF p_table = 'invoices' THEN
    UPDATE public.invoices SET deleted_at = now()
    WHERE id = p_id AND workspace_id = p_workspace_id AND deleted_at IS NULL;
  ELSIF p_table = 'contracts' THEN
    UPDATE public.contracts SET deleted_at = now()
    WHERE id = p_id AND workspace_id = p_workspace_id AND deleted_at IS NULL;
  ELSIF p_table = 'payments' THEN
    UPDATE public.payments SET deleted_at = now()
    WHERE id = p_id AND workspace_id = p_workspace_id AND deleted_at IS NULL;
  ELSIF p_table = 'proposals' THEN
    UPDATE public.proposals SET deleted_at = now()
    WHERE id = p_id AND workspace_id = p_workspace_id AND deleted_at IS NULL;
  ELSIF p_table = 'project_briefs' THEN
    UPDATE public.project_briefs SET deleted_at = now()
    WHERE id = p_id AND workspace_id = p_workspace_id AND deleted_at IS NULL;
  ELSIF p_table = 'workspaces' THEN
    UPDATE public.workspaces SET deleted_at = now()
    WHERE id = p_id AND id = p_workspace_id AND profile_id = auth.uid() AND deleted_at IS NULL;
  ELSE
    RAISE EXCEPTION 'Unsupported table';
  END IF;

  RETURN FOUND;
END;
$$;

REVOKE ALL ON FUNCTION public.soft_delete_record(text, uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.soft_delete_record(text, uuid, uuid) TO authenticated, service_role;