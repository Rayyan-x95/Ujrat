# Ujrat Improvement Plan

**Date:** 2026-12-07 · **Status:** proposal — nothing here is committed/pushed until owner says okay.
**Inputs:** UI audit (Dec 2026), performance analysis + fixes 1–3 (shipped to working tree), product-marketing v1 (`.agents/product-marketing.md`), `docs/PROMOTION_PLAN.md` (launch calendar lives there; this plan sequences the work around it).

## Constraints (current, owner-confirmed)

- No-spend phase: free field platform, no monetization, no paid ads/tools until measurement exists.
- Light-only UI (dark mode deleted by owner choice — do not restore).
- Meadow visual signature kept unless owner decides otherwise.
- No code pushed/committed without owner okay.

## Phase 0 — Owner unblockers (gates everything public) · ₹0 · owner-only

| # | Step | Why it gates | Effort |
|---|------|--------------|--------|
| 0.1 | `npx wrangler login` in repo, approve in browser | Agent can then deploy `ujrat.ninety5.in` to Cloudflare Pages (project + custom domain already created, DNS pending) | 5 min |
| 0.2 | Zoho DNS console: `ujrat` CNAME → `ujrat.pages.dev` | Public URL live on Cloudflare; apex `ninety5.in` untouched | 5 min |
| 0.3 | Delete old Vercel project (dashboard of the owning account) | Ends split hosting; do **after** 0.2 verified | 5 min |
| 0.4 | Publish DKIM for ninety5.in (Zoho Admin → Domains) | Outreach mail deliverability; SPF/DMARC already ✓ | 10 min |
| 0.5 | Log in to Product Hunt in Chrome | Unblocks launch draft (copy already written in PROMOTION_PLAN) | 2 min |

## Phase 1 — Measurement before growth · ₹0 · agent (after 0.1–0.2)

| # | Step | Evidence/gap it closes | Effort |
|---|------|------------------------|--------|
| 1.1 | Install privacy-friendly analytics (Umami/Plausible) + 4 events: `landing_view → signup_started → signup_completed`, `first_invoice_created/sent`, `first_payment_received`, `portal_link_copied` | Promotion Plan Step 0, still open (verified: no analytics in codebase). Goals/Proof in product-marketing doc are UNKNOWN until this ships | S |
| 1.2 | Ship "Powered by Ujrat" line in client portal footer + invoice print view | Verified absent today; every shared invoice becomes distribution | S |
| 1.3 | Capture launch assets: 60–90s demo video, 6s GIF, 4 screenshots @1270×760, founder story | Promotion Plan asset list; blocks PH/X/LinkedIn launch | M (owner screen-recording) |

## Phase 2 — Message alignment (marketing audit P1/P2) · ₹0 · agent, copy skill on request

| # | Step | Finding addressed | Effort |
|---|------|-------------------|--------|
| 2.1 | Hero carries the fee message: align headline/subcopy with the word-for-word line *"Stop losing 3% on invoices. Get paid directly via zero-fee UPI."* (keep current design system; copy-only) | Three competing lead messages (hero generic vs plan vs README) | S |
| 2.2 | Qualify or drop "Save ₹10,000–30,000+ annually" — state the billing assumption (₹2–4L+/yr at gateway rates) inline | Unverified range claim on landing | S |
| 2.3 | One honest line on pricing: UPI-direct only today (card opt-in roadmap) + data-safety/export line answering the free-forever trust objection | Buried limitation; sustainability objection | S |
| 2.4 | README voice pass to match product voice (exact/ledger, no hype) | Voice drift ("Engineered for scale") | S |
| 2.5 | Play up vs-Zoho differentiation where it matters (no caps/branding, contracts+escrow) in pricing/landing copy | Real differentiators underplayed | S |

## Phase 3 — Performance leftovers · ₹0 · agent

| # | Step | Expected effect | Effort |
|---|------|-----------------|--------|
| 3.1 | React Query persistence (IndexedDB read-cache, invalidate on mutation) | Repeat navigation renders instantly; server stays source of truth. The cheap 80% of "local SQLite" without a sync engine | M |
| 3.2 | Font subsetting: fold ₹ (U+20B9) into Inter latin file, drop 83KB latin-ext download on ₹ pages | ~80KB saved per cold load on money-heavy pages | S–M |
| 3.3 | Root-cause Tailwind palette non-generation (gray/green utilities don't generate in dev; arbitrary hexes used instead) | Unlocks clean token utilities; prevents silent invisible-text regressions | S (investigate) |
| 3.4 | Re-measure waterfall after 1–3 (login→dashboard, landing cold) and record in POST_AUDIT_FIXES | Proves gains; free-tier latency variance noted separately | S |

Already done in working tree (pending owner okay to commit): duplicate `getUser()` removed (0 auth-user calls measured), meadow PNG→WebP 1661KB→273KB, dashboard/project staleTime 30s→5min.

## Phase 4 — Launch execution · ₹0 · per PROMOTION_PLAN calendar

Follow `docs/PROMOTION_PLAN.md` as the single launch calendar (30-day, zero ad spend). Dependencies: Phase 0 (public URL + PH login) and Phase 1 (measurement + assets) complete first. Reds/values already validated: LinkedIn/X teaser+reveal cadence done previously; r/freelance-type self-promo bans respected.

## Phase 5 — Proof loop · after first users · ₹0

| # | Step |
|---|------|
| 5.1 | Personally onboard first 10 users; capture verbatim phrases → bump product-marketing doc to v2 (Customer Language + Proof Points) |
| 5.2 | Ask first 20 happy users for one-line testimonials → landing social proof |
| 5.3 | Weekly scoreboard (15 min): signups, activation, first payments, portal shares, top search queries → next content page |

## Future — spend-gated (explicitly deferred, revisit with revenue)

- Supabase plan/region move (measured 250ms–2.6s/call variance — biggest latency lever, costs money).
- SQLite/offline-first rewrite — only if offline becomes a product requirement; not before.
- Monetization design (pricing skill) — only when free-platform phase ends by owner decision.
- Turnstile activation, leaked-password protection, SMTP hardening (pre-existing owner list in POST_AUDIT_FIXES).

## Decision needed from owner

1. Phase 0.1–0.5 timing (your 20 minutes unblocks the public launch).
2. Phase 2.1 hero direction: fee-led headline vs current adaptability headline (or hybrid: fee pill + adaptability headline).
3. Phase 3.1 IndexedDB persistence: now, or after launch metrics say repeat-nav speed matters?

## Completion log

- **Phase 0 — done 2026-12-07/08** (owner-assisted): wrangler login ✓; DNS flip by agent in Zoho Domains (`ujrat` CNAME → `ujrat.pages.dev`), Cloudflare domain active, HTTPS verified; DKIM already existed (selector `ninety5`, Verified + TXT live) — no change needed; Vercel `ujrat` project deleted (apex site project untouched, both domains verified 200 after). **0.5 Product Hunt login still pending owner sign-in.**
  - Also fixed en route: Cloudflare deep-link routing bug (`.html` rewrite targets canonicalize to extensionless URLs → router 404). Permanent fix: prerender emits `200.html` fallback + `404/index.html` directory (no root `404.html`, which suppresses the fallback on Pages); `_redirects` simplified; nginx mirrored; robots disallows auth routes.
- **Phase 1 — done 2026-12-08**: first-party analytics live (`analytics_events`, insert-only RLS; events: landing_view, signup_started/completed, invoice_created/sent, payment_received, portal_link_shared) — verified row landing in table. "Powered by Ujrat" in portal footer + printed invoices. Launch assets in `docs/launch-assets/` (4× 1270×760 screenshots, slideshow MP4 246KB + GIF 171KB — placeholders until a real screen recording is made).
- **Phase 2 — done 2026-12-08**: hero subcopy fee-led; savings claim tightened; pricing UPI-direct line; README voice aligned.
- **Phase 3 — done 2026-12-08 with one skip**: query persistence shipped (hand-rolled localStorage persister, 30-min max-age/gcTime, cleared on sign-out; verified reload renders from cache with ~0 data calls). **3.2 font subsetting — done via glyph merge (2026-12-08)**: fontTools subsetting of the split variable Inter produced a broken 26-glyph file (ext file lacks most latin glyphs, so it cannot be the subset source). Instead the ₹ glyph (simple contours) was copied with its gvar variations into the latin file (518→519 glyphs, fvar intact) and U+20B9 added to the latin @font-face range — ₹ now renders from Inter latin instead of system fallback. Caveat: the ext file still downloads on some pages for other ext-range characters, so byte savings are minimal; the win is glyph correctness. **3.3 root-caused**: palette utilities generate fine in production builds (verified in dist CSS); the dev-server scanner was stale — no code change needed. 3.4 re-measure: auth chain now 0× `/auth/v1/user`; remaining variance is Supabase-side latency (free tier).
- **Phase 4 — partially done before this plan**: LinkedIn/X teaser + reveal scheduling executed in earlier sessions. Remaining: Product Hunt launch (needs owner login + date), community posts per calendar.
- **Phase 4 update (2026-12-08)**: Product Hunt draft completed (name/tagline/description, Fintech+Productivity tags, 4 gallery images, maker set, first comment prefilled, pricing Free) and **scheduled for Friday, December 11, 2026, 12:01 AM PT** (moved from Wed Dec 9 at owner request; aligns with Dec 11 reveal posts). Demo uploaded to YouTube as unlisted (`watch?v=Nsi-xEhGE7M`); embedding via PH's video-link field is a manual paste step (field is optional; launch already scheduled without it).
- **Phase 5 — pending first users**: analytics is instrumented but only test rows exist so far; testimonials/customer-language v2 wait for real users (owner outreach per PROMOTION_PLAN days 4–10).
