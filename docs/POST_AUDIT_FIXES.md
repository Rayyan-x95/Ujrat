# Post-Audit Fixes — UI/UX, Performance, Architecture

**Date:** 2026-12-05 · **Source audit:** full-page review (30 fresh captures under `%TEMP%\opencode\ui-audit\current\`, compared against Phase 0 baselines) + source inspection.
**Status key:** ✅ fixed & verified · 🔍 investigated, not a bug · ⏸ deferred with reason · 👤 owner-only

## P0 — defects

| # | Finding | Status | Fix / evidence |
|---|---|---|---|
| 1 | Failed payments labeled “Confirmed” (`PaymentsTemplate.tsx:124`) | ✅ | Action cell now renders by status: completed → “Confirmed”, failed → “Failed” (destructive), pending_verification → “Pending verification”. Screenshot `payments-light-v2.png`. |
| 2 | “GST Collected ₹0.00” beside paid invoices | 🔍 | Live probe: all 10 paid test invoices are zero-rated seeds (`subtotal = total`, splits 0), so ₹0.00 is correct for that data. Defensive legacy guard added anyway (client + SQL): splits used when > 0, else `total − subtotal`. |
| 3 | Dashboard “−100% / ₹0.00 less than last month” at zero revenue | ✅ | Zero-state guard: `thisMonthRev = 0 && lastMonthRev > 0` → “No revenue recorded this month”, no badge. Paid test invoices are seed data; logic verified by reading `revenueComparison`. |
| 4 | Decorative grey dots on every KPI card implying status | ✅ | Removed fallback dot in `StatCard` (DashboardTemplate). |
| 5 | Invoice rows: 5–6 labeled buttons per row | ✅ | New shared `OverflowMenu` (`shared/ui/Menu.tsx`, portal + fixed positioning because `Table` clips absolute panels). Only the contextual primary stays inline (Issue / Verify / Mark paid); Copy UPI ID, Share, WhatsApp, Details, Print, Edit, Delete, Reject moved into the menu. Screenshots `invoices-light-v2.png`, `invoices-menu-open.png`; rail tests updated. |
| 6 | Payments filter tabs show no counts | ✅ | Four 1-row count queries (`pageSize: 1`, read `total`); tabs render `ALL 20 · PENDING 0 · COMPLETED 12 · FAILED 8` on seeded data. Screenshot `payments-light-v2.png`. |

## P1 — UI/UX

| Finding | Status | Notes |
|---|---|---|
| No dark mode (biggest “invisible redesign” gap) | ✅ | The design system already had a complete commented-out `.dark` token block — enabled it. Default = OS `prefers-color-scheme`; manual Light/Dark segmented toggle in Settings → Profile & Account → Appearance (`shared/lib/theme.ts`, persisted to `localStorage`, applied pre-paint by `public/theme-init.js` to avoid FOUC under strict CSP). Print view hardcodes paper-white, unaffected. `bg-foreground/text-background` card pairs invert cleanly in dark. Verified: toggle click flips `html.dark` + stores pref; dark captures `home-dark.png`, `dashboard-dark.png` inspected. |
| Dashboard hierarchy (7 equal-weight cards) | ⏸ | Dots + delta fixed; full reorder (money-owed first, aging demoted) deferred — needs product call on card priority, not a bug fix. |
| Undo toasts for archive/delete | ⏸ | Needs restore mutations for clients/projects + toast action support. Deferred, documented here. |
| Optimistic updates (mark-paid/verify) | ⏸ | Mutations currently refetch; optimistic cache writes risk metrics/list drift with the new RPC metrics query. Deferred. |
| Landing page length/repetition | ⏸ | Content/positioning decision, not code. Marketing copy unchanged throughout (per plan). |
| Mobile FAB overlaps cards | 🔍 | Standard FAB behavior over scrolling content; bottom-nav clearance already handled. No change. |
| First-run signup dead-ends at “check your email” | 👤 | Root cause is the pending SMTP + `mailer_autoconfirm` owner decision (see below), not UI copy. |

## P1 — Performance

| Finding | Status | Notes |
|---|---|---|
| Invoices page downloaded up to 1000 rows to sum 3 header numbers + render all rows | ✅ | Server pagination (10/page) with controlled server search; header metrics moved to SQL. New RPC `get_invoice_metrics` (migration `20261205000003_invoice_metrics_rpc.sql`, applied live via `supabase db push`). GSTR-1 CSV export fetches the full set on demand. RPC vs old client math on live data: identical (`total_invoiced 600000`, `gst_collected 0`, `outstanding 300000`). |
| Migration push blocked by duplicate history rows | ✅ | 8 remote-only duplicate history versions marked `reverted` via `supabase migration repair` (history table only; no objects touched), then push applied cleanly. Live history now matches repo files exactly. |
| CommandPalette / pickers still fetch `pageSize: 1000` clients+projects | ⏸ | Bounded by picker UX (needs all names for search select); invoices was the hot path. Revisit with server search if workspaces grow past ~1k rows. |
| Bundle: react 257KB / supabase 196KB / zod 82KB raw | 🔍 | Landing already lazy-loads auth (~100KB gzip initial). Sentry added as lazy chunk (below). No further action without a profiler pass. |
| Already good (unchanged) | — | Self-hosted Inter with `font-display: swap`, service worker, immutable asset caching, 14 prerendered routes, route-level code splitting. Remaining latency floor is the Supabase free tier (owner upgrade). |

## P2 — Architecture

| Finding | Status | Notes |
|---|---|---|
| No error tracking | ✅ | Created Sentry project `ninety5/ujrat` (org `ninety5`). `@sentry/react` wired in `main.tsx` as a lazy, env-gated `VITE_SENTRY_DSN` init (`tracesSampleRate: 0.1`); zero bundle cost when unset. CSP `connect-src` allows `https://*.ingest.us.sentry.io` in `vercel.json` + `docker/security-headers.conf`. Verified end-to-end: forced error delivered (envelope HTTP 200) and appears as issue `UJRAT-1`. Two `qa-sentry-probe-*` test issues can be resolved/ignored in Sentry. DSN is a public client key; it currently lives only in the gitignored local `frontend/.env`, so **`VITE_SENTRY_DSN` must be set in the Vercel and Docker build environments for production** (owner step below). |
| Templates import services directly (`ProjectService`, `PaymentService` in `InvoicesTemplate`) | ✅ | Portal-token regeneration and UPI-link generation now exposed from `useInvoices`; template imports removed. |
| Projects progress-bar colors unexplained (amber at 60%) | ✅ | Threshold encoding existed (≥75 blue / else amber / 100 green) but amber reads as warning for normal mid-states. Simplified: primary everywhere, green only at 100%. |
| Monolith templates (Landing 882, Dashboard 858, Invoices 744 lines; PublicPages holds 12 pages) | ⏸ | Splitting is pure churn with regression risk and no user benefit at current team size. Revisit only when touching those files for features. |
| E2E coverage thin (2 specs vs 361 unit) | ⏸ | Unit tests updated for all changes above (invoice rail now drives the overflow menu; 361/361 green). Auth/settings e2e deferred. |

## Verification (this pass)

- `npm run typecheck` clean · `npm test` **361/361** · `npm run build` green · `npm run validate:migrations` passed (38 files).
- Screenshots viewed: `current/home-dark.png`, `current/dashboard-dark.png`, `current/invoices-light-v2.png`, `current/invoices-menu-open.png`, `current/payments-light-v2.png`, `current/settings-light-v2.png` (+ toggle functional check: `html.dark` flips, `localStorage ujrat-theme=dark`).
- RPC parity probe (live): RPC = client aggregation exactly.
- Sentry probe: envelope 200, issue `UJRAT-1` created.
- Migrations: `20261205000003` applied live; history repaired (8 duplicate rows reverted).

## Owner-only remaining (unchanged, cannot be coded away)

1. Supabase plan upgrade off free tier (pause/backup risk, ~0.7–1s/call gateway floor).
2. SMTP + `mailer_autoconfirm` decision; leaked-password protection toggle.
3. GitHub repo → private + fork check.
4. Stripe secrets (`STRIPE_SECRET_KEY`/`STRIPE_WEBHOOK_KEY`) — only if card payments are ever enabled.
5. Set `VITE_SENTRY_DSN` in Vercel + Docker build envs (`frontend/.env` is gitignored; local dev already has it). Project: `ninety5/ujrat` on Sentry.

---

# Audit 2 — 2026-12-06

Second full-page pass: light and dark captures of every authenticated page, prerendered public pages, 390 px mobile, plus an automated DOM scan for horizontal overflow, unnamed controls, and missing alt text (`%TEMP%\opencode\ui-audit\audit2\`).

## Fixed

| Area | Finding | Fix |
|---|---|---|
| Auth (dark) | Brand panel used `bg-foreground`/`text-background`, which invert in dark mode into a white slab beside the dark form | Panel pinned to `bg-neutral-950 text-white` with fixed `text-white/*` variants (`AuthLayout.tsx`) |
| Invoices (390 px) | Header action row overflowed the viewport | `flex-wrap` on the action row (`InvoicesTemplate.tsx`) |
| Tables | Search inputs in dashboard/invoices/payments had no accessible name | `Table.tsx` derives `aria-label` from placeholder; payments UTR search labelled explicitly |
| Row actions | `OverflowMenu` was mouse-only and dropped focus on close | Focuses first menuitem on open, ArrowUp/Down roving focus, Escape returns focus to trigger (`Menu.tsx`) |

## Copy corrections — claims the code did not support

Verified against `000_baseline.sql`, `20261108000002_contract_sign_tx.sql`, `20261020000005_portal_signature_hardening.sql`, `20261123000001_atomic_settlement_and_payment_guards.sql`.

| Claim | Reality | Now says |
|---|---|---|
| "append-only" contract audit trail | Table had UPDATE + DELETE RLS policies and no immutability trigger | Claim made true: migration `20261206000001` drops those policies, revokes UPDATE/DELETE grants, adds a `BEFORE UPDATE OR DELETE` trigger that raises for every role (CASCADE still allowed once the parent contract is gone). Verified live: update and delete both return `42501 permission denied` |
| "signer email hash" / "signer email" recorded | Only `signature_name`, `signature_image`, `signature_type`, `ip_address`, `signature_date` are stored | "signer name, UTC timestamp, and IP address" |
| "browser user agent" / "browser metadata" recorded | No user-agent column anywhere | Removed |
| "on-chain" | No blockchain in the product | Removed |
| "instant transfers/settlement" | UPI credit timing is set by the banks | "direct settlement … final credit timing is set by your bank" |
| Self-hosted edition available | Proprietary product, no LICENSE, hosted only | "No. Ujrat is a proprietary product offered as a hosted service only" (landing + `/faq` + `/docs`) |
| `/docs` "Deploy on Vercel & Supabase" quickstart | No public source or deployment rights | Retitled "Architecture & Local Development"; states source/config are team-only |
| Footer "premium" | Vague puffery | Removed |

## Verified, not bugs

- Token inversions (`bg-foreground`/`text-background`) are intentional and invert cleanly; only the auth brand panel needed a fixed surface.
- Projects table overflows its own `overflow-auto` scroll container at 390 px — intended column density, no page-level horizontal scroll.

## Verification

`typecheck` clean · `lint` clean (warnings pre-existing) · **361/361** tests · `build` 14 routes · `validate:migrations` (39 files) · `validate:security` passed · append-only probe against live DB blocked both mutations.

## Owner-only (unchanged)

Same five items as the previous section. `VITE_SENTRY_DSN` still needs to be set in hosting envs.
