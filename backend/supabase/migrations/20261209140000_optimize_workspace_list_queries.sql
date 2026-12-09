-- Speed up the default workspace list ordering and substring search paths.
-- Existing status+created indexes remain useful for status-filtered lists.
CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA extensions;

CREATE INDEX IF NOT EXISTS idx_clients_workspace_name_live
  ON public.clients (workspace_id, name)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_projects_workspace_created_live
  ON public.projects (workspace_id, created_at DESC)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_invoices_workspace_created_live
  ON public.invoices (workspace_id, created_at DESC)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_clients_name_trgm_live
  ON public.clients USING gin (name extensions.gin_trgm_ops)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_clients_email_trgm_live
  ON public.clients USING gin (email extensions.gin_trgm_ops)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_clients_company_trgm_live
  ON public.clients USING gin (company extensions.gin_trgm_ops)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_projects_name_trgm_live
  ON public.projects USING gin (name extensions.gin_trgm_ops)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_projects_status_trgm_live
  ON public.projects USING gin (status extensions.gin_trgm_ops)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_invoices_number_trgm_live
  ON public.invoices USING gin (invoice_number extensions.gin_trgm_ops)
  WHERE deleted_at IS NULL;
