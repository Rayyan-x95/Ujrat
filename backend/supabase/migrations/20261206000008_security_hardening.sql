-- Security hardening (live-audit findings):
--
-- 1. The branding bucket allowed image/svg+xml while public. SVG can carry
--    script when navigated to directly, and the app's own upload allowlist
--    for branding never includes SVG — the bucket was wider than the UI.
--    Direct-to-storage uploads (bypassing the UI validator) could plant an
--    SVG on the public bucket. Restrict to raster formats the UI allows.
-- 2. The deliverables bucket allowed 50 MB objects while the app enforces
--    10 MB client-side. Align the server-side limit with the UI limit so
--    direct uploads cannot bypass it.
-- 3. submit_portal_brief_feedback had no input length bound. Cap feedback
--    at 5,000 characters (the portal textarea is nowhere near that long).

UPDATE storage.buckets
SET allowed_mime_types = ARRAY['image/png', 'image/jpeg', 'image/webp']
WHERE id = 'branding';

UPDATE storage.buckets
SET file_size_limit = 10485760
WHERE id = 'deliverables';

CREATE OR REPLACE FUNCTION public.submit_portal_brief_feedback(token_val text, feedback_val text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_project_id UUID;
  v_workspace_id UUID;
BEGIN
  IF feedback_val IS NULL OR char_length(btrim(feedback_val)) = 0 OR char_length(feedback_val) > 5000 THEN
    RAISE EXCEPTION 'Feedback must be between 1 and 5000 characters';
  END IF;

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

  -- The notes belong to the proposal under review. Writing them to
  -- project_briefs (the old body) put them where no freelancer surface
  -- renders them, and a project with no brief row still reported success.
  UPDATE public.proposals
  SET client_feedback = feedback_val,
      client_feedback_at = timezone('utc'::text, now()),
      status = 'revision_requested',
      updated_at = timezone('utc'::text, now())
  WHERE project_id = v_project_id
    AND deleted_at IS NULL
    AND status = 'sent';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'No sent proposal awaiting feedback';
  END IF;

  INSERT INTO public.activity_logs (workspace_id, project_id, action, details)
  VALUES (
    v_workspace_id,
    v_project_id,
    'brief_feedback',
    jsonb_build_object('feedback', feedback_val)
  );
END;
$$;
