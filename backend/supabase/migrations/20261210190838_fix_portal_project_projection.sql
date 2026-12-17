-- The signed-URL edge function uses this RPC only to verify a portal token
-- and obtain the project/workspace IDs. Returning a partial row as SETOF
-- projects raises a row-shape error; expose only the fields the caller needs.
DROP FUNCTION IF EXISTS public.get_portal_project(text);

CREATE FUNCTION public.get_portal_project(token_val text)
RETURNS TABLE (id uuid, workspace_id uuid)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p.id, p.workspace_id
  FROM public.projects p
  WHERE (p.portal_token_hash = encode(sha256(token_val::bytea), 'hex')
         OR (p.portal_token_prev_hash = encode(sha256(token_val::bytea), 'hex')
             AND p.portal_token_prev_expires_at > now()))
    AND p.deleted_at IS NULL
    AND public.portal_token_is_live(p.created_at, p.portal_token_expires_at);
$$;

REVOKE EXECUTE ON FUNCTION public.get_portal_project(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_portal_project(text) TO anon, authenticated, service_role;
