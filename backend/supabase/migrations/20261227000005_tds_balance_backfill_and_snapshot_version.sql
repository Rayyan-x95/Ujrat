-- TDS balance backfill + invoice snapshot versioning (2026-12-27 audit follow-up).
--
-- 1. Invoices created before 20261227000002 stored outstanding_balance = total.
--    The payable guards now require GREATEST(total - tds_amount, 0) minus
--    completed payments, so those drafts could not be issued and sent invoices
--    carried an inflated balance. Normalize every live invoice to that rule.
-- 2. invoice_versions.version was written from revision_number, which stays 0
--    forever. Renumber existing snapshots per invoice and compute the next
--    version as MAX(version) + 1 when archiving.

WITH expected AS (
  SELECT
    i.id,
    GREATEST(
      GREATEST(COALESCE(i.total, 0) - COALESCE(i.tds_amount, 0), 0)
        - COALESCE(SUM(p.amount) FILTER (
            WHERE p.status = 'completed' AND p.deleted_at IS NULL
          ), 0),
      0
    ) AS balance
  FROM public.invoices i
  LEFT JOIN public.payments p ON p.invoice_id = i.id
  WHERE i.deleted_at IS NULL
  GROUP BY i.id
)
UPDATE public.invoices i
SET outstanding_balance = e.balance
FROM expected e
WHERE i.id = e.id
  AND i.outstanding_balance IS DISTINCT FROM e.balance;

WITH ranked AS (
  SELECT
    id,
    ROW_NUMBER() OVER (PARTITION BY invoice_id ORDER BY created_at, id) AS version
  FROM public.invoice_versions
)
UPDATE public.invoice_versions iv
SET version = r.version
FROM ranked r
WHERE iv.id = r.id
  AND iv.version IS DISTINCT FROM r.version;

CREATE OR REPLACE FUNCTION public.archive_invoice_revision()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_items JSONB;
BEGIN
  -- When invoice transitions from draft to sent/paid/pending_verification, snapshot it
  IF (OLD.status = 'draft' AND NEW.status <> 'draft') OR (OLD.revision_number <> NEW.revision_number) THEN
    SELECT jsonb_agg(to_jsonb(items.*)) INTO v_items
    FROM public.invoice_items items
    WHERE items.invoice_id = NEW.id;

    INSERT INTO public.invoice_versions (
      invoice_id,
      workspace_id,
      version,
      invoice_data
    ) VALUES (
      NEW.id,
      NEW.workspace_id,
      COALESCE((
        SELECT MAX(version) FROM public.invoice_versions WHERE invoice_id = NEW.id
      ), 0) + 1,
      jsonb_build_object(
        'invoice', to_jsonb(NEW.*),
        'items', COALESCE(v_items, '[]'::jsonb),
        'archived_at', now()
      )
    );
  END IF;

  RETURN NEW;
END;
$$;
