# Post-Audit Fixes â€” UI/UX, Performance, Architecture

**Date:** 2026-12-05 Â· **Source audit:** full-page review (30 fresh captures under `%TEMP%\opencode\ui-audit\current\`, compared against Phase 0 baselines) + source inspection.
**Status key:** âœ… fixed & verified Â· ðŸ” investigated, not a bug Â· â¸ deferred with reason Â· ðŸ‘¤ owner-only

## P0 â€” defects

| # | Finding | Status | Fix / evidence |
|---|---|---|---|
| 1 | Failed payments labeled â€œConfirmedâ€ (`PaymentsTemplate.tsx:124`) | âœ… | Action cell now renders by status: completed â†’ â€œConfirmedâ€, failed â†’ â€œFailedâ€ (destructive), pending_verification â†’ â€œPending verificationâ€. Screenshot `payments-light-v2.png`. |
| 2 | â€œGST Collected â‚¹0.00â€ beside paid invoices | ðŸ” | Live probe: all 10 paid test invoices are zero-rated seeds (`subtotal = total`, splits 0), so â‚¹0.00 is correct for that data. Defensive legacy guard added anyway (client + SQL): splits used when > 0, else `total âˆ’ subtotal`. |
| 3 | Dashboard â€œâˆ’100% / â‚¹0.00 less than last monthâ€ at zero revenue | âœ… | Zero-state guard: `thisMonthRev = 0 && lastMonthRev > 0` â†’ â€œNo revenue recorded this monthâ€, no badge. Paid test invoices are seed data; logic verified by reading `revenueComparison`. |
| 4 | Decorative grey dots on every KPI card implying status | âœ… | Removed fallback dot in `StatCard` (DashboardTemplate). |
| 5 | Invoice rows: 5â€“6 labeled buttons per row | âœ… | New shared `OverflowMenu` (`shared/ui/Menu.tsx`, portal + fixed positioning because `Table` clips absolute panels). Only the contextual primary stays inline (Issue / Verify / Mark paid); Copy UPI ID, Share, WhatsApp, Details, Print, Edit, Delete, Reject moved into the menu. Screenshots `invoices-light-v2.png`, `invoices-menu-open.png`; rail tests updated. |
| 6 | Payments filter tabs show no counts | âœ… | Four 1-row count queries (`pageSize: 1`, read `total`); tabs render `ALL 20 Â· PENDING 0 Â· COMPLETED 12 Â· FAILED 8` on seeded data. Screenshot `payments-light-v2.png`. |

## P1 â€” UI/UX

| Finding | Status | Notes |
|---|---|---|
| No dark mode (biggest â€œinvisible redesignâ€ gap) | âœ… | The design system already had a complete commented-out `.dark` token block â€” enabled it. Default = OS `prefers-color-scheme`; manual Light/Dark segmented toggle in Settings â†’ Profile & Account â†’ Appearance (`shared/lib/theme.ts`, persisted to `localStorage`, applied pre-paint by `public/theme-init.js` to avoid FOUC under strict CSP). Print view hardcodes paper-white, unaffected. `bg-foreground/text-background` card pairs invert cleanly in dark. Verified: toggle click flips `html.dark` + stores pref; dark captures `home-dark.png`, `dashboard-dark.png` inspected. |
| Dashboard hierarchy (7 equal-weight cards) | â¸ | Dots + delta fixed; full reorder (money-owed first, aging demoted) deferred â€” needs product call on card priority, not a bug fix. |
| Undo toasts for archive/delete | â¸ | Needs restore mutations for clients/projects + toast action support. Deferred, documented here. |
| Optimistic updates (mark-paid/verify) | â¸ | Mutations currently refetch; optimistic cache writes risk metrics/list drift with the new RPC metrics query. Deferred. |
| Landing page length/repetition | â¸ | Content/positioning decision, not code. Marketing copy unchanged throughout (per plan). |
| Mobile FAB overlaps cards | ðŸ” | Standard FAB behavior over scrolling content; bottom-nav clearance already handled. No change. |
| First-run signup dead-ends at â€œcheck your emailâ€ | ðŸ‘¤ | Root cause is the pending SMTP + `mailer_autoconfirm` owner decision (see below), not UI copy. |

## P1 â€” Performance

| Finding | Status | Notes |
|---|---|---|
| Invoices page downloaded up to 1000 rows to sum 3 header numbers + render all rows | âœ… | Server pagination (10/page) with controlled server search; header metrics moved to SQL. New RPC `get_invoice_metrics` (migration `20261205000003_invoice_metrics_rpc.sql`, applied live via `supabase db push`). GSTR-1 CSV export fetches the full set on demand. RPC vs old client math on live data: identical (`total_invoiced 600000`, `gst_collected 0`, `outstanding 300000`). |
| Migration push blocked by duplicate history rows | âœ… | 8 remote-only duplicate history versions marked `reverted` via `supabase migration repair` (history table only; no objects touched), then push applied cleanly. Live history now matches repo files exactly. |
| CommandPalette / pickers still fetch `pageSize: 1000` clients+projects | â¸ | Bounded by picker UX (needs all names for search select); invoices was the hot path. Revisit with server search if workspaces grow past ~1k rows. |
| Bundle: react 257KB / supabase 196KB / zod 82KB raw | ðŸ” | Landing already lazy-loads auth (~100KB gzip initial). Sentry added as lazy chunk (below). No further action without a profiler pass. |
| Already good (unchanged) | â€” | Self-hosted Inter with `font-display: swap`, service worker, immutable asset caching, 14 prerendered routes, route-level code splitting. Remaining latency floor is the Supabase free tier (owner upgrade). |

## P2 â€” Architecture

| Finding | Status | Notes |
|---|---|---|
| No error tracking | âœ… | Created Sentry project `ninety5/ujrat` (org `ninety5`). `@sentry/react` wired in `main.tsx` as a lazy, env-gated `VITE_SENTRY_DSN` init (`tracesSampleRate: 0.1`); zero bundle cost when unset. CSP `connect-src` allows `https://*.ingest.us.sentry.io` in `vercel.json` + `docker/security-headers.conf`. Verified end-to-end: forced error delivered (envelope HTTP 200) and appears as issue `UJRAT-1`. Two `qa-sentry-probe-*` test issues can be resolved/ignored in Sentry. DSN is a public client key; it currently lives only in the gitignored local `frontend/.env`, so **`VITE_SENTRY_DSN` must be set in the Vercel and Docker build environments for production** (owner step below). |
| Templates import services directly (`ProjectService`, `PaymentService` in `InvoicesTemplate`) | âœ… | Portal-token regeneration and UPI-link generation now exposed from `useInvoices`; template imports removed. |
| Projects progress-bar colors unexplained (amber at 60%) | âœ… | Threshold encoding existed (â‰¥75 blue / else amber / 100 green) but amber reads as warning for normal mid-states. Simplified: primary everywhere, green only at 100%. |
| Monolith templates (Landing 882, Dashboard 858, Invoices 744 lines; PublicPages holds 12 pages) | â¸ | Splitting is pure churn with regression risk and no user benefit at current team size. Revisit only when touching those files for features. |
| E2E coverage thin (2 specs vs 361 unit) | â¸ | Unit tests updated for all changes above (invoice rail now drives the overflow menu; 361/361 green). Auth/settings e2e deferred. |

## Verification (this pass)

- `npm run typecheck` clean Â· `npm test` **361/361** Â· `npm run build` green Â· `npm run validate:migrations` passed (38 files).
- Screenshots viewed: `current/home-dark.png`, `current/dashboard-dark.png`, `current/invoices-light-v2.png`, `current/invoices-menu-open.png`, `current/payments-light-v2.png`, `current/settings-light-v2.png` (+ toggle functional check: `html.dark` flips, `localStorage ujrat-theme=dark`).
- RPC parity probe (live): RPC = client aggregation exactly.
- Sentry probe: envelope 200, issue `UJRAT-1` created.
- Migrations: `20261205000003` applied live; history repaired (8 duplicate rows reverted).

## Owner-only remaining (unchanged, cannot be coded away)

1. Supabase plan upgrade off free tier (pause/backup risk, ~0.7â€“1s/call gateway floor).
2. SMTP + `mailer_autoconfirm` decision; leaked-password protection toggle.
3. GitHub repo â†’ private + fork check.
4. Stripe secrets (`STRIPE_SECRET_KEY`/`STRIPE_WEBHOOK_KEY`) â€” only if card payments are ever enabled.
5. Set `VITE_SENTRY_DSN` in Vercel + Docker build envs (`frontend/.env` is gitignored; local dev already has it). Project: `ninety5/ujrat` on Sentry.

---

# Audit 2 â€” 2026-12-06

Second full-page pass: light and dark captures of every authenticated page, prerendered public pages, 390 px mobile, plus an automated DOM scan for horizontal overflow, unnamed controls, and missing alt text (`%TEMP%\opencode\ui-audit\audit2\`).

## Fixed

| Area | Finding | Fix |
|---|---|---|
| Auth (dark) | Brand panel used `bg-foreground`/`text-background`, which invert in dark mode into a white slab beside the dark form | Panel pinned to `bg-neutral-950 text-white` with fixed `text-white/*` variants (`AuthLayout.tsx`) |
| Invoices (390 px) | Header action row overflowed the viewport | `flex-wrap` on the action row (`InvoicesTemplate.tsx`) |
| Tables | Search inputs in dashboard/invoices/payments had no accessible name | `Table.tsx` derives `aria-label` from placeholder; payments UTR search labelled explicitly |
| Row actions | `OverflowMenu` was mouse-only and dropped focus on close | Focuses first menuitem on open, ArrowUp/Down roving focus, Escape returns focus to trigger (`Menu.tsx`) |

## Copy corrections â€” claims the code did not support

Verified against `000_baseline.sql`, `20261108000002_contract_sign_tx.sql`, `20261020000005_portal_signature_hardening.sql`, `20261123000001_atomic_settlement_and_payment_guards.sql`.

| Claim | Reality | Now says |
|---|---|---|
| "append-only" contract audit trail | Table had UPDATE + DELETE RLS policies and no immutability trigger | Claim made true: migration `20261206000001` drops those policies, revokes UPDATE/DELETE grants, adds a `BEFORE UPDATE OR DELETE` trigger that raises for every role (CASCADE still allowed once the parent contract is gone). Verified live: update and delete both return `42501 permission denied` |
| "signer email hash" / "signer email" recorded | Only `signature_name`, `signature_image`, `signature_type`, `ip_address`, `signature_date` are stored | "signer name, UTC timestamp, and IP address" |
| "browser user agent" / "browser metadata" recorded | No user-agent column anywhere | Removed |
| "on-chain" | No blockchain in the product | Removed |
| "instant transfers/settlement" | UPI credit timing is set by the banks | "direct settlement â€¦ final credit timing is set by your bank" |
| Self-hosted edition available | Proprietary product, no LICENSE, hosted only | "No. Ujrat is a proprietary product offered as a hosted service only" (landing + `/faq` + `/docs`) |
| `/docs` "Deploy on Vercel & Supabase" quickstart | No public source or deployment rights | Retitled "Architecture & Local Development"; states source/config are team-only |
| Footer "premium" | Vague puffery | Removed |

## Verified, not bugs

- Token inversions (`bg-foreground`/`text-background`) are intentional and invert cleanly; only the auth brand panel needed a fixed surface.
- Projects table overflows its own `overflow-auto` scroll container at 390 px â€” intended column density, no page-level horizontal scroll.

## Verification

`typecheck` clean Â· `lint` clean (warnings pre-existing) Â· **361/361** tests Â· `build` 14 routes Â· `validate:migrations` (39 files) Â· `validate:security` passed Â· append-only probe against live DB blocked both mutations.

## Owner-only (unchanged)

Same five items as the previous section. `VITE_SENTRY_DSN` still needs to be set in hosting envs.

## Unslop pass - removing the "AI-designed" tells

Direction used for every judgement call (five lines):

- Product: GST-correct invoicing, contracts and a client portal for Indian freelancers.
- Character: precise, ledger-like, calm. This is a money tool, not a mood.
- World: paper ledgers, bank statements, rupee columns, GST forms, a rubber stamp.
- Moments that must read instantly: the invoice total, the signature, the Paid state.
- Signature: mono figures, hairline rules, one green/amber status accent, no decoration.

Slop level: **light**. No hue gradients, no glow, no blur blobs, no gradient text, no emoji feature cards, no purple. The tells were typographic and mechanical, so the fixes are too.

| Tell | Where | Fix |
|---|---|---|
| ALL-CAPS micro-labels with wide tracking on every section, eyebrow, table header and metric | landing, public pages, tables, cards, brief/contract/portal, command palette | Removed `uppercase` + `tracking-wider`/`tracking-widest`/`tracking-[0.18em]` from UI labels (69 sites). Sentence-case labels at the same size read as structure, not as a template. Kept tracking only where it is a product feature: the spaced "modern" signature style. |
| Unicode glyphs used as icons | Deliverables CTAs (`->`), portal step checks, landing workflow check, UPI amount label | Replaced with `lucide-react` `ArrowRight` / `Check`; UPI label is now "Amount due" instead of hard-coded "AMOUNT DUE". Text back-arrows in prose links kept (they are navigation, not decoration). |
| `transition-all` everywhere (animates layout properties) | 49 sites across layouts, cards, buttons, inputs, landing | `transition` (colors, opacity, shadow, transform) except width/height animations, which now use `transition-[width]`. |
| Italic used as the "empty state" style | 11 empty states in invoices, contracts, deliverables, proposals, portal | Plain muted text; the dashed container already says "empty". |
| Tiny type | landing feature tag and two count/step badges at 9px | 11px for the tag, 10px for the two in-circle badges (bounded by their 14/16px circles). |
| Keycap casing | command palette `esc` | `Esc`. |

Checked and deliberately left alone:

- Status pills (`rounded-full`), avatars and count badges: radius carries meaning, not decoration.
- `animate-pulse` on the "Unsaved changes" dot: it is a status signal, not ambient motion.
- `backdrop-blur` on sticky headers and the modal overlay: functional layering.
- `shadow-xl` on the landing invoice / UPI mock: it is a product screenshot, depth is the point.
- Logo hover scale: one affordance on the brand mark.
- `prefers-reduced-motion` already collapses every animation and transition in `index.css`, so motion work needed no new guard.

Verification: `typecheck` clean; `lint` clean (only the pre-existing `no-explicit-any` warnings); 361/361 tests; build 14 routes.

## Audit 3 - logic fixes (bug -> impact -> fix)

Severity order from the audit. Each item is the smallest change that removes
the wrong behaviour; nothing here is a redesign.

| # | Bug | Impact | Fix |
|---|---|---|---|
| H1 | `getGSTR1Summary` summed every invoice in the date range, including `draft` and `cancelled` | Filed GSTR-1 totals were inflated by invoices that were never issued or were voided | Added `.in('status', [...])` for the six live statuses before `.range()`, so pagination counts only issued supplies |
| H2 | `lut_expiry_date` was never read from workspace settings when creating or editing a draft invoice | An expired LUT was still treated as valid, so export invoices stayed zero-rated after the LUT lapsed | Pass `lut_expiry_date` into the tax engine from `WorkspaceService.getSettings` on both `createInvoice` and `editInvoiceDraft`; the engine already demotes an expired LUT to `zero_rated_non_lut` and charges IGST |
| M1 | A domestic client with no state fell through to intra-state (CGST + SGST) | Wrong tax split on any invoice whose client state was missing | Unknown state now resolves to inter-state (IGST) plus a warning, which is the safe default under GST place-of-supply rules |
| M2 | `sez_without_tax` was absent from the GSTR-1 export bucket | SEZ supplies made without payment of IGST were not counted as zero-rated exports | Folded `sez_without_tax` into the export bucket; `sez_with_tax` still falls through to the GSTIN (B2B) bucket |
| L1 | `verify_payment_transactional` required `p_profile_id` and never read it (the actor is `auth.uid()`) | Every caller had to invent an identity value; a spoofed value had no effect but the dead parameter invited misuse | `p_profile_id` is now optional and last (old bundles keep working, new code omits it); the frontend no longer sends it. Dropping it waits until no older bundle is live |
| L2 | `mark_invoice_paid_transactional` survived as an alias after the frontend moved to `verify_payment_transactional` in November | Two settlement entry points with different guards is a surface nobody should keep | Dropped in the same migration; verified 404 on the live project |
| L3 | The invoice serial year came from the wall clock | A backdated invoice issued in January took the current year instead of its own financial series | Year is parsed from `invoice_date` with the clock only as a fallback |
| M3 | Export/SEZ, cess, unit and per-line discount rules existed in the engine but no screen could set them | The tax engine's correctness was unreachable in production | Client dialog now has GSTIN, State, Country and SEZ; line editor has HSN/SAC, Unit, Cess % and Discount (INR); `country` and `is_sez` are persisted on `clients` |

### Migration

`backend/supabase/migrations/20261206000002_tax_wiring_and_rpc_cleanup.sql`:

- `clients.country TEXT`, `clients.is_sez BOOLEAN NOT NULL DEFAULT false`.
- `verify_payment_transactional` re-created with the same body and the dead
  `p_profile_id` demoted to an optional trailing argument. The old 6-arg call
  and the new 5-arg call both resolve, so a tab running the previous bundle is
  not broken mid-session.
- `mark_invoice_paid_transactional` dropped.

### Verification

`typecheck` clean; `lint` clean (pre-existing `no-explicit-any` warnings only);
**368/368** tests; `build` 14 routes; `validate:migrations` (40 files);
`validate:security` passed.

Live project `ipibagojxiwunazkfkdx` after push:

- `clients` accepts `select=country,is_sez` (columns exist).
- `rpc/verify_payment_transactional` resolves for both the old 6-arg body and
  the new 5-arg body (both reach the authorization guard, no 404).
- `rpc/mark_invoice_paid_transactional` returns 404 (alias gone).

## Audit 4 - portal truth, settlement guards, dashboard metrics (bug -> impact -> fix)

Severity order. Approved scope: all waves.

| # | Bug | Impact | Fix |
|---|---|---|---|
| H1 | Portal bundle proposal projection dropped pricing/timeline/terms | Client approved a proposal showing Rs 0 with no timeline or terms | Projected again in get_portal_bundle (migration 20261206000003); verified live: bundle returns pricing for the test workspace proposal |
| H2 | Revision-request feedback wrote to project_briefs, which no surface renders; proposals.client_feedback and revision_requested existed but were never written | Client negotiation notes silently lost; success toast lied, including on a zero-row update | submit_portal_brief_feedback now updates the sent proposal (status revision_requested) and raises when there is none |
| H3 | "New portal link" promised immediate revocation but the old link lived 30 days in the grace slot; merely viewing an invoice rotated the token (reveal = rotate because tokens are hashed) | Leaked links stayed valid after users believed them dead; shared links died after two views | Explicit New Link now clears the grace slot (revokePrevious threaded repository -> service -> hook); share/reveal copy and toasts now state the 30-day grace truthfully. Reveal-rotates is inherent to hashed tokens; only one previous link survives - documented shortcut at getProjectPortalToken |
| M1 | Dashboard active/pipeline counts computed from the LIMIT 10 recent sample; "Unpaid Invoices" counted projects, not invoices | Wrong headline counts above 10 projects (live test workspace: 19 active) | Counts computed in SQL over all rows; true unpaid_invoice_count; dead p_profile_id send removed (param optional one release for old bundles) |
| M2 | Dashboard and invoice metrics summed all currencies raw and displayed rupees | Multi-currency totals arithmetically meaningless | INR-only aggregates (payments joined to invoice currency); get_invoice_metrics filtered likewise (migration 20261206000005) |
| M3 | Revenue buckets were UTC current-calendar-year; UI wrapped 8 months into future zeros Jan-Mar; week view was monthly/30 repeated; future payments counted as earned | Wrong trend chart, comparison badge, earned figure, aging for 5.5h daily plus every Jan-Mar | Trailing-12 IST months with labels, trailing-7 IST days, IST aging, bounded earned-this-month (same migration) |
| M4 | create-signed-url invoices bucket authorized any path copied into a caller-owned pdf_url; rate limit applied only after token verification (validity oracle) | Cross-tenant invoice PDF disclosure if the victim path is known; unlimited token probing | Workspace prefix required for invoice paths too; IP rate limit before the token RPC (edge redeployed) |
| M5 | reconcile_gateway_payment settled draft (never-issued) invoices | Gateway money booked against an unissued GST document | Draft denied in the RPC after the idempotency check, and in stripe-webhook pre-check (migration 20261206000004 + edge redeploy) |
| M6 | Workspace fallback insert omitted NOT NULL slug; failure swallowed into an infinite spinner | Permanently stuck accounts (legacy/trigger-failure/soft-deleted workspace) | Slug generated on insert; WorkspaceView shows a retryable error after 6s |
| M7 | payment-webhook guessed amount units (integer = paise, decimal = rupees) | 100x mis-settlement (15.00 parses as integer 15 -> Rs 0.15); no currency check | Bare decimals without an explicit unit are rejected; payload/invoice currency must be INR (edge redeployed) |
| M8 | GSTR-1 CSV export fetched one 1000-row page and exported draft/cancelled too; CSV cells could start spreadsheet formulas | Silent truncation past 1000 invoices; void invoices in the filed export; formula execution on open | Page through all results, filter to issued statuses, prefix formula-leading cells with an apostrophe |
| M9 | Password recovery redirected to guest-only /login?mode=reset and raced supabase-js hash parsing; PASSWORD_RECOVERY unhandled | Intermittent unusable reset flow | redirectTo /reset directly; hook handles PASSWORD_RECOVERY; hash-peek removed |
| M10 | Printable UPI QR rendered for cancelled/paid invoices (gated only on upi_id) | Clients could pay real money against dead invoices, recorded nowhere | QR only for payable statuses |
| M11 | approve_portal_proposal set project approved unconditionally; proposal re-sendable after approval | Client approval died on a raw transition error; pricing mutable after signing | RPC project update guarded to status proposal with a readable exception; ProposalService blocks sent saves past proposal stage |
| M12 | Draft proposals and draft/void contracts readable in the portal | Unsent pricing/agreements visible to the client | Bundle read filters: proposal not draft, contract sent/signed |
| M13 | Deliverables unlocked for archived/completed projects (UI and service) | Post-archive uploads appeared in the client portal | Locked in UI and enforced in DeliverableService |

Lows fixed in the same pass: TDS claimed "automatically logged" while never wired (default_tds_section now reaches the engine; TDS tab shows real period totals and says certificates come from the deductor); workspace backup now includes invoice_items, contracts, signatures, deliverables, proposals, briefs, payment_attempts; projects header counts total not page and page clamps after last-row delete; portal checklist no longer regresses after archive/complete; portal re-signing no longer duplicates logs/emails with an unstored signer name (migration 20261206000006); project status logs after the write; proposal/contract saves verify project ownership (no cross-project re-parenting); contract tab reads the real signature fields and treats later project statuses as signed; soft-deleted client names no longer show in the projects list; ClientsRow/WorkspacesRow type drift corrected (pan, billing_address, currency, slug).

### Verification

typecheck clean; lint clean (pre-existing no-explicit-any warnings only); **386/386** tests (18 new Audit 4 asserts); build 14 routes; typecheck:edge clean; validate:migrations (44 files); validate:security passed.

Live project ipibagojxiwunazkfkdx after push + edge deploy:

- get_dashboard_data answers the new 1-arg call (month_labels=12, daily_revenue=7, active_projects=19, unpaid_invoice_count=6) and still answers the old 2-arg call.
- get_invoice_metrics returns INR-only totals.
- get_portal_bundle with a rotated test token returns proposal pricing/timeline/terms (previously absent).

## Owner-only (unchanged)

Supabase plan upgrade, SMTP + mailer_autoconfirm, leaked-password protection toggle, GitHub repo visibility/fork check, Stripe secrets if card payments are enabled, VITE_SENTRY_DSN in hosting envs.

## Inherited-repo audit pass - scale, dead paths, lean (19 findings)

Fixed one by one. Security extras beyond the 19 are marked [S].

| # | Finding | Fix |
|---|---|---|
| 1 | Signing queued email_logs rows forever; no sender, no UI surface (query gated on a nonexistent emails tab) | Email insert removed from submit_portal_signature (migration 20261206000007); EmailLogRepository, getEmailLogs, hook query, prop plumbing deleted |
| 2 | get_portal_bundle inserted a view row per call and counted all views per read | At most one view row per project per hour (same migration); verified live: viewCount flat across consecutive calls |
| 3 | getById (four embedded relations) used as a status guard in nine service actions | Slim getProjectGuard (id,name,status,client_id) at all guard sites; invoice create/edit fetch the client directly |
| 4 | Retention cron: unbounded deletes, no created_at index; payment_audit_logs and file_uploads never pruned | created_at indexes, batched 5,000-row deletes, both tables added to the job (same migration) |
| 5 | Portal download re-checked membership client-side (two list fetches) before the edge function re-checked everything | Pre-checks deleted (server is sole authority, its denial message is surfaced); now-unused PortalRepository.getProject/getDeliverables deleted |
| 6 | Docker builds could never set VITE_SENTRY_DSN (no build arg); compose also missed VITE_STRIPE_ENABLED | Args added in Dockerfile, docker-compose.yml, and docker.yml build steps |
| 7 | 17 awaited activity-log inserts on every mutation; payment verify pre-read three times what the RPC re-checks under lock | Logs are fire-and-forget (void); amount/pending preflight deleted, RPC is sole checker (test updated to the delegation) |
| 8 | Invoice/payment search queried the server per keystroke | Both searches debounced via the existing useDebouncedValue |
| 9 | Pickers fetched 1,000 rows on mount (silently dropping row 1001+); payments page mounted four count queries refetching on every confirm | Pickers gated on dialog-open (enabled option added to useClients/useProjects and QueryOptions); counts folded into get_payment_counts RPC (same migration), invalidated on confirm |
| 10 | Backup/GSTR-1 aggregation moved whole datasets sequentially through the browser | fetchAllPages and both export loops fetch remaining pages in parallel after page 1; workspace JSON no longer pretty-printed |
| 11 | Dead speculative types (~102 lines): PaymentTypes file, four GSTR entry interfaces, GST_RATES, ProposalSectionSchema, five shared aliases | Deleted, grep-verified across the tree including tests |
| 12 | Load-error card copied 5x, pagination footer 4x | LoadErrorCard (shared/ui/Feedback) and PaginationFooter (shared/ui/Table, self-hides at one page) replace all nine sites |
| 13 | Near-identical public footers in LandingPage and PublicPages | One PublicFooter with landing/public variants (link differences preserved by variant, taglines by prop) |
| 14 | WhatsApp portal/reminder helpers kept alive only by tests | Deleted with their tests; invoice share helper kept |
| 15 | formatFriendlyDate dead; ProposalTab re-implemented deadline formatting | formatDeadline moved verbatim into shared/utils/date; dead helper and its test removed |
| 16 | e2e preambles duplicated in three specs | e2e/helpers.ts (client, session seeding, portal-token minting); specs rewired, 95 tests still listed |
| 17 | Duplicate Toast types forced an `as any` at the renderer | Store type is canonical (gains duration); duplicate deleted, cast dropped |
| 18 | Error-dedupe map in LoggingService never evicted | Expired entries pruned opportunistically past 500 keys |
| 19 | oxlint declared in both root and frontend devDependencies | Frontend copy removed; lockfile synced (one-line diff) |

Security extras this pass:

- [S] Spreadsheet formula injection: escapeCsvCell now also neutralises cells with leading whitespace before = + - @ (some readers trim before evaluating). This is the only CSV builder in the app; no XLSX generation exists anywhere. Workspace backup is JSON (no formula surface).
- [S] Upload MIME allowlist: an empty/missing file.type no longer bypasses per-bucket allowlists in StorageService.validateFile.
- [S] CI hardening: top-level `permissions: contents: read` added to ci.yml and supabase-functions.yml (docker.yml already had it). The two failures behind the notification mail were old runs (0240587 on Dec 5 and an older Docker run); every run since is green, and npm audit reports 0 vulnerabilities. The single innerHTML sink (env.ts overlay) interpolates only fixed variable names - verified safe, left unchanged.
- Folder cleanup: removed generated artifacts (playwright-report, test-results, frontend/dist, frontend/dist-ssr, stray root supabase/.temp). backend/supabase/.temp kept (CLI link state).

### Verification

typecheck clean; lint clean (warnings only, pre-existing); **379 passed + 1 skipped** tests (18 new/deleted-case adjustments included); build 14 routes; typecheck:edge unchanged; validate:migrations (45 files); validate:security passed; npm audit 0 vulnerabilities.

Live project ipibagojxiwunazkfkdx after migration 20261206000007:

- rpc/get_payment_counts returns {total:20, pending:0, completed:12, failed:8} for the test workspace.
- Two consecutive get_portal_bundle calls leave viewCount unchanged (hourly throttle works); bundle still returns proposal pricing.
- submit_portal_signature with a bogus token reaches the new body (invalid-token error).

## Performance + SEO pass (Lighthouse-verified)

Baseline (live, mobile emulation): Performance 67, Accessibility 95, Best Practices 96, SEO 100. LCP 4.5s, Speed Index 9.8s. Desktop was already 100.

Diagnosis: the landing page downloaded the Supabase client (51KB transferred, 83% unused) and Zod validation (24KB) just to render the navbar CTA, because the auth provider initialized on every route. CSS was render-blocking but small (13KB gz, ~150ms simulated). Remaining unused JS after the fix is vendor-react (~55KB of react-dom never executed on the static landing) — inherent to the SPA, accepted.

Fixes:

- AuthProvider skips initialization entirely on public marketing routes until first navigation to an app/auth route (location-aware effect). Navbar/landing CTA uses useHasStoredSession, a localStorage hint hook that never loads the Supabase chain. Public pages no longer request vendor-supabase or vendor-validation.
- Light primary darkened (HSL lightness 53% -> 44%) and dark primary lightened with a dark foreground (58% -> 66% / foreground 10%), so small primary text and primary buttons clear WCAG AA in both themes. Lighthouse color-contrast went from failing to passing in both modes; accessibility 95 -> 100.
- Redundant alt on the navbar logo image removed (alt="" + aria-hidden; adjacent text carries the name).
- apple-touch-icon resized from 378x495/154KB to a center-cropped 180x180/26KB.
- theme-color updated to the new primary.

After (local production build, mobile emulation): Performance 94-96 (dark/light), Accessibility 100, Best Practices 100, SEO 100. LCP 2.7s, FCP ~2.0s, Speed Index ~2.0s, CLS 0, TBT ~20ms. Real-network TTFB measured 231ms (home) / 453ms (pricing) from this machine; desktop Lighthouse remains 100.

Promotion plan (assets, launch sequence, measurement step 0) lives in docs/PROMOTION_PLAN.md. Note: the app currently has no product analytics - step 0 of that plan.

## Security hardening pass (live-verified)

Checklist outcomes, each verified in code or against the live database:

- **RLS everywhere** — all 28 public tables have row-level security enabled with policies (live pg_class/pg_policies query). The only permissive `true` policy is service_role-only on waitlist, by design. This is also the IDOR backstop: every table policy is workspace-owner scoped, so even a client query missing its workspace filter cannot cross tenants.
- **API auth** — edge functions verify first (Stripe HMAC over raw body, generic webhook HMAC constant-time compare, portal token hash lookup, rate limit before processing in all three internet-facing functions). RPCs derive identity from auth.uid(), never from caller-supplied ids (dead p_profile_id removed in Audit 3).
- **Rate limiting** — consumeRateLimit on create-signed-url (IP-first), stripe-checkout, stripe-webhook, payment-webhook; 5-per-10-min throttle inside submit_portal_payment; Supabase Auth built-in limits on sign-in endpoints.
- **Parameterized queries / input sanitization** — all data access via PostgREST bound parameters; search terms pass sanitizeSearchTerm before .or() interpolation; writes validate through Zod schemas. Added: portal feedback capped at 5,000 chars server-side (migration 20261206000008).
- **CORS** — allowlist fail-closed in _shared/cors.ts (ALLOWED_ORIGINS / APP_URL, localhost only outside production); already in place, verified.
- **HTTPS** — Vercel terminates TLS + HSTS on both stacks (vercel.json and docker/security-headers.conf). Docker image itself serves HTTP behind the operator's load balancer; terminate TLS there.
- **Debug in production** — zero console.log in frontend/src; no sourcemaps in the production build (Vite default off).
- **CAPTCHA (public forms)** — Cloudflare Turnstile widget added to sign-in/sign-up, gated by VITE_CAPTCHA_SITE_KEY, wired through useAuth/AuthService as captchaToken, reset after every failed attempt. OWNER TODO to activate: create Turnstile keys, enable Bot/CAPTCHA protection in Supabase Dashboard (Authentication settings), set VITE_CAPTCHA_SITE_KEY, redeploy. Until then behavior is unchanged. CSP in vercel.json and docker/security-headers.conf now allow challenges.cloudflare.com script+frame. Adversarial review note: with the widget env set but Supabase-side protection off, the widget is cosmetic — the dashboard toggle is the actual enforcement; and if a visitor blocks the Turnstile script, sign-in fails closed (by design).
- **Admin-action logging** — deletes already logged (client/project/invoice/deliverable). Added: portal-link regeneration (with revoke flag) and workspace-settings updates (changed field names only, never values — UPI/bank/GSTIN stay out of the activity feed).
- **Storage buckets** — contracts/invoices/proposals/deliverables are private. avatars/branding are public by design (client-facing logos/avatars), but branding allowed image/svg+xml server-side while the UI never did: removed (stored-XSS via direct upload). Deliverables size limit aligned to the UI's 10 MB (was 50 MB). Bucket changes verified live after migration 20261206000008.
- **Admin pages** — none exist; every app route is auth-gated in the router and, more importantly, RLS-enforced at the database, so hiding is not load-bearing.
- **Packages** — npm audit: 0 vulnerabilities.
- **Webhooks/headers** — signature verification re-confirmed in both webhooks (raw-body, constant-time, fail-closed when secret unset); security headers mirror-verified between vercel.json and docker/security-headers.conf.
- **Adversarial review of this diff** (adversarial-reviewer skill, three personas): one real defect found and fixed pre-merge — Turnstile script tag could be appended repeatedly on remounts; now deduped. Remaining accepted risks are documented above (CAPTCHA activation sequencing; fail-closed behaviour for script-blocker users).

## Cloudflare Pages migration (from Vercel)

Hosting for ujrat.ninety5.in moved from Vercel to Cloudflare Pages.

- **Repo:** deleted `vercel.json`; added `frontend/public/_headers` (CSP/HSTS/cache/security headers + noindex for app/404 shells) and `frontend/public/_redirects` (waitlist 301, app-route rewrites to `/app.html` 200) — both copied into `dist/` by Vite and mirror the former Vercel + nginx rules exactly. Added root `wrangler.toml` (project `ujrat`, output `frontend/dist`). User-visible "Vercel" copy swapped to Cloudflare Pages (docs page meta, prerender description, missing-env overlay). Docker/nginx deployment untouched except comments now point at `_headers`/`_redirects`.
- **Cloudflare (via MCP, account 62924fe8808e548529304b34754d8366):** Pages project `ujrat` created (`ujrat.pages.dev`) with build config `npm ci && npm run build` → `frontend/dist` and production+preview env vars (VITE_SUPABASE_URL/ANON_KEY/APP_URL/SENTRY_DSN, STRIPE_ENABLED=false). Custom domain `ujrat.ninety5.in` added — status pending until DNS points at it.
- **Git integration:** `pages_source_connect` to GitHub Rayyan-x95/Ujrat returned Cloudflare 401 (the Cloudflare GitHub App is not installed on this account). Deploy path instead: `.github/workflows/cloudflare-pages.yml` (build + `wrangler pages deploy`), guarded so pushes stay green until the token secret exists. Project build_config env vars remain as a record/fallback.
- **Vercel:** project deletion deferred until DNS flips (deleting first would take the live site down). This session's Vercel MCP token lists zero projects, so deletion is a dashboard action by the owner after step 2 below.
- **Zoho/DNS:** ninety5.in DNS stays at Zoho (NS zn s-53; MX/SPF/DMARC verified present in public DNS, DKIM still absent — pre-existing). Zoho MCP domain-admin calls (fetch domains, verify MX/SPF/DKIM) return 401 "Operation not permitted" with this token, and the MCP has no DNS-record editor at all, so the one record change below is done in the Zoho DNS console. Root and www records are a different site and were not touched.
- **OWNER STEPS (in order):**
  1. Cloudflare → My Profile → API Tokens → create token with Pages Edit for this account; add repo secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID=62924fe8808e548529304b34754d8366`; run the "Deploy to Cloudflare Pages" workflow (or push to master).
  2. Zoho DNS console → ninety5.in → Records: change the `ujrat` CNAME target from `38e0764a7b9b821f.vercel-dns-017.com` to `ujrat.pages.dev`.
  3. Wait a few minutes, confirm `https://ujrat.ninety5.in` serves the site (Pages domain status becomes active).
  4. Delete the old Vercel project in the Vercel dashboard.

  Steps 2-4 are done: `ujrat.ninety5.in` is live on Cloudflare Pages. Step 1 is still open.

## Production audit follow-ups (`5f863b9`, `4eb6d4c`) - owner steps

Everything code-side is committed and green (typecheck, lint, 386 tests, build + 15 prerendered routes, migration/security/db-type validators). Two things need the owner:

**1. Unblock the deploy workflow** (a master push fails loudly until this exists):

- Repo secret `CLOUDFLARE_API_TOKEN` - Pages: Edit on this account.
- Repo secret `CLOUDFLARE_ACCOUNT_ID` = `62924fe8808e548529304b34754d8366`
  (or the same name as a repo variable).
- Repo variables: `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (required -
  a production push fails loudly without them, because the build would
  otherwise ship the config-error overlay), plus `VITE_SENTRY_DSN`,
  `VITE_STRIPE_ENABLED`, `VITE_CAPTCHA_SITE_KEY` (optional; unset means no
  error tracking, UPI-only, no Turnstile widget).
  `VITE_APP_URL` is gone from the codebase; do not add it back.

**2. Four migrations** (`backend/supabase/migrations/2026120812*`) —
**applied to production on 2026-12-09** and recorded in
`supabase_migrations.schema_migrations`. They were dry-run first inside
`BEGIN … ROLLBACK`. Post-apply checks: 74/74 invoices snapshotted,
`public.waitlist` dropped (0 rows), 3 `NOT VALID` length constraints created,
all 6 bucket MIME/10 MB limits set, `get_portal_bundle('missing')` returns an
empty bundle, and the auth email-sync trigger exists.

| Migration | What it changes |
|---|---|
| `20261208120000_analytics_retention` | Analytics insert policy (event-name shape + field lengths); retention job also prunes `analytics_events`, batched 20x5000 |
| `20261208120100_invoice_snapshots` | Invoice party/bank snapshots + fill trigger + backfill; `get_portal_bundle` narrows the client projection and returns `brief`, caps lists at 500 |
| `20261208120200_portal_limits_bucket_mime` | `NOT VALID` length caps on signatures/attempts; server-side bucket MIME + 10 MB limits |
| `20261208120300_profile_email_sync` | Auth email change syncs `profiles.email` + `workspace_settings.email`; drops empty `waitlist` |

Applied together with the frontend deploy - the snapshot columns are what
make reprints immutable, and the narrowed portal projection assumes the new UI.

## Turnstile CAPTCHA - enable in this order

The code has been ready for a while (`CaptchaWidget` renders only when
`VITE_CAPTCHA_SITE_KEY` is set, and `AuthPage` sends the token on sign-in,
sign-up, and password reset). Supabase rejects any auth request without a
token once CAPTCHA is switched on server-side, so the order matters:

1. Cloudflare Turnstile widget `Ujrat auth` (managed mode) exists on the
   account, site key `0x4AAAAAAGmVyAVJq1MTWIB2`, hostnames
   `ujrat.ninety5.in`, `ujrat.pages.dev`, `localhost`.
2. Add repo variable `VITE_CAPTCHA_SITE_KEY` = that site key, then deploy.
   The app now renders the widget and sends tokens; Supabase still ignores
   them, which is harmless.
3. Supabase Dashboard -> Authentication -> Attack Protection (Bot and CAPTCHA
   protection): enable Cloudflare Turnstile, paste the widget's **secret**
   from the Cloudflare dashboard. From this moment untokened auth calls fail.
4. Verify: sign in, sign up, and "Forgot password" each work once.

Gotcha: while CAPTCHA is enabled, anything that signs in with
`signInWithPassword` and no token fails - including `e2e/helpers.ts`. Run the
e2e suite before step 3, or keep CAPTCHA off until after launch.

`frontend/public/_headers` and `docker/security-headers.conf` already allow
`https://challenges.cloudflare.com` in `script-src` and `frame-src`, which is
what Turnstile needs.

## Email (Resend)

Auth mail and invoice mail both go through Resend, but they are wired
separately. Both are configured in production as of 2026-12-09.

**Done:**
- `ninety5.in` verified in Resend (sending enabled, region `ap-northeast-1`).
- Auth mail: SMTP pushed to the live project - host `smtp.resend.com`, port
  `465`, user `resend`, sender `Ujrat <no-reply@ninety5.in>`, password =
  `RESEND_API_KEY`. Same push fixed `site_url` (`http://localhost:3000` ->
  `https://ujrat.ninety5.in`) and added the production redirect URLs, so
  password-reset links no longer point at localhost.
- Invoice mail: `send-invoice-email` deployed (status `ACTIVE`), secrets
  `RESEND_API_KEY` + `RESEND_FROM="Ujrat <invoices@ninety5.in>"` set, and
  `APP_URL` confirmed as `https://ujrat.ninety5.in`.

**Remaining owner steps:**
1. Authentication -> Rate Limits: check "Emails sent". The built-in default is
   2/hour and the Management API does not expose the field to the CLI, so it
   cannot be verified or raised from here. Raise it before launch (30/hour is
   comfortably inside the Resend plan and enough for reset traffic).
2. First real invoice send: create one invoice for a client whose email is
   your own address, then "Email to client" on the deployed UI. Do not test
   against the seeded `@example.com` clients - those hard-bounce and hurt
   sender reputation.
3. Leave signup confirmation off until you enable it deliberately: every live
   user is already confirmed and default SMTP never sent a verification mail,
   so turning it on is a behavior change. Test one signup first.

**`supabase config push` safety (updated):** `backend/supabase/config.toml`
now mirrors the production values (`site_url`, redirect allowlist incl.
localhost + previews, Resend SMTP via `env()` refs), so the repo file is the
source of truth and a push is safe **only** when the referenced env vars
(`SUPABASE_SMTP_*`, S3/auth secrets as applicable) are present in the shell -
missing vars push empty values. The earlier blanket "do not push" warning is
superseded by this note. `enable_confirmations = false` remains a deliberate
owner decision (see item 3 above); `secure_password_change = true` in the
repo file takes effect only after a push.

## 2026-12-13 close-out — remaining audit items

| Item | Status | Evidence |
|---|---|---|
| Finding #12: payment proof was a pasted URL that 403s | Fixed | `portal-upload-proof` edge function mints a signed upload slot after token/invoice checks; client uploads directly to the private `invoices` bucket; `submit_portal_payment` (`20261213135755`) accepts only `<workspace>/<project>/payment-proof-<uuid>.(jpg\|jpeg\|png\|pdf)` or http(s); freelancer verify dialog resolves the path to a 1-hour signed URL. |
| `email_logs` dead table + retention batch | Fixed | Dropped in `20261213135755`; `ujrat-log-retention` rescheduled for `activity_logs`/`file_uploads`/`analytics_events` only. |
| Static-by-default columns | Fixed | Dropped `project_briefs.attachments`, `proposals.revision_policy`, `contracts.scope`, `deliverables.version/status/client_feedback`; shared DB types and validation schemas updated in the same change. |
| `proposal_sections` half-wire | Fixed (read plumbing removed) | `ProposalRepository`, `COLUMNS`, `ProposalWithSections`/`ProposalSection` types deleted; table kept because the soft-delete RPC still has a branch for it. |
| Gates | Green | `typecheck`, unit tests, lint, `validate:migrations`, `validate:security`, `check:db-types`, production build (prerender 15 routes), `deno check` over every edge function, Playwright chromium client-portal / invoice-payment-actions / ugly-inputs specs against the migrated live DB. |
