-- Mint a portal token and (optionally) retire the previous one in one
-- transaction.
--
-- The client used two PostgREST updates: the first committed the new token
-- (the trigger moved the old hash into the grace slot), the second cleared the
-- grace slot. If the second failed, the UI reported failure and never showed
-- the new link, while the old link stayed live for 30 days.
--
-- SECURITY INVOKER on purpose: the projects UPDATE policy stays the
-- authorization check, so one workspace cannot rotate another's token.
CREATE OR REPLACE FUNCTION public.rotate_portal_token(
  p_workspace_id uuid,
  p_project_id uuid,
  p_token text,
  p_revoke_previous boolean DEFAULT false
)
RETURNS jsonb
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  v_project public.projects;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  UPDATE public.projects
  SET portal_token = p_token,
      portal_token_expires_at = now() + interval '90 days'
  WHERE id = p_project_id
    AND workspace_id = p_workspace_id
    AND deleted_at IS NULL
  RETURNING * INTO v_project;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Project not found';
  END IF;

  IF p_revoke_previous THEN
    -- Same transaction as the rotation: either both land or neither does.
    UPDATE public.projects
    SET portal_token_prev_hash = NULL,
        portal_token_prev_expires_at = NULL
    WHERE id = p_project_id
    RETURNING * INTO v_project;
  END IF;

  -- Hashes never leave the database; the raw token is returned to the caller.
  RETURN to_jsonb(v_project) - 'portal_token' - 'portal_token_hash' - 'portal_token_prev_hash';
END;
$$;

REVOKE ALL ON FUNCTION public.rotate_portal_token(uuid, uuid, text, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.rotate_portal_token(uuid, uuid, text, boolean) TO authenticated, service_role;
