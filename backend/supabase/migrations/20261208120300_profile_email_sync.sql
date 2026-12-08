-- Keep profile/settings email in sync with the Auth email, and drop the
-- unused waitlist table.
--
-- handle_new_user only runs AFTER INSERT on auth.users, so a confirmed
-- email change never reached profiles.email (which Settings displays) or
-- workspace_settings.email. This trigger fires on email update instead.
-- The waitlist table has no readers in the app (the route redirects to
-- signup) and its anon insert policy is a dead write surface.

CREATE OR REPLACE FUNCTION public.sync_user_email()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.profiles
  SET email = NEW.email, updated_at = timezone('utc'::text, now())
  WHERE id = NEW.id AND email IS DISTINCT FROM NEW.email;

  UPDATE public.workspace_settings
  SET email = NEW.email, updated_at = timezone('utc'::text, now())
  WHERE workspace_id IN (SELECT id FROM public.workspaces WHERE profile_id = NEW.id)
    AND email IS DISTINCT FROM NEW.email;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_email_updated ON auth.users;
CREATE TRIGGER on_auth_user_email_updated
  AFTER UPDATE OF email ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.sync_user_email();

DROP TABLE IF EXISTS public.waitlist;
