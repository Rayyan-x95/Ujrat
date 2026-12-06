-- Audit 4 (Wave 3): dashboard + invoice metrics tell the truth.
--
-- get_dashboard_data previously:
--   * counted active projects / pipeline stages in the client from the
--     LIMIT 10 recent-projects sample, so workspaces with >10 projects saw
--     wrong headline counts;
--   * summed every currency together and displayed the result as rupees;
--   * bucketed revenue by UTC calendar months of the current year, so the
--     UI's last-8-months chart wrapped into future zeros in Jan-Mar and
--     payments made between 00:00-05:30 IST landed in the previous month;
--   * counted future-dated payments as earned this month.
-- It now returns counts computed over all rows, INR-only money (payments
-- joined to their invoice's currency), trailing-12-month IST buckets with
-- labels, trailing-7-day IST daily buckets, and IST aging buckets.
-- p_profile_id becomes optional (identity is auth.uid(), as everywhere);
-- it stays in the signature one release so older bundles keep working.
--
-- get_invoice_metrics gains the same INR-only restriction: its three sums
-- are displayed as rupees on the invoices page.

CREATE OR REPLACE FUNCTION public.get_dashboard_data(p_workspace_id UUID, p_profile_id UUID DEFAULT NULL)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_caller_profile UUID;
    v_profile_name TEXT;
    v_total_clients INT;
    v_projects JSONB;
    v_invoices JSONB;
    v_activities JSONB;
    v_outstanding NUMERIC;
    v_earned_this_month NUMERIC;
    v_monthly_revenue JSONB;
    v_month_labels JSONB;
    v_daily_revenue JSONB;
    v_aging JSONB;
    v_active_projects INT;
    v_pipeline JSONB;
    v_unpaid_invoice_count INT;
    v_ist_today DATE;
    v_month_start_ts TIMESTAMPTZ;
    v_tomorrow_ts TIMESTAMPTZ;
BEGIN
    v_caller_profile := auth.uid();

    IF NOT EXISTS (
        SELECT 1 FROM public.workspaces
        WHERE id = p_workspace_id
          AND profile_id = v_caller_profile
          AND deleted_at IS NULL
    ) THEN
        RAISE EXCEPTION 'Access denied to workspace %', p_workspace_id;
    END IF;

    -- The business runs on IST; the DB session runs on UTC. Every calendar
    -- boundary below (month buckets, aging, "today") is an IST boundary.
    v_ist_today := (now() AT TIME ZONE 'Asia/Kolkata')::date;
    v_month_start_ts := date_trunc('month', v_ist_today::timestamp) AT TIME ZONE 'Asia/Kolkata';
    v_tomorrow_ts := ((v_ist_today + 1)::timestamp) AT TIME ZONE 'Asia/Kolkata';

    SELECT full_name INTO v_profile_name
    FROM public.profiles
    WHERE id = v_caller_profile;

    SELECT COUNT(*) INTO v_total_clients
    FROM public.clients
    WHERE workspace_id = p_workspace_id AND deleted_at IS NULL;

    -- Headline counts over ALL rows, not the recent-10 sample below.
    SELECT COUNT(*) FILTER (WHERE status IN ('proposal', 'approved', 'contract_signed', 'advance_paid', 'in_progress', 'delivered', 'invoice_sent'))
      INTO v_active_projects
    FROM public.projects
    WHERE workspace_id = p_workspace_id AND deleted_at IS NULL;

    SELECT jsonb_build_object(
        'Proposal Sent', COUNT(*) FILTER (WHERE status = 'proposal'),
        'Contract Sent', COUNT(*) FILTER (WHERE status = 'contract_signed'),
        'In Progress', COUNT(*) FILTER (WHERE status IN ('advance_paid', 'in_progress', 'delivered')),
        'Invoice Shared', COUNT(*) FILTER (WHERE status = 'invoice_sent')
    ) INTO v_pipeline
    FROM public.projects
    WHERE workspace_id = p_workspace_id AND deleted_at IS NULL;

    SELECT COUNT(*) INTO v_unpaid_invoice_count
    FROM public.invoices
    WHERE workspace_id = p_workspace_id
      AND deleted_at IS NULL
      AND status NOT IN ('paid', 'cancelled', 'draft');

    SELECT COALESCE(SUM(COALESCE(outstanding_balance, total)), 0)
      INTO v_outstanding
    FROM public.invoices
    WHERE workspace_id = p_workspace_id
      AND deleted_at IS NULL
      AND currency = 'INR'
      AND status NOT IN ('paid', 'cancelled', 'draft');

    SELECT COALESCE(SUM(pay.amount), 0)
      INTO v_earned_this_month
    FROM public.payments pay
    JOIN public.invoices inv ON inv.id = pay.invoice_id
    WHERE pay.workspace_id = p_workspace_id
      AND pay.deleted_at IS NULL
      AND pay.status = 'completed'
      AND inv.currency = 'INR'
      AND inv.deleted_at IS NULL
      AND pay.payment_date >= v_month_start_ts
      AND pay.payment_date < v_tomorrow_ts;

    -- Trailing 12 IST months, oldest first, with labels.
    SELECT COALESCE(jsonb_agg(month_total ORDER BY bucket_start), '[]'::jsonb),
           COALESCE(jsonb_agg(to_char(bucket_start, 'Mon YYYY') ORDER BY bucket_start), '[]'::jsonb)
      INTO v_monthly_revenue, v_month_labels
    FROM (
        SELECT gs.bucket_start, COALESCE(SUM(pay.amount), 0) AS month_total
        FROM (SELECT (date_trunc('month', v_ist_today::timestamp) - make_interval(months => g))::date AS bucket_start
              FROM generate_series(0, 11) AS g) gs
        LEFT JOIN public.payments pay
          ON pay.workspace_id = p_workspace_id
         AND pay.deleted_at IS NULL
         AND pay.status = 'completed'
         AND pay.payment_date >= (gs.bucket_start::timestamp AT TIME ZONE 'Asia/Kolkata')
         AND pay.payment_date < (((gs.bucket_start + interval '1 month')::date)::timestamp AT TIME ZONE 'Asia/Kolkata')
         AND EXISTS (SELECT 1 FROM public.invoices inv
                     WHERE inv.id = pay.invoice_id AND inv.currency = 'INR' AND inv.deleted_at IS NULL)
        GROUP BY gs.bucket_start
    ) months;

    -- Trailing 7 IST days, oldest first (feeds the dashboard week view with
    -- real daily numbers instead of a fabricated monthly/30 spread).
    SELECT COALESCE(jsonb_agg(day_total ORDER BY day_start), '[]'::jsonb)
      INTO v_daily_revenue
    FROM (
        SELECT gs.day_start, COALESCE(SUM(pay.amount), 0) AS day_total
        FROM (SELECT (v_ist_today - g) AS day_start FROM generate_series(0, 6) AS g) gs
        LEFT JOIN public.payments pay
          ON pay.workspace_id = p_workspace_id
         AND pay.deleted_at IS NULL
         AND pay.status = 'completed'
         AND pay.payment_date >= (gs.day_start::timestamp AT TIME ZONE 'Asia/Kolkata')
         AND pay.payment_date < (((gs.day_start + 1)::timestamp) AT TIME ZONE 'Asia/Kolkata')
         AND EXISTS (SELECT 1 FROM public.invoices inv
                     WHERE inv.id = pay.invoice_id AND inv.currency = 'INR' AND inv.deleted_at IS NULL)
        GROUP BY gs.day_start
    ) days;

    SELECT jsonb_build_object(
        'overdue', COALESCE(SUM(CASE WHEN i.due_date < v_ist_today
                                     THEN COALESCE(i.outstanding_balance, i.total) ELSE 0 END), 0),
        'due_7d',  COALESCE(SUM(CASE WHEN i.due_date BETWEEN v_ist_today AND v_ist_today + 7
                                     THEN COALESCE(i.outstanding_balance, i.total) ELSE 0 END), 0),
        'later',   COALESCE(SUM(CASE WHEN i.due_date > v_ist_today + 7
                                     THEN COALESCE(i.outstanding_balance, i.total) ELSE 0 END), 0)
    )
      INTO v_aging
    FROM public.invoices i
    WHERE i.workspace_id = p_workspace_id
      AND i.deleted_at IS NULL
      AND i.currency = 'INR'
      AND i.status NOT IN ('paid', 'cancelled', 'draft');

    SELECT COALESCE(jsonb_agg(to_jsonb(p.*)), '[]'::jsonb) INTO v_projects
    FROM (
        SELECT id, name, client_id, budget, status, timeline_start, timeline_end, created_at, updated_at
        FROM public.projects
        WHERE workspace_id = p_workspace_id AND deleted_at IS NULL
        ORDER BY created_at DESC
        LIMIT 10
    ) p;

    SELECT COALESCE(jsonb_agg(to_jsonb(i.*)), '[]'::jsonb) INTO v_invoices
    FROM (
        SELECT id, project_id, invoice_number, total, status, due_date, outstanding_balance, created_at
        FROM public.invoices
        WHERE workspace_id = p_workspace_id AND deleted_at IS NULL
        ORDER BY created_at DESC
        LIMIT 10
    ) i;

    SELECT COALESCE(jsonb_agg(to_jsonb(a.*)), '[]'::jsonb) INTO v_activities
    FROM (
        SELECT id, project_id, action, details, created_at
        FROM public.activity_logs
        WHERE workspace_id = p_workspace_id
        ORDER BY created_at DESC
        LIMIT 20
    ) a;

    RETURN jsonb_build_object(
        'profile', jsonb_build_object('name', v_profile_name),
        'metrics', jsonb_build_object(
            'total_clients', v_total_clients,
            'active_projects', v_active_projects,
            'pipeline', v_pipeline,
            'unpaid_invoice_count', v_unpaid_invoice_count,
            'outstanding', v_outstanding,
            'earned_this_month', v_earned_this_month,
            'monthly_revenue', v_monthly_revenue,
            'month_labels', v_month_labels,
            'daily_revenue', v_daily_revenue,
            'aging', v_aging
        ),
        'recent_projects', v_projects,
        'recent_invoices', v_invoices,
        'recent_activities', v_activities
    );
END;
$$;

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
      AND i.deleted_at IS NULL
      -- Header totals are displayed as rupees; foreign-currency invoices
      -- must not be summed raw into them.
      AND i.currency = 'INR';
END;
$$;

REVOKE EXECUTE ON FUNCTION public.get_invoice_metrics(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_invoice_metrics(UUID) TO authenticated, service_role;
