-- Extends soft_delete_record (20261210120000) to every remaining table whose
-- SELECT policy carries `deleted_at IS NULL` (contracts, payments, proposals,
-- project_briefs, proposal_sections, workspaces), so any future delete flow
-- has a working soft-delete path instead of hitting the RLS 42501 trap.
-- Same contract: caller must own the workspace; table whitelisted by
-- explicit branch; returns true when a live row was deleted. The workspaces
-- branch additionally requires p_id = p_workspace_id (a workspace can only
-- soft-delete itself, never another row through this path).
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
  ELSIF p_table = 'proposal_sections' THEN
    UPDATE public.proposal_sections SET deleted_at = now()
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
