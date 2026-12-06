-- Inherited-audit fixes (scale + dead email queue):
--
-- 1. get_portal_bundle inserted a portal_view row on EVERY call and then
--    COUNT/MAX-scanned all views for the project. Reads now insert at most
--    one view row per project per hour; view counts plateau instead of
--    growing with every refresh, print, submit, and checkout click.
-- 2. submit_portal_signature queued email_logs rows ('pending') that no
--    sender ever processed, and no surface rendered them. The email insert
--    is removed; the signature, contract/project updates, and activity log
--    are unchanged. (Freelancer-lane sign_contract_transactional never
--    queued email.)
-- 3. Retention cron deleted 18 months of logs in single unbounded
--    statements with no created_at-leading index, and payment_audit_logs /
--    file_uploads were never pruned. Adds created_at indexes, batched
--    deletes (5,000 per round), and the two missing tables.

-- ---------------------------------------------------------------------------
-- 1. Bundle: at most one portal_view row per hour per project.
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.get_portal_bundle(token_val text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_project_id UUID;
  v_workspace_id UUID;
  v_project jsonb;
  v_client jsonb;
  v_settings jsonb;
  v_proposal jsonb;
  v_contract jsonb;
  v_invoices jsonb;
  v_deliverables jsonb;
  v_view_count bigint;
  v_last_viewed timestamptz;
BEGIN
  SELECT p.id, p.workspace_id INTO v_project_id, v_workspace_id
  FROM public.projects p
  WHERE (p.portal_token_hash = encode(sha256(token_val::bytea), 'hex')
         OR (p.portal_token_prev_hash = encode(sha256(token_val::bytea), 'hex')
             AND p.portal_token_prev_expires_at > now()))
    AND p.deleted_at IS NULL
    AND public.portal_token_is_live(p.created_at, p.portal_token_expires_at);

  IF v_project_id IS NULL THEN
    RETURN jsonb_build_object(
      'project', NULL, 'client', NULL, 'settings', NULL,
      'proposal', NULL, 'contract', NULL, 'invoices', '[]'::jsonb,
      'deliverables', '[]'::jsonb, 'lastViewedAt', NULL, 'viewCount', 0
    );
  END IF;

  -- Fire-and-forget view tracking, throttled: at most one row per project
  -- per hour, so read-heavy sharing does not grow the log (or the COUNT
  -- below) without bound. A failed insert never fails the read.
  BEGIN
    INSERT INTO public.activity_logs (id, workspace_id, project_id, action, details)
    SELECT gen_random_uuid(), v_workspace_id, v_project_id, 'portal_view', jsonb_build_object('via', 'get_portal_bundle')
    WHERE NOT EXISTS (
      SELECT 1 FROM public.activity_logs
      WHERE project_id = v_project_id
        AND action = 'portal_view'
        AND created_at > now() - interval '1 hour'
    );
  EXCEPTION WHEN OTHERS THEN
    NULL;
  END;

  SELECT to_jsonb(proj) INTO v_project
  FROM (
    SELECT p.id, p.workspace_id, p.client_id, p.name, p.description, p.budget,
           p.timeline_start, p.timeline_end, p.status, p.created_at, p.updated_at
    FROM public.projects p WHERE p.id = v_project_id
  ) proj;

  SELECT to_jsonb(cli) INTO v_client
  FROM (
    SELECT c.id, c.workspace_id, c.name, c.company, c.email, c.phone,
           c.whatsapp, c.address, c.state, c.gstin, c.currency,
           c.created_at, c.updated_at
    FROM public.clients c
    WHERE c.id = (SELECT client_id FROM public.projects WHERE id = v_project_id)
      AND c.deleted_at IS NULL
  ) cli;

  SELECT to_jsonb(s) INTO v_settings
  FROM (
    SELECT s.company_name, s.gstin, s.upi_id, s.logo_url, s.state,
           s.address, s.phone, s.bank_name, s.bank_account_no, s.bank_ifsc,
           s.is_gst_registered, s.tax_scheme, s.lut_number
    FROM public.workspace_settings s WHERE s.workspace_id = v_workspace_id
  ) s;

  SELECT to_jsonb(prop) INTO v_proposal
  FROM (
    SELECT prop.id, prop.workspace_id, prop.project_id, prop.introduction,
           prop.scope, prop.pricing, prop.timeline, prop.terms,
           prop.status, prop.created_at, prop.updated_at
    FROM public.proposals prop
    WHERE prop.project_id = v_project_id AND prop.deleted_at IS NULL
      AND prop.status <> 'draft'
  ) prop LIMIT 1;

  SELECT to_jsonb(contr) INTO v_contract
  FROM (
    SELECT contr.id, contr.workspace_id, contr.project_id, contr.title,
           contr.introduction, contr.payment_schedule, contr.terms,
           contr.status, contr.created_at, contr.updated_at
    FROM public.contracts contr
    WHERE contr.project_id = v_project_id AND contr.deleted_at IS NULL
      AND contr.status IN ('sent', 'signed')
  ) contr LIMIT 1;

  SELECT COALESCE(jsonb_agg(to_jsonb(inv) || jsonb_build_object('invoice_items', COALESCE(items, '[]'::jsonb))), '[]'::jsonb)
  INTO v_invoices
  FROM (
    SELECT i.* FROM public.invoices i
    WHERE i.project_id = v_project_id AND i.deleted_at IS NULL AND i.status <> 'draft'
  ) inv,
  LATERAL (
    SELECT COALESCE(jsonb_agg(to_jsonb(ii.*)), '[]'::jsonb) AS items
    FROM public.invoice_items ii WHERE ii.invoice_id = inv.id
  ) items_holder;

  SELECT COALESCE(jsonb_agg(to_jsonb(d.*)), '[]'::jsonb) INTO v_deliverables
  FROM public.deliverables d
  WHERE d.project_id = v_project_id AND d.deleted_at IS NULL;

  SELECT COUNT(*)::bigint, MAX(created_at)
  INTO v_view_count, v_last_viewed
  FROM public.activity_logs
  WHERE project_id = v_project_id AND action = 'portal_view';

  RETURN jsonb_build_object(
    'project', v_project, 'client', v_client, 'settings', v_settings,
    'proposal', v_proposal, 'contract', v_contract, 'invoices', v_invoices,
    'deliverables', v_deliverables,
    'lastViewedAt', v_last_viewed, 'viewCount', v_view_count
  );
END;
$$;

-- ---------------------------------------------------------------------------
-- 2. submit_portal_signature: no email queue (nothing sends, nothing reads).
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.submit_portal_signature(
  token_val text,
  sig_name text,
  ip_addr text DEFAULT NULL,
  sig_image text DEFAULT NULL,
  sig_type text DEFAULT 'drawn'
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_project_id UUID;
  v_workspace_id UUID;
  v_contract_id UUID;
  v_freelancer_profile_id UUID;
  v_project_name TEXT;
  v_client_name TEXT;
  v_headers jsonb;
  v_xff_parts text[];
  v_server_ip TEXT;
  v_inserted_id UUID;
BEGIN
  IF sig_name IS NULL OR char_length(btrim(sig_name)) < 2 THEN
    RAISE EXCEPTION 'Signature name is required';
  END IF;

  SELECT p.id, p.workspace_id, p.name, cl.name INTO v_project_id, v_workspace_id, v_project_name, v_client_name
  FROM public.projects p
  JOIN public.clients cl ON cl.id = p.client_id
  WHERE (p.portal_token_hash = encode(sha256(token_val::bytea), 'hex')
         OR (p.portal_token_prev_hash = encode(sha256(token_val::bytea), 'hex')
             AND p.portal_token_prev_expires_at > now()))
    AND p.deleted_at IS NULL
    AND public.portal_token_is_live(p.created_at, p.portal_token_expires_at);

  IF v_project_id IS NULL THEN
    RAISE EXCEPTION 'Invalid or expired portal token';
  END IF;

  -- A client can only sign a contract that was sent (or one already signed,
  -- for idempotent re-signing); draft/void contracts are not signable.
  SELECT c.id INTO v_contract_id
  FROM public.contracts c
  WHERE c.project_id = v_project_id
    AND c.deleted_at IS NULL
    AND c.status IN ('sent', 'signed');

  IF v_contract_id IS NULL THEN
    RAISE EXCEPTION 'Contract is not available for signing';
  END IF;

  -- Legal-signature IP evidence must not be client-supplied. PostgREST
  -- exposes the request headers; the edge proxy appends the real client IP
  -- last, so the last x-forwarded-for entry is the unspoofable one. The
  -- ip_addr parameter is kept for cached clients but deliberately ignored.
  v_headers := COALESCE(current_setting('request.headers', true)::jsonb, '{}'::jsonb);
  v_xff_parts := regexp_split_to_array(COALESCE(v_headers->>'x-forwarded-for', ''), '\s*,\s*');
  v_server_ip := COALESCE(NULLIF(btrim(v_xff_parts[array_upper(v_xff_parts, 1)]), ''), 'unknown');

  SELECT w.profile_id INTO v_freelancer_profile_id
  FROM public.workspaces w
  WHERE w.id = v_workspace_id;

  INSERT INTO public.contract_signatures (
    id, workspace_id, contract_id, signature_name, signature_image,
    signature_type, ip_address, signature_date
  ) VALUES (
    gen_random_uuid(), v_workspace_id, v_contract_id, sig_name, sig_image,
    COALESCE(sig_type, 'drawn'), v_server_ip, now()
  )
  ON CONFLICT (contract_id) DO NOTHING
  RETURNING id INTO v_inserted_id;

  UPDATE public.contracts
  SET status = 'signed', updated_at = now()
  WHERE id = v_contract_id;

  -- Only advance the project from its valid predecessor. A project that has
  -- already moved on keeps its status instead of raising and rolling the
  -- signature insert away.
  UPDATE public.projects
  SET status = 'contract_signed', updated_at = now()
  WHERE id = v_project_id AND status = 'approved';

  -- Audit log only for the call that stored the signature. A re-sign keeps
  -- the first row, so logging the caller's name/image here would attribute
  -- signing to evidence that was never saved.
  IF v_inserted_id IS NOT NULL THEN
    INSERT INTO public.activity_logs (
      workspace_id, profile_id, project_id, action, details
    ) VALUES (
      v_workspace_id, v_freelancer_profile_id, v_project_id,
      'contract_signed_by_client',
      jsonb_build_object(
        'signature_name', sig_name,
        'signature_type', COALESCE(sig_type, 'drawn'),
        'contract_id', v_contract_id,
        'project_name', v_project_name,
        'client_name', v_client_name,
        'signed_at', now(),
        'has_signature_image', (sig_image IS NOT NULL)
      )
    );
  END IF;

  RETURN NULL;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.submit_portal_signature(text, text, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_portal_signature(text, text, text, text, text) TO anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 3. Retention cron: created_at indexes + batched deletes + missing tables.
-- ---------------------------------------------------------------------------

CREATE INDEX IF NOT EXISTS idx_activity_logs_created_at ON public.activity_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_email_logs_created_at ON public.email_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_tax_audit_logs_created_at ON public.tax_audit_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_payment_audit_logs_created_at ON public.payment_audit_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_file_uploads_created_at ON public.file_uploads(created_at);

SELECT cron.unschedule('ujrat-log-retention')
WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'ujrat-log-retention');

SELECT cron.schedule('ujrat-log-retention', '37 20 * * *', $job$
  DO $do$
  DECLARE
    v_deleted int;
  BEGIN
    LOOP
      DELETE FROM public.activity_logs
      WHERE id IN (SELECT id FROM public.activity_logs WHERE created_at < now() - interval '18 months' LIMIT 5000);
      GET DIAGNOSTICS v_deleted = ROW_COUNT;
      EXIT WHEN v_deleted = 0;
    END LOOP;

    LOOP
      DELETE FROM public.email_logs
      WHERE id IN (SELECT id FROM public.email_logs WHERE created_at < now() - interval '18 months' LIMIT 5000);
      GET DIAGNOSTICS v_deleted = ROW_COUNT;
      EXIT WHEN v_deleted = 0;
    END LOOP;

    LOOP
      DELETE FROM public.tax_audit_logs
      WHERE id IN (SELECT id FROM public.tax_audit_logs WHERE created_at < now() - interval '18 months' LIMIT 5000);
      GET DIAGNOSTICS v_deleted = ROW_COUNT;
      EXIT WHEN v_deleted = 0;
    END LOOP;

    LOOP
      DELETE FROM public.payment_audit_logs
      WHERE id IN (SELECT id FROM public.payment_audit_logs WHERE created_at < now() - interval '18 months' LIMIT 5000);
      GET DIAGNOSTICS v_deleted = ROW_COUNT;
      EXIT WHEN v_deleted = 0;
    END LOOP;

    LOOP
      DELETE FROM public.file_uploads
      WHERE id IN (SELECT id FROM public.file_uploads WHERE created_at < now() - interval '18 months' LIMIT 5000);
      GET DIAGNOSTICS v_deleted = ROW_COUNT;
      EXIT WHEN v_deleted = 0;
    END LOOP;
  END
  $do$;
$job$);

-- ---------------------------------------------------------------------------
-- 4. Payment status counts in one round trip (was four pageSize:1 list
--    queries on the payments page, all refetched on every confirm).
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.get_payment_counts(p_workspace_id UUID)
RETURNS JSONB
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

  RETURN jsonb_build_object(
    'total', (SELECT COUNT(*) FROM public.payments WHERE workspace_id = p_workspace_id AND deleted_at IS NULL),
    'pending', (SELECT COUNT(*) FROM public.payments WHERE workspace_id = p_workspace_id AND deleted_at IS NULL AND status = 'pending'),
    'completed', (SELECT COUNT(*) FROM public.payments WHERE workspace_id = p_workspace_id AND deleted_at IS NULL AND status = 'completed'),
    'failed', (SELECT COUNT(*) FROM public.payments WHERE workspace_id = p_workspace_id AND deleted_at IS NULL AND status = 'failed')
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.get_payment_counts(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_payment_counts(UUID) TO authenticated, service_role;
