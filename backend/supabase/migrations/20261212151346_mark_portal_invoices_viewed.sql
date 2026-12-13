-- Flip a project's issued invoices sent -> viewed once the client opens
-- the portal. The `viewed` status existed in the state machine and every
-- status list, but nothing ever set it: get_portal_bundle records a
-- throttled portal_view activity row without touching invoice status, and
-- there is no freelancer "mark viewed" action. Called best-effort by the
-- portal client right after a successful bundle load.
CREATE OR REPLACE FUNCTION public.mark_portal_invoices_viewed(token_val text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_project_id uuid;
  v_workspace_id uuid;
BEGIN
  SELECT p.id, p.workspace_id INTO v_project_id, v_workspace_id
  FROM public.projects p
  WHERE (p.portal_token_hash = encode(sha256(token_val::bytea), 'hex')
         OR (p.portal_token_prev_hash = encode(sha256(token_val::bytea), 'hex')
             AND p.portal_token_prev_expires_at > now()))
    AND p.deleted_at IS NULL
    AND public.portal_token_is_live(p.created_at, p.portal_token_expires_at);

  IF v_project_id IS NULL THEN
    RAISE EXCEPTION 'Invalid portal token';
  END IF;

  UPDATE public.invoices
  SET status = 'viewed', updated_at = now()
  WHERE project_id = v_project_id
    AND workspace_id = v_workspace_id
    AND status = 'sent'
    AND deleted_at IS NULL;
END;
$$;

REVOKE ALL ON FUNCTION public.mark_portal_invoices_viewed(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.mark_portal_invoices_viewed(text) TO anon, authenticated, service_role;
