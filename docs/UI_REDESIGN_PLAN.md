# Ujrat — Full UI Redesign Plan

**Status:** PLAN ONLY — no UI code changes until approved.
**Goal:** Every screen, section, and button consistent; professional SaaS feel; simple, minimal, engaging.
**Constraints:** No copy/fact changes (proprietary, free, 0% UPI claims stay as-is) · no route/handler changes · SSR/prerender hydration must keep matching · 360 tests + typecheck + build green at every phase · initial JS ≤ ~100 KB gzip.

---

## 1. Current-state inventory (what exists today)

**Routes (33):**
| Group | Screens |
|---|---|
| Public (14) | `/`, `/features`, `/pricing`, `/gst`, `/upi`, `/contracts`, `/docs`, `/faq`, `/security`, `/privacy`, `/terms`, `/contact`, `/status`, `404` |
| Auth (4) | `/login`, `/signup`, `/forgot`, `/reset` (one `AuthPage`, mode prop) |
| App (8) | `/dashboard`, `/clients`, `/projects`, `/projects/:id`, `/invoices`, `/payments`, `/settings`, `/settings/:tab` |
| Portal (2) | `/portal/:token`, `…/invoice/:id/print` |

**Code surface:** 16 feature folders (`auth, briefs, clients, contracts, dashboard, deliverables, invoices, landing, payments, portal, projects, proposals, public, settings, workspace`) · 15 shared UI files (`Button, Input, Card, Badge, Table, Dialog, Containers, Feedback, Section, PageHeader, UniversalNavbar, UjratLogo, ErrorBoundary, SEOMeta, JSONLD`) · 6 layouts (`DashboardLayout, MobileLayout, SettingsLayout, AuthLayout, CommandPalette, CreateMenu`) · `WorkspaceView` shell + per-feature `*Template.tsx` / `*Tab.tsx` screens.
**Tokens:** Tailwind v4 via `frontend/src/app/styles/index.css` — Inter variable (display/body), ui-monospace, radius scale 4–24px, shadow scale, semantic HSL tokens (destructive/muted already AA-fixed), `.dark` block exists but is unused.

## 2. Tooling inventory — newly installed & available (checked 2026-12-05)

**New this week:**
| Tool | What it is | Role in this redesign |
|---|---|---|
| **Mobbin MCP** (8 tools) | Real-screen/flow/section screenshots from production apps | Reference board: `search_screens/flows/sections` (web) for fintech dashboard, invoicing, auth, pricing patterns; save best to a `Ujrat redesign refs` collection (images expire in 30 days — download, don't hotlink). Ration searches (context-heavy, 3–5 per phase). |
| **21st MCP + `21st-ui` skill** | Component/theme/template catalog | Unlimited `search` for patterns per screen; `get_component` **rationed — free tier, 1 fetch left today, resets daily, AI generation disabled**. Plan ≤1 fetch per phase, adapt structure/principles (no shadcn/clsx installs). |
| **Astryx CLI 0.7.19 + `astryx` skill** | Design-system CLI (`init/component/docs/template/swizzle`) | Phase-0 spike only: evaluate its components/tokens against our Tailwind v4 setup. Adopt wholesale only if it fits without a migration; otherwise keep house components restyled (default assumption). |
| **`hallmark` skill** | Website design craft | Use its rules for public/marketing pages (anti-template discipline). |
| **`unslop` skill** | De-slop audit (AI-looking UI) | Phase-7 audit pass over every screen screenshot. |
| `hairline-adopt/create` skills | Isometric SVG figures | Skip unless brand illustration is wanted (minimal direction = no). |

**Already available, assigned roles:** **Figma MCP** (51 tools — optional mirror: create file + token variables + key-screen frames; heavy, gated decision below) · **Chrome DevTools MCP** (screenshots, perf/a11y traces, console) · **Playwright MCP** (scripted route screenshots 1440/390 + interaction checks; committed harness in Phase 0) · **Context7** (verify any library API before adding a dependency — default: add none) · **Firecrawl** (competitor research: Refrens/Zoho/Zivo live pages) · **Vercel MCP** (preview URL per phase) · **Notion MCP** (optional; this doc is canonical) · **Photoshop MCP** (only if raster/OG assets are commissioned — likely skip).
**Skills:** `design-taste` (guardrails, read-first) · `ui-ux-pro-max` (design-system search + pre-delivery checklist) · `frontend-design`, `taste-*` packs (color/typography/motion/design-system/accessibility/landing/ux-copy) · `corporate-trust` genre (our direction's closest pack) · `a11y-audit`, `design-qa`, `web-design-guidelines` (QA gates) · `verification` (end-to-end flow checks) · `pw*` (visual/e2e).
**Plugins (checked):** `env-protection.js`, `unlimited-shield.js` — harness protections, no UI role.

## 3. Recommended direction

**Trust-first minimal SaaS (light):** white/surface neutrals, ink text, one blue accent (`#2563EB`, existing brand) reserved for primary actions/links/key numbers. Hairlines over shadows; existing radius/spacing scales formalized; Inter kept (brand + variable-font perf) with hierarchy from weight/size/tracking and mono for data/labels; motion ≤300 ms ease-out, reduced-motion respected. Rejected: dark-tech default (trust audience + current brand), display-serif swap (ui-ux-pro-max suggested Calistoga — perf/consistency cost, revisit only if you ask), wholesale Astryx/shadcn/component-library migration (spike decides).

## 4. Phased plan (approval gate after every phase — screenshots/preview shown, no next phase until you approve)

| Phase | Scope | Key tools | Size |
|---|---|---|---|
| **0. Audit** | Screenshot every route @1440/390 (Playwright harness script), console/contrast/overflow/perf baselines; Mobbin + 21st reference boards; Astryx timeboxed spike; competitor skim (Firecrawl) | Playwright, Chrome DevTools, Mobbin, 21st, Astryx | M |
| **1. Foundations** | Token audit/completion in `index.css`; restyle all 15 shared components with full state sets (default/hover/focus-visible/disabled/loading/error); type scale + spacing rules | design-taste, taste-*, ui-ux-pro-max, 21st (≤1 fetch) | L |
| **2. App shell** | `DashboardLayout/MobileLayout/SettingsLayout`, sidebar, topbar, `CommandPalette`, `CreateMenu`, `WorkspaceView` chrome, `PageHeader` | Mobbin dashboard refs, Figma (if approved) | M |
| **3. Core money screens** | Dashboard → Invoices (+TaxReports modal, print view) → Payments (+UPI card, confirm flows) → Projects/Details → Clients | 21st dashboard/pricing patterns, Mobbin flows (checkout/payment) | L |
| **4. Depth modules** | Proposals, Contracts (+SignaturePad), Briefs, Deliverables, Settings (all tabs) | Mobbin screens, a11y-audit | L |
| **5. Client-facing** | Auth (4 modes), Portal, InvoicePrintView | Mobbin auth flows, hallmark | M |
| **6. Public site** | Landing evolutions + Features/Pricing/GST/UPI/Contracts/Docs/FAQ/Security/Privacy/Terms/Contact/Status/404 — all on Phase-1 system | hallmark, taste-landing-page, 21st sections | M |
| **7. QA & polish** | `unslop` + `design-qa` + `web-design-guidelines` passes; Lighthouse key routes; keyboard/focus walk; reduced-motion; screenshot diff vs Phase 0 | a11y-audit, Chrome DevTools, verification | M |

**Per phase:** implement → typecheck/lint/**360 tests**/build → screenshots (1440/390) → commit → Vercel preview → **your approval** → next phase.

## 5. Verification budgets (every phase)

Tests 360/360 green · typecheck + lint clean · build + prerender (14 routes) ✔ · initial JS ≤ ~100 KB gzip · CLS < 0.1 · contrast ≥ 4.5:1 (tokens pre-fixed) · primary touch targets ≥ 44px · no horizontal overflow at 390px · public-route hydration match (no SSR warnings).

## 6. Risks & mitigations

Large `WorkspaceView`/template coupling → restyle shared components first (leverage, less churn). Test copy/class assertions → grep tests before each screen, preserve strings/hooks. 21st fetch quota (1 left today) → ration + reuse. Astryx unknown fit → timeboxed spike, house-system fallback. Figma effort → optional, gated, never blocks code phases.

## 7. Decisions needed from you before Phase 0 starts

1. **Direction:** approve "trust-first minimal SaaS, light, existing blue + Inter" — or steer (dark? editorial? playful)?
2. **Figma mirror:** create a Figma design-system file as the spec (slower, visual handoff) or code-first with screenshots as spec (faster)?
3. **Astryx:** evaluate-only spike (recommended) or intent to adopt its components wholesale?
4. **Dark mode:** in scope (tokens exist, currently unused) or light-only for this pass?
5. **Phase order:** app-first as above, or public-first?

*No UI files were changed while preparing this plan. The doc itself (`docs/UI_REDESIGN_PLAN.md`) is left uncommitted for your review.*
