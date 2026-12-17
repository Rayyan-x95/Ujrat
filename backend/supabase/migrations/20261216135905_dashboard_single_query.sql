-- get_dashboard_data is the dashboard's only read and ran 12 sequential
-- statements, with payments scanned twice more behind a per-row EXISTS on
-- invoices. Collapse those into one statement: one plan/snapshot, each table
-- read once, same JSON contract.
--
-- Output shape, IST bucketing (trailing 12 months / trailing 7 days, oldest
-- first), INR-only money, access check and the optional p_profile_id
-- signature are unchanged.

CREATE OR REPLACE FUNCTION public.get_dashboard_data(p_workspace_id UUID, p_profile_id UUID DEFAULT NULL)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_caller_profile UUID := auth.uid();
    v_ist_today DATE;
    v_result JSONB;
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM public.workspaces
        WHERE id = p_workspace_id
          AND profile_id = v_caller_profile
          AND deleted_at IS NULL
    ) THEN
        RAISE EXCEPTION 'Access denied to workspace %', p_workspace_id;
    END IF;

    -- The business runs on IST; the DB session runs on UTC.
    v_ist_today := (now() AT TIME ZONE 'Asia/Kolkata')::date;

    WITH
    proj AS (
        SELECT id, name, client_id, budget, status, timeline_start, timeline_end, created_at, updated_at
        FROM public.projects
        WHERE workspace_id = p_workspace_id AND deleted_at IS NULL
    ),
    inv AS (
        SELECT id, project_id, invoice_number, total, status, due_date, outstanding_balance, created_at, currency
        FROM public.invoices
        WHERE workspace_id = p_workspace_id AND deleted_at IS NULL
    ),
    -- Completed payments on live INR invoices: the only money the dashboard counts.
    pay AS (
        SELECT p.amount, p.payment_date
        FROM public.payments p
        JOIN public.invoices i ON i.id = p.invoice_id
        WHERE p.workspace_id = p_workspace_id
          AND p.deleted_at IS NULL
          AND p.status = 'completed'
          AND i.currency = 'INR'
          AND i.deleted_at IS NULL
    ),
    months AS (
        SELECT b.bucket_start, COALESCE(SUM(p.amount), 0) AS total
        FROM (
            SELECT (date_trunc('month', v_ist_today::timestamp) - make_interval(months => g))::date AS bucket_start
            FROM generate_series(0, 11) AS g
        ) b
        LEFT JOIN pay p
          ON p.payment_date >= (b.bucket_start::timestamp AT TIME ZONE 'Asia/Kolkata')
         AND p.payment_date < (((b.bucket_start + interval '1 month')::date)::timestamp AT TIME ZONE 'Asia/Kolkata')
        GROUP BY b.bucket_start
    ),
    days AS (
        SELECT b.day_start, COALESCE(SUM(p.amount), 0) AS total
        FROM (SELECT (v_ist_today - g) AS day_start FROM generate_series(0, 6) AS g) b
        LEFT JOIN pay p
          ON p.payment_date >= (b.day_start::timestamp AT TIME ZONE 'Asia/Kolkata')
         AND p.payment_date < (((b.day_start + 1)::timestamp) AT TIME ZONE 'Asia/Kolkata')
        GROUP BY b.day_start
    )
    SELECT jsonb_build_object(
        'profile', jsonb_build_object(
            'name', (SELECT full_name FROM public.profiles WHERE id = v_caller_profile)
        ),
        'metrics', jsonb_build_object(
            'total_clients', (
                SELECT COUNT(*) FROM public.clients
                WHERE workspace_id = p_workspace_id AND deleted_at IS NULL
            ),
            'active_projects', (
                SELECT COUNT(*) FROM proj
                WHERE status IN ('proposal', 'approved', 'contract_signed', 'advance_paid', 'in_progress', 'delivered', 'invoice_sent')
            ),
            'pipeline', (
                SELECT jsonb_build_object(
                    'Proposal Sent', COUNT(*) FILTER (WHERE status = 'proposal'),
                    'Contract Sent', COUNT(*) FILTER (WHERE status = 'contract_signed'),
                    'In Progress', COUNT(*) FILTER (WHERE status IN ('advance_paid', 'in_progress', 'delivered')),
                    'Invoice Shared', COUNT(*) FILTER (WHERE status = 'invoice_sent')
                ) FROM proj
            ),
            'unpaid_invoice_count', (
                SELECT COUNT(*) FROM inv
                WHERE status NOT IN ('paid', 'cancelled', 'draft')
            ),
            'outstanding', (
                SELECT COALESCE(SUM(COALESCE(outstanding_balance, total)), 0) FROM inv
                WHERE currency = 'INR' AND status NOT IN ('paid', 'cancelled', 'draft')
            ),
            'earned_this_month', (
                SELECT COALESCE(SUM(amount), 0) FROM pay
                WHERE payment_date >= (date_trunc('month', v_ist_today::timestamp) AT TIME ZONE 'Asia/Kolkata')
                  AND payment_date < (((v_ist_today + 1)::timestamp) AT TIME ZONE 'Asia/Kolkata')
            ),
            'monthly_revenue', (
                SELECT COALESCE(jsonb_agg(total ORDER BY bucket_start), '[]'::jsonb) FROM months
            ),
            'month_labels', (
                SELECT COALESCE(jsonb_agg(to_char(bucket_start, 'Mon YYYY') ORDER BY bucket_start), '[]'::jsonb) FROM months
            ),
            'daily_revenue', (
                SELECT COALESCE(jsonb_agg(total ORDER BY day_start), '[]'::jsonb) FROM days
            ),
            'aging', (
                SELECT jsonb_build_object(
                    'overdue', COALESCE(SUM(CASE WHEN due_date < v_ist_today
                                                 THEN COALESCE(outstanding_balance, total) ELSE 0 END), 0),
                    'due_7d',  COALESCE(SUM(CASE WHEN due_date BETWEEN v_ist_today AND v_ist_today + 7
                                                 THEN COALESCE(outstanding_balance, total) ELSE 0 END), 0),
                    'later',   COALESCE(SUM(CASE WHEN due_date > v_ist_today + 7
                                                 THEN COALESCE(outstanding_balance, total) ELSE 0 END), 0)
                )
                FROM inv
                WHERE currency = 'INR' AND status NOT IN ('paid', 'cancelled', 'draft')
            )
        ),
        'recent_projects', (
            SELECT COALESCE(jsonb_agg(to_jsonb(p.*)), '[]'::jsonb)
            FROM (
                SELECT id, name, client_id, budget, status, timeline_start, timeline_end, created_at, updated_at
                FROM proj
                ORDER BY created_at DESC
                LIMIT 10
            ) p
        ),
        'recent_invoices', (
            SELECT COALESCE(jsonb_agg(to_jsonb(i.*)), '[]'::jsonb)
            FROM (
                SELECT id, project_id, invoice_number, total, status, due_date, outstanding_balance, created_at
                FROM inv
                ORDER BY created_at DESC
                LIMIT 10
            ) i
        ),
        'recent_activities', (
            SELECT COALESCE(jsonb_agg(to_jsonb(a.*)), '[]'::jsonb)
            FROM (
                SELECT id, project_id, action, details, created_at
                FROM public.activity_logs
                WHERE workspace_id = p_workspace_id
                ORDER BY created_at DESC
                LIMIT 20
            ) a
        )
    ) INTO v_result;

    RETURN v_result;
END;
$$;
