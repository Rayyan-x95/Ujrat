# UI Redesign — Phase 7 QA Gate Report

**Date:** 2026-12-05 · **Plan:** `docs/UI_REDESIGN_PLAN.md` · **Prior audit:** `docs/UI_AUDIT_PHASE0.md`
**Verdict:** No remaining code blockers. Rendered audits clean, Lighthouse contrast/SEO regressions fixed, migration drift reconciled, interaction-state matrix COMPLETE (100%, checker-verified). Residual items are owner-only platform actions.

## 1. design-qa finish lint (`finish_lint.py` over `frontend/src`)

First run: **5 BLOCKERs** — all `FOCUS_REMOVED` (raw `outline-none` with no focus-visible replacement). All fixed:

| Location | Fix |
|---|---|
| `CommandPalette.tsx` search input | `focus-visible:ring-2 ring-inset ring-primary/50` |
| `TaxReportsModal.tsx` dialog container | `focus-visible:ring-2 ring-primary/50` |
| `LandingPage.tsx` hero email input | `focus-visible:ring-2 ring-inset ring-primary/40` |
| `LandingPage.tsx` FAQ summary | `focus-visible:ring-2 ring-inset ring-primary/40` |
| `PublicPages.tsx` FAQ summary | `focus-visible:ring-2 ring-inset ring-primary/40` |

Re-run: **0 BLOCKER, 0 HIGH, 9 WARN**, generic risk from 6 template traits. Warnings disposition:
- `TOKEN_DRIFT` (46 raw colors): print-view neutral palette (intentional paper fidelity) + semantic status hues — accepted.
- `TEMPLATE_DEFAULT` ×5: uppercase eyebrows, unified card shadows, numbered onboarding steps, hero copy, dotted meta strings — all deliberate system choices (see §5).
- `SAMPLE_DATA` ×2: form placeholder examples (`Acme Designs`, `you@example.com`) — functional placeholders, accepted.

## 2. Rendered audits (design-qa `capture_snapshot` + `rendered_audit.py`, real keyboard pass)

| Snapshot | Result |
|---|---|
| Home 1440px | **CLEAN** (1 waived) |
| Home 320px | **CLEAN** after fixes (1 waived) |
| Pricing 1440px | **CLEAN** |

Fixes made from rendered findings:
- `FOCUS_OBSCURED` at 320px → `scroll-padding-top: 72px` on `html` (`index.css`, clears the sticky headers) **and** workflow step selector changed from horizontal scroll-strip to wrapping rows (focused buttons were clipped by the scroll container).
- `TEXT_CONTRAST` on disabled “Previous” pagination (1.81:1) → **waived** with WCAG 1.4.3 inactive-component exception (`docs/qa/waivers.csv`); enabled controls meet 4.5:1.

## 3. Lighthouse (live + localhost re-check)

| Route | Perf | A11y | SEO | Notes |
|---|---|---|---|---|
| `/` live (pre-fix) | 94 | 96 | 92 | 3 contrast items = onboarding step chips (primary on primary/10 ≈ 4.45:1) |
| `/` localhost (post-fix) | 77* | **100** | **100** | contrast pass, `robots-txt` pass (*local static server, no CDN/compression) |
| `/pricing` live | 100 | 100 | 100 | contrast pass |
| `/features` live | 100 | 100 | 100 | contrast pass |

Chip fix: step numbers are now solid `bg-primary` with white numerals (6.0:1). The live SEO 92 was a transient `robots-txt` failure during a deployment window (file verified valid: 200 `text/plain`); localhost re-check scores `robots-txt` 1/1.

## 4. Interaction-state matrix (`docs/qa/states.csv`, checker verdict COMPLETE, 100% covered)

| Surface | Coverage | Notes |
|---|---|---|
| Landing (page) | 3/3 | — |
| Dashboard (data_view) | 5/5 | `empty`: Quick Setup Guide + zero KPIs captured via empty `get_dashboard_data` RPC response |
| Invoices (data_view) | 5/5 | `error`: retryable error card added this pass (template previously ignored the query error) |
| Payments (data_view) | 5/5 | `error`: retryable error card added this pass (same fix) |
| Sign-in (form) | 6/6 | `submitting`: form-local loading state this pass (global flag previously unmounted the form behind the route loader; button spinner + disabled now verified in DOM and screenshot) |
| Settings (form) | 6/6 | — |
| Portal (page) | 3/3 | — |
| Print view (page) | 3/3 | — |

Closing the last 4 states required code fixes, not just captures: `useInvoices`/`usePayments` now expose `refetch` and both templates render a Dashboard-style "Failed to Load …" card with Retry Loading (regression test in `mobile-layout.test.tsx`; suite 361/361); `AuthPage` now drives its button spinner from form-local state instead of the global `authLoading` flag. Evidence: 80+ screenshots under `%TEMP%\opencode\ui-audit\` (Phase 0–7), including the final-pass captures `phase7-dashboard-empty.png`, `phase7-invoices-error.png`, `phase7-payments-error.png`, `phase7-login-submitting.png` (all viewed). Checker re-run after the final pass: `COMPLETE (8 surfaces, 100% of required states covered; 0 blocker, 0 high, 0 warn)`.

## 5. Unslop audit (manual, against Phase 0–6 screenshots)

Passes applied across Phases 1–6: quiet chrome (one blue accent, hairlines over shadows/glows), Lucide icons only (no emoji), gradients removed (hero glow, onboarding panel), uppercase eyebrows + time-aware dashboard greeting retained as documented system/moment exceptions, numeric data in mono with tabular figures, no invented claims or copy changes (facts preserved verbatim). Remaining template traits are the linter's WARNs above — accepted with reasons.

## 6. Migration-history drift — reconciled

Live history had 38 entries vs 34 repo files: 7 migrations applied live under different version timestamps than their repo filenames, and 3 live-only migrations with no repo file.

- **Renamed pairs (7):** marked applied in live history via the official path — `supabase migration repair --status applied --remote` for `20261107000000`, `20261108000000`, `20261108000001`, `20261108000002`, `20261123000001`, `20261205000001`, `20261205000002`. Verified: live history now 45 entries containing every repo version; future `db push` will not re-run them.
- **Live-only (3):** recovered verbatim from `supabase_migrations.schema_migrations.statements` into repo files `20261106181157_dashboard_aging_rpc.sql`, `20261106181217_retention_cron_rescope.sql`, `20261106182042_revoke_anon_sign_contract.sql` (the first is superseded by `20261108172024`).
- **Validator:** `npm run validate:migrations` passes (000_baseline + 36 timestamped).
- Cosmetic leftovers (harmless): duplicate live entries for `dashboard_aging_overdue` (applied twice on Nov 6) and the Nov 6 originals of renamed migrations remain in history alongside the repaired repo versions.

## 7. Remaining (owner-only)

1. Supabase plan upgrade (free-tier gateway latency floor ~0.7–1s/call), SMTP + `mailer_autoconfirm` decision, leaked-password protection toggle.
2. GitHub repo visibility → private + fork check; Stripe secrets if card payments are ever enabled.

## 8. Post-audit fixes (2026-12-05)

A follow-up full-page audit (UI/UX/perf/architecture) found additional defects beyond the Phase 7 gate — most notably payments mislabeling failed rows as “Confirmed”, an unusable sign-in submitting state, missing invoices/payments fetch-error surfaces, and no dark mode. All are fixed, verified, and documented in `docs/POST_AUDIT_FIXES.md`, including: dark mode (system default + Settings toggle), invoices server pagination + `get_invoice_metrics` RPC (migration `20261205000003`), invoice overflow actions, payments filter counts, Sentry error tracking (`ninety5/ujrat`), and the remaining deferred/owner items.
