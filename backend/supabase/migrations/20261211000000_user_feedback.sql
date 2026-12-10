-- User feedback submissions & 2-week onboarding weekly check-in records.
-- Authenticated workspace owners can insert and view their own feedback rows;
-- anonymous callers have zero direct table access.

CREATE TABLE IF NOT EXISTS public.user_feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  rating smallint NOT NULL CHECK (rating BETWEEN 1 AND 5),
  category text NOT NULL DEFAULT 'other'
    CHECK (category IN ('feature_request', 'bug_report', 'usability', 'billing_gst', 'praise', 'other')),
  message text NOT NULL CHECK (char_length(btrim(message)) BETWEEN 3 AND 2000),
  prompt_week smallint CHECK (prompt_week IN (1, 2)),
  page_context text CHECK (page_context IS NULL OR char_length(page_context) <= 120),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

ALTER TABLE public.user_feedback ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.user_feedback FROM PUBLIC;
REVOKE ALL ON public.user_feedback FROM anon;
GRANT SELECT, INSERT ON public.user_feedback TO authenticated;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'user_feedback' AND policyname = 'Select user feedback'
  ) THEN
    CREATE POLICY "Select user feedback"
      ON public.user_feedback FOR SELECT
      TO authenticated
      USING (
        (SELECT auth.uid()) = profile_id
        AND deleted_at IS NULL
        AND EXISTS (
          SELECT 1 FROM public.workspaces w
          WHERE w.id = workspace_id
            AND w.profile_id = (SELECT auth.uid())
            AND w.deleted_at IS NULL
        )
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'user_feedback' AND policyname = 'Insert user feedback'
  ) THEN
    CREATE POLICY "Insert user feedback"
      ON public.user_feedback FOR INSERT
      TO authenticated
      WITH CHECK (
        (SELECT auth.uid()) = profile_id
        AND EXISTS (
          SELECT 1 FROM public.workspaces w
          WHERE w.id = workspace_id
            AND w.profile_id = (SELECT auth.uid())
            AND w.deleted_at IS NULL
        )
      );
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_user_feedback_workspace_profile_created_live
  ON public.user_feedback (workspace_id, profile_id, created_at DESC)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_user_feedback_profile_id
  ON public.user_feedback (profile_id);
