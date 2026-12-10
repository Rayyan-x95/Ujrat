-- Soft deletes cannot go through PostgREST UPDATE: the SELECT policies carry
-- `deleted_at IS NULL`, and Postgres applies them to the post-update row, so
-- `SET deleted_at = now()` always fails with "new row violates row-level
-- security policy" (verified live against projects and clients). This
-- SECURITY DEFINER RPC performs the workspace-scoped soft delete instead.
-- The table is whitelisted with explicit branches (no dynamic SQL); the
-- caller must own the workspace. Returns true when a live row was deleted.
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
  ELSE
    RAISE EXCEPTION 'Unsupported table';
  END IF;

  RETURN FOUND;
END;
$$;

REVOKE ALL ON FUNCTION public.soft_delete_record(text, uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.soft_delete_record(text, uuid, uuid) TO authenticated, service_role;
