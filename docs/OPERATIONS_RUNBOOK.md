# Ujrat Operations Runbook

## Overview
This runbook covers operational routines, emergency incident responses, security audits, and key rotation procedures for the Ujrat platform.

---

## 1. Secrets & Key Rotation Procedures

### Supabase Anon Key & Service Role Key Rotation
1. Navigate to **Supabase Dashboard** > **Project Settings** > **API**.
2. Under **Project API keys**, click **Generate new key / Rotate Key**.
3. Update environment variables across deployments:
   - **Cloudflare Pages / Frontend**: `VITE_SUPABASE_ANON_KEY`
   - **Supabase Edge Functions**: `SUPABASE_SERVICE_ROLE_KEY`
4. Redeploy frontend and Edge functions:
   ```bash
   npx supabase functions deploy payment-webhook --no-verify-jwt
   npx supabase functions deploy create-signed-url --no-verify-jwt
   ```

### Email Transports

Two paths, both opt-in and both Resend:

| Mail | Path | Configured in |
|---|---|---|
| Auth (password reset; signup verification if enabled) | Supabase Auth SMTP | Project auth config (`supabase config pull/push`); live values: `smtp.resend.com:465`, user `resend`, sender `Ujrat <no-reply@ninety5.in>` |
| "Email to client" on an issued invoice | `send-invoice-email` edge function -> Resend API | Edge secrets `RESEND_API_KEY`, `RESEND_FROM`, `APP_URL` |

`send-invoice-email` returns 503 until all three secrets exist. It only emails
`sent`/`viewed`/`pending_verification`/`partially_paid`/`overdue`/`paid`
invoices, mints the portal token itself (a client-supplied URL is never
trusted), and rate-limits per user at 10 emails per 10 minutes.

`public.email_logs` was dropped in `20261213135755` (nothing wrote or
dispatched it). Invoice email is `send-invoice-email` → Resend; do not
resurrect a queued-email table without a sender.

### Auth Password Policy (owner action)

The client enforces a 12-character minimum (`AuthService.signUp` /
`updatePassword`). Supabase's server-side default is **6**, so a direct API
signup can bypass the client rule until the project config matches:

1. Supabase Dashboard → **Authentication → Providers → Email**.
2. Set **Minimum password length** to `12`.
3. Verify: a direct `signUp` API call with an 8-character password must fail.

---

## 2. Row Level Security (RLS) & Access Audits

### Regular RLS Integrity Verification
To verify that all public client access goes strictly through `SECURITY DEFINER` RPC functions and that no direct table access is inadvertently exposed to anonymous callers:

1. Query policies on sensitive tables:
   ```sql
   SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual 
   FROM pg_policies 
   WHERE schemaname = 'public' 
     AND tablename IN ('projects', 'contracts', 'invoices', 'payments', 'deliverables', 'payment_attempts');
   ```
2. Verify that every table with user data has `ROW LEVEL SECURITY` enabled:
   ```sql
   SELECT relname, relrowsecurity 
   FROM pg_class 
   WHERE relnamespace = 'public'::regnamespace AND relkind = 'r';
   ```
3. Ensure no direct `portal_token` based `SELECT` or `UPDATE` policies exist on raw tables. Client access must strictly query `get_portal_project_overview`, `submit_portal_payment`, etc.

---

## 3. Database Backups & Point-In-Time Restore (PITR)

### Automated Daily Backups
- Supabase automatically takes scheduled physical backups.
- For manual schema dumps before running database migrations:
  ```bash
  npx supabase db dump -f supabase/backups/backup_$(date +%Y%m%d_%H%M%S).sql
  ```

### Restore Procedure
1. If data corruption or bad migration occurs, locate the target restore timestamp or dump file.
2. For logical restores:
   ```bash
   psql -h <db-host> -U postgres -d postgres -f supabase/backups/backup_target.sql
   ```
3. For managed PITR restores, initiate Point-in-Time Recovery directly from the Supabase Project Dashboard.

### Rebuilding from drifted data — migration-chain landmines
- `20261208120100_invoice_snapshots` backfills party/bank snapshot columns
  (`freelancer_gstin`, `client_gstin`, states) from *current*
  `workspace_settings`/`clients` into every pre-existing invoice, while
  `enforce_invoice_immutability` rejects changes to those columns on issued
  invoices. If any issued invoice's stored GSTIN/state differs from today's
  settings, the backfill raises and the **whole migration chain aborts**
  (every later-timestamped migration stays unapplied). Production applied
  cleanly on 2026-12-09 (74/74 snapshotted — every row happened to match) and
  fresh databases have no pre-existing rows, so this is latent. Before
  rebuilding from a drifted dataset, align invoice snapshots with settings,
  or run the backfill statement with the immutability trigger disabled.
- The portal RPCs call bare `sha256()` under `search_path = public`, so
  pgcrypto must live in the `public` schema. A rebuild that installs pgcrypto
  into `extensions` breaks every portal RPC at once.

---

## 4. Email Pipeline & SMTP Troubleshooting

### Monitoring Invoice Email
`send-invoice-email` persists no log table. Delivery outcome lives in the
function logs and the Resend dashboard:
```bash
supabase functions logs send-invoice-email
```
Resend → Emails shows delivered/bounced/complained per message.

### Common Failures & Remediation
1. **`send-invoice-email` returns 503:**
   - `RESEND_API_KEY`, `RESEND_FROM`, or `APP_URL` is missing. Set the edge
     secret and retry; the function refuses to half-send.
2. **Client did not receive the invoice email:**
   - Verify the client email in `clients`, check Resend delivery/bounce status,
     then resend from the invoice row. The portal link is also in the invoice.
3. **Client cannot open the portal:**
   - Tokens expire (90 days) and rotating a link retires the previous one after
     a 30-day grace. Re-send from the invoice; the client needs no login.

---

---

## 5. Automated Payment Gateway Webhook & Reconciliation

### Supported Gateways
- **Direct UPI / generic PSP**: HMAC-SHA256 signature in `x-webhook-signature` on `payment-webhook`
  (no Razorpay — UPI deep links only, per decision)

### Webhook Configuration
1. In the gateway dashboard (e.g., Razorpay Dashboard > Settings > Webhooks), create a new webhook endpoint:
   - **URL**: `https://<project-ref>.supabase.co/functions/v1/payment-webhook`
   - **Secret**: A strong random string
   - **Events**: `payment.captured`, `order.paid`
2. Set the secret in Supabase Secrets:
   ```bash
   npx supabase secrets set PAYMENT_WEBHOOK_SECRET=your_webhook_secret_here
   ```
3. Deploy the Edge Function (from `backend/`; `--no-verify-jwt` is required —
   `verify_jwt = false` is set in `config.toml` and auth happens in-function,
   or gateway reconciliation breaks):
   ```bash
   npx supabase functions deploy payment-webhook --no-verify-jwt
   ```
4. Verify reconciliation by querying `financial_audit_trail`:
   ```sql
   SELECT * FROM financial_audit_trail WHERE action = 'gateway_reconcile' ORDER BY created_at DESC LIMIT 20;
   ```

---

## 6. Progressive Web App (PWA) Maintenance & Cache Invalidation

### Service Worker Versioning
When shipping critical frontend visual or architectural updates:
1. Increment `CACHE_NAME` in `public/sw.js` (e.g. `ujrat-v2`).
2. The service worker will automatically clear older caches during the `activate` lifecycle hook and claim clients.
3. Offline fallback page is located at `public/offline.html`.

---

## 7. Deployment Verification Checklist

Before promoting any release to production:
- [ ] Run automated tests: `npm test`
- [ ] Verify production bundle builds cleanly: `npm run build`
- [ ] Verify RLS migrations applied to target Supabase instance (`npm run validate:migrations`).
- [ ] Ensure Supabase edge functions deployed and secrets configured:
  - `payment-webhook` (`PAYMENT_WEBHOOK_SECRET`)
  - `create-signed-url` (portal token in request body; no secret)
- [ ] Verify CORS headers and domain whitelist in Supabase Edge Functions.

