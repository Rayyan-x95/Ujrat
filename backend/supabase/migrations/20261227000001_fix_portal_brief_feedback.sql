-- Fix: submit_portal_brief_feedback wrote client_feedback_at to proposals,
-- but that column only exists on project_briefs (20261019075800). No
-- migration ever added it to proposals, so every "request changes" call
-- failed with 42703 column "client_feedback_at" of relation "proposals"
-- does not exist — the portal's only client→freelancer negotiation channel
-- was dead for every user, with a raw database error in the UI.
--
-- Nothing reads proposals.client_feedback_at (the freelancer UI, shared
-- types, and ProposalTab all use client_feedback only), so the write is
-- dropped instead of adding a column nobody consumes.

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
    v_workspace_id, v_project_id, 'brief_feedback',
    jsonb_build_object('feedback', feedback_val)
  );
END;
$$;