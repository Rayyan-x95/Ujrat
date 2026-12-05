-- Invoice header metrics computed in SQL so the invoices page no longer
-- downloads every row to sum three numbers in the browser.
-- Mirrors the former client-side aggregation exactly:
--   total_invoiced = SUM(total) excluding draft/cancelled
--   gst_collected  = paid rows only; stored cgst+sgst+igst splits, falling
--                    back to legacy total-subtotal when splits are zero
--   outstanding    = SUM(coalesce(outstanding_balance, total)) excluding
--                    draft/cancelled

CREATE OR REPLACE FUNCTION public.get_invoice_metrics(p_workspace_id UUID)
RETURNS TABLE (total_invoiced NUMERIC, gst_collected NUMERIC, outstanding NUMERIC)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM public.workspaces
        WHERE id = p_workspace_id
          AND profile_id = auth.uid()
          AND deleted_at IS NULL
    ) THEN
        RAISE EXCEPTION 'Access denied to workspace %', p_workspace_id;
    END IF;

    RETURN QUERY
    SELECT
        COALESCE(SUM(i.total) FILTER (WHERE i.status NOT IN ('draft', 'cancelled')), 0),
        COALESCE(SUM(
            CASE
                WHEN COALESCE(i.cgst, 0) + COALESCE(i.sgst, 0) + COALESCE(i.igst, 0) > 0
                THEN COALESCE(i.cgst, 0) + COALESCE(i.sgst, 0) + COALESCE(i.igst, 0)
                ELSE GREATEST(COALESCE(i.total, 0) - COALESCE(i.subtotal, COALESCE(i.total, 0)), 0)
            END
        ) FILTER (WHERE i.status = 'paid'), 0),
        COALESCE(SUM(COALESCE(i.outstanding_balance, i.total)) FILTER (WHERE i.status NOT IN ('draft', 'cancelled')), 0)
    FROM public.invoices i
    WHERE i.workspace_id = p_workspace_id
      AND i.deleted_at IS NULL;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.get_invoice_metrics(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_invoice_metrics(UUID) TO authenticated, service_role;
