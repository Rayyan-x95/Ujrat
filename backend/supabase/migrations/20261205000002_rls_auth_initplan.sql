-- Fix auth_rls_initplan lints: wrap auth.uid() in (SELECT ...) so Postgres
-- evaluates it once per query as an InitPlan instead of per row.
ALTER POLICY "Insert profile" ON public.profiles
  WITH CHECK ((SELECT auth.uid()) = id);

ALTER POLICY "Delete payment attempts" ON public.payment_attempts
  USING (EXISTS (
    SELECT 1
    FROM public.workspaces
    WHERE ((workspaces.id = payment_attempts.workspace_id)
      AND (workspaces.profile_id = (SELECT auth.uid()))
      AND (workspaces.deleted_at IS NULL))
  ));
