# UI Redesign — Phase 0 Audit Report

**Date:** 2026-12-05 · **Plan:** `docs/UI_REDESIGN_PLAN.md` · **Status:** audit complete, no UI changes made.
**Harness:** `scripts/visual-audit.mjs` (serves `frontend/dist`, screenshots every route @1440 + @390, records overflow/console errors). Screenshots + `summary.json` in `%TEMP%\opencode\ui-audit\` (48 shots).

## Automated results

| Check | Result |
|---|---|
| Routes captured | 48 (14 public + 4 auth ×2 viewports = 36, + 6 app ×2 = 12, authenticated with E2E test account — **AUTH=OK**) |
| Document horizontal overflow | **0 routes** (scrollWidth ≤ innerWidth everywhere; workflow step-strip is an intentional internal scroller) |
| Console/page errors | Clean everywhere except `/no-such-page-xyz` (both viewports): one benign `404` resource load |
| Lighthouse `/` (live) | Perf **95** · A11y **96** · SEO **100** · LCP 1.9s · TBT 230ms · CLS 0 |
| Lighthouse `/pricing` (live) | Perf **100** · A11y **95** · SEO **100** · LCP 0.9s · TBT 30ms · CLS 0 |
| Color-contrast audit | **Fails on both** — see below |

**Contrast failures to fix in Phase 1/6:**
1. Footer copyright `p.text-[11px]` with `text-muted-foreground/60` — opacity-reduced muted on card bg (Landing footer + `PublicLayout` footer, both routes).
2. Home “The Fragmented Way” `h3` — `text-destructive` on `bg-destructive/5` tint.
3. Onboarding step numbers `span.font-mono` — primary blue on surface at small size.

## Per-screen findings (from screenshots)

- **Dashboard** (`dashboard-desktop.png`): strong base (sidebar, greeting header, KPI cards, chart). Issues: KPI subtexts truncate mid-word (“Active client offers sent and awaitin…”, “Contacts and client profiles in your …”); **icon tiles use 7 different pastel colors** (restraint violation → unify to neutral/blue); raw copy bug visible — “Past due_date, still unpaid”; chart axis labels use non-Indian shorthand (₹3.5L).
- **Invoices** (`invoices-desktop.png`): clean table/scans well. Issues: **5–6 outline buttons per row** (Copy UPI ID / Share / WhatsApp / Details / Print / Mark paid) with inconsistent wrapping (“Copy UPI ID” wraps on the Sent row); invoice numbers wrap. Phase 3 target: one primary action + overflow menu, fixed-width action cell.
- **Login** (`login-desktop.png`): functional but plain — small card floating in empty white space, card fill barely distinct from background. Phase 5 target: split brand panel + form card with real elevation/hairline.
- **App headings** show uppercase via PageHeader eyebrow style (`CLIENTS`, `INVOICES`…) while Dashboard uses sentence case greeting — unify in Phase 2.
- **Public pages**: titles/H1s healthy (see summary.json inventory); consistent layout via `PublicLayout` (max-w-4xl) — main Phase 6 work is inner section rhythm + the footer contrast fix.
- **Landing** (v2, shipped `4df7b37`): asymmetric hero + invoice artifact verified desktop/mobile; remaining sections still use pre-redesign centered rhythm — Phase 6 aligns them to Phase-1 system.

## Reference research

**Mobbin (new MCP) — paywalled, verbatim:**
> Error: Mobbin MCP requires a paid plan. Upgrade at https://mobbin.com/pricing?utm_source=other&utm_medium=ai-assistant&utm_source_platform=mcp to continue.

Fallbacks used instead: 21st.dev searches (financial hero, minimal pricing — component fetched/adapted last redesign, dashboard shell/sidebar) + live competitor screenshots via the audit harness pattern. Mobbin can be revisited if the user upgrades.

**21st shortlist (from prior searches):** Financial Hero Section (uilayout.contact) · Minimal Pricing Plan (wrapcoders, fetched) · Dashboard Shell (isaiahbjork) · Analytics Bento (romanvasnev). Quota: free tier, 1 component fetch remaining today (resets daily), searches unlimited.

## Astryx spike verdict — do not adopt wholesale

`astryx` CLI 0.7.19 exposes 174 components (`@astryxdesign/core/*`) + 58 templates (incl. dashboard/login/table/payment-form). Its APIs diverge from ours (e.g. Button requires a `label` string prop, variants `primary|secondary|ghost|destructive`, sizes `sm|md|lg` — vs our children/icon/`xs|sm|md|lg` + outline/link). Adoption = installing `@astryxdesign/core` + theming migration + rewriting every call site. **Recommendation:** keep house components, borrow Astryx’s accessibility specs (contrast pairs per state, focus-indicator rules, loading `aria-busy` pattern) and template compositions as references in Phase 1. Revisit only if user explicitly wants library migration.

## Proposed Phase 1 (foundations) — needs approval

1. Token fixes: footer `/60` opacity removal (both footers), destructive-on-tint heading (darken text or drop tint), mono-number contrast (size/weight/color).
2. Shared components restyle with full state sets: Button, Input, Card, Badge, Table, Dialog, Feedback (toast/spinner/skeleton/empty), PageHeader, Section, Containers — one accent, hairlines over shadows, radius from existing scale.
3. Rules locked: icon tiles single neutral/blue treatment; uppercase eyebrow-only labels; 44px primary targets; focus-ring visibility.
**Gate:** component screenshots + diff review before Phase 2.

---

## Appendix (added same day — deep-screen pass + corrections)

**Correction:** the first harness run's *mobile app* screenshots were taken in a fresh browser context, so they captured the **login redirect**, not the app screens (desktop app shots were valid). The harness is fixed (same-page viewport resize, `scripts/visual-audit.mjs`), and the screens below were re-captured in a shared authenticated context.

**Deep coverage added (all `scrollWidth == viewport`, 0 console errors except project-brief/mobile ×1):**
- Project details — all 5 tabs (`?tab=brief|proposal|contract|deliverables|invoices`) desktop + default mobile, via a real project (API-resolved ID; project cards are clickable **divs, not anchors** — keyboard-accessibility finding for Phase 3).
- Settings — all 5 tabs desktop (`profile, banking, branding, security, data`) + banking mobile.
- Modals/menus — GST Tax Report modal, topbar Create menu.
- Portal + invoice print: token-gated (E2E mints ephemeral tokens); audited by code inventory (`ClientPortalTemplate` 552 lines, `SignaturePad` 344, `PortalInvoiceTable` 85, `InvoicePrintView` 391) — screenshots deferred to Phase 5 with a seeded token.

**Component/code inventory:** 44 UI files, **11,969 lines** (largest: LandingPage 882, DashboardTemplate 849, InvoicesTemplate 721, PublicPages 677, ClientPortalTemplate 552, ProjectDetailsTemplate 534). Shared `Button` variant usage across the app: primary ×52, outline ×36, ghost ×27, danger ×6, secondary ×3 (success/warning/destructive counts in source belong to Badge/other variant props).

**Extra findings:** mobile dashboard KPI amounts/subtexts truncate at 390px (“₹3,00,000.00” touches card edge); milestone-invoice “View” button stretches full-width unlike its row siblings; settings is absent from the mobile bottom tab bar (reachable via header menu).
