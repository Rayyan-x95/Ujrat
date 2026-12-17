# AGENTS.md

Ujrat: React 19 + TypeScript + Vite SPA that talks to Supabase directly (RLS + `SECURITY DEFINER` RPCs + Deno edge functions). There is no app server — the Python/FastAPI backend was removed and never wired to the frontend. Hosting is Cloudflare Pages; the database and functions live in Supabase.

## Commands (all run from the repo root)

```bash
npm run dev              # Vite dev server, http://localhost:5173
npm run typecheck        # tsc -b --noEmit over root refs: packages/shared-types + frontend
npm run typecheck:edge   # deno check every edge function entry point
npm test                 # Vitest, single run (delegates to frontend workspace)
npm run lint             # oxlint frontend (errors block; ~270 warnings are the baseline)
npm run build            # tsc -b && vite build -> frontend/dist
npm run preview          # vite preview of the built SPA

npm run validate:migrations   # naming + required tables/RPCs
npm run validate:security     # RLS, payment guards, webhook HMAC invariants
npm run check:db-types        # shared DB types match current schema objects
npm run prerender             # node scripts/prerender.mjs [distDir] (default frontend/dist)
npm run seo:submit            # ping search engines with the sitemap

npm run test:e2e         # Playwright, prod build + static server on :4173
npm run test:e2e:ui
npm run test:e2e:headed
npm run test:load        # k6 backend/k6/load-test.js (k6 is NOT installed by npm)
npm run test:load:smoke
```

- A single unit test must run in the `frontend/` workspace (Vitest roots there):
  `npm test --workspace=@ujrat/frontend -- src/__tests__/finance-tax-engine.test.ts`,
  add `-t "case name"` to filter. Running `npx vitest run src/...` from the repo root fails.
- `tsc -b` is a project-reference build: shared-types first, then the app. Editing only a `.ts` file under `backend/supabase/functions` is covered by `typecheck:edge`, not `typecheck`.
- Anything with spaces in the path needs quoting in this shell (`"D:\CODE PROJECTS\Ujrat\..."`).

## CI / deploy pipelines (`.github/workflows/`)

Only what actually exists:

- `ci.yml` — one `verify` job, on push to `main`/`master` and every PR: `npm ci`, migration validation, TOML parse of `backend/supabase/config.toml`, security invariants, DB type drift (`check:db-types`, plus a live `supabase gen types` diff when `SUPABASE_ACCESS_TOKEN` is set), full-history secret scan (Stripe/Razorpay/Google/GitHub/Slack keys, private keys, service-role key), `typecheck`, `typecheck:edge`, `lint`, `npm test`, `npm audit --omit=dev --audit-level=high`, production build. **E2E is deliberately not here** — run `npm run test:e2e` against a seeded staging backend before release.
- `cloudflare-pages.yml` — verify → build → deploy. Production branch `master`, project `ujrat`, output `frontend/dist`, PR previews at `pr-<n>.ujrat.pages.dev`. Build-time config is repo *variables* (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_SENTRY_DSN`, `VITE_SENTRY_RELEASE`, `VITE_POSTHOG_*`, `VITE_STRIPE_ENABLED`, `VITE_CAPTCHA_SITE_KEY`, `VITE_GOOGLE_SITE_VERIFICATION`, `VITE_BING_SITE_VERIFICATION`); deploy needs `CLOUDFLARE_API_TOKEN` + `CLOUDFLARE_ACCOUNT_ID`. A production push without the token fails loudly. DNS for `ninety5.in` is at Zoho (`ujrat` CNAME → `ujrat.pages.dev`).
- `supabase-functions.yml` — deploys edge functions (and applies pending migrations) when `backend/supabase/functions/**` or `migrations/**` change; `workflow_dispatch` lets you pick one function. Needs `SUPABASE_ACCESS_TOKEN`, and `SUPABASE_DB_PASSWORD` for `db push`.
- `docker.yml` + `backend/Dockerfile`/`backend/docker-compose.yml` — genuinely buildable self-host image of the SPA (glibc slim, workspace manifests copied first for layer caching, `VITE_*` build args baked into the bundle).
- `seo-submit.yml` — runs `npm run seo:submit`.
- `.github/dependabot.yml` — weekly grouped npm/github-actions/docker updates, majors ignored.

## Repo layout

```
frontend/                 React 19 + TS + Vite SPA (npm workspace @ujrat/frontend)
  src/app/                router (App.tsx), config (env.ts, routes.ts), styles
  src/features/<domain>/  components/ hooks/ repositories/ services/ + barrel index.ts
  src/shared/             ui/, lib/ (supabaseClient, logger, posthog), utils/ (StateMachine), validation/
  src/__tests__/          ALL unit tests live here (not colocated)
  public/_headers         Cloudflare security headers (CSP) + cache rules
  public/_redirects       SPA fallback / legacy redirects
  e2e/                    Playwright specs + helpers.ts
packages/shared-types/    @ujrat/shared-types: database.types.ts + index.ts (hand-maintained)
backend/supabase/         migrations/, functions/, config.toml, seed.sql (NOT an npm workspace)
backend/scripts/          validate-migrations.mjs, validate-security.mjs, check-db-types.mjs
backend/k6/               k6 load + smoke scripts
scripts/                  prerender.mjs, submit-seo.mjs, e2e-server.mjs, static-server.mjs,
                          visual-audit.mjs, deploy-edge.sh
docs/                     ARCHITECTURE, DEVELOPMENT_GUIDE, OPERATIONS_RUNBOOK, DOCKER,
                          ROLLBACK_STRATEGY, adr/, qa/
```

`npm run typecheck` / `build` only cover `frontend` + `packages/*`; `backend/supabase` is deployed by the Supabase CLI and checked by the Deno typecheck.

## Frontend architecture rules

- Layering is one-way: components → hooks (TanStack Query wrappers) → services (business logic/state machines) → repositories (static classes owning **all** Supabase queries). Don't call `supabase.from(...)` from a component or hook.
- Every repository query is scoped by `workspace_id` and must respect soft deletes (`deleted_at IS NULL`, or the RPC already does it).
- Project / invoice / payment / contract / proposal status changes go through `frontend/src/shared/utils/StateMachine.ts`. It is a client-side mirror of the DB transition triggers — **the trigger is authoritative; change both together** or you get a 400 from Postgres.
- `QueryClient` defaults in `src/app/router/App.tsx`: `staleTime` 60s, `gcTime` 30min, `retry` 1 on queries, 0 on mutations. `shared/lib/supabaseClient.ts` adds a fetch retry (3x for GET/HEAD/OPTIONS, 1x otherwise, 1s cap) for transport errors only — it intentionally does not retry 5xx so React Query stays the single retry layer.
- Routes are lazy-loaded; public pages are preloaded and prerendered. `src/app/config/routes.ts` (`APP_ROUTE`, `WORKSPACE_DATA_ROUTE`) must stay in sync with `App.tsx` and the entry point — a divergence sends an app URL to the prerendered marketing shell.
- Aliases `@/app`, `@/shared`, `@/features`, `@/supabase`, `@ujrat/shared-types` are declared in **three** places: `frontend/tsconfig.app.json`, `frontend/vite.config.ts`, `frontend/vitest.config.ts`. Add an alias to all three.
- Tests are jsdom, setup at `src/__tests__/setup.ts`, which stubs `fetch` to reject — a unit test that hits the network is a bug in the test, not in CI config. `e2e/**` is excluded from Vitest.

## Tests & E2E truth

- Unit tests: `frontend/src/__tests__/*.test.{ts,tsx}`, `vitest run`, no watch by default.
- Playwright (`playwright.config.ts`): the `webServer` **builds the production bundle** (`npm run build`) and serves `frontend/dist` through `scripts/e2e-server.mjs` on **port 4173** — it does not use the Vite dev server. `workers: 1` + `fullyParallel: false` because lifecycle specs share external backend state. 5 projects: chromium, firefox, webkit, Mobile Chrome, Mobile Safari. `serviceWorkers: 'block'`, `retries: 2` only in CI, traces/screenshots/video on first retry.
- E2E needs real Supabase credentials in `.env` (root) and/or `frontend/.env`, plus a seeded test user — `e2e/helpers.ts` signs in a real session (`portal-test@example.com`), so E2E cannot run offline or in plain CI.
- Docs quote stale counts (suite/test totals). Never hardcode a count in code or docs; trust `package.json` and the actual configs.

## Database & Supabase backend

- Migrations: `backend/supabase/migrations/000_baseline.sql` plus timestamped `YYYYMMDDHHMMSS_name.sql` (strict 14-digit prefix, monotonic). `validate:migrations` enforces naming, required core tables, required portal RPCs, and fails if an `archive/` directory reappears. Add a new migration — never edit an applied one.
- The client portal is **zero-auth**: clients never log into Supabase. All portal reads/writes go through `get_portal_*` / portal `SECURITY DEFINER` RPCs gated by expiring tokens (there is no portal email verification or OTP code table any more — those were dropped). Never expose portal data through plain table reads or `anon` grants.
- `packages/shared-types/src/database.types.ts` is hand-maintained. `check:db-types` asserts current objects exist (`get_portal_bundle`, `get_invoice_metrics`, `reconcile_gateway_payment`, `create_invoice_transactional_service`, `analytics_events`, …) and dropped ones stay gone (`portal_verifications`, `mark_invoice_paid_transactional`, `waitlist`, …). Change the RPC/migration and the types in the same commit.
- `validate:security` asserts RLS on core tables, payment-state guards, and constant-time HMAC verification in webhook handlers. If you touch a webhook, a payment RPC, or a policy, run it.
- Edge functions live in `backend/supabase/functions/<name>/index.ts` with shared helpers in `_shared/` (`cors.ts`, `crypto.ts`, `http.ts`, `payment-amount.ts`, `rate-limit.ts`, `stripe.ts`). Reuse those helpers instead of re-implementing HMAC, body caps or CORS.
- **Every function has `verify_jwt = false`** in `config.toml`. Each one authenticates itself: `payment-webhook`/`stripe-webhook` verify an HMAC signature over the raw body and use `consumeRateLimit`; `send-invoice-email` and others validate their own inputs. Adding a function means adding its `[functions.<name>]` block or it silently keeps the default.
- `_shared/cors.ts` is fail-closed: the request `Origin` is echoed only if it matches `ALLOWED_ORIGINS`, then `APP_URL`, then `http://localhost:5173` (dev only). Webhook callers without `Origin` are unaffected.
- Auth policy in `config.toml`: `site_url` = `https://ujrat.ninety5.in`, redirects for `ujrat.pages.dev`, `pr-*.ujrat.pages.dev`, `localhost:5173`; `minimum_password_length = 12`, Turnstile captcha, signup enabled, email confirmations off, OTP length 8 / expiry 3600s, storage 50MiB per file, local ports API 54321 / DB 54322.

## Env, secrets, deploy

- Dev needs `.env` (copy `.env.example`): `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`; optional `VITE_CAPTCHA_SITE_KEY`, `VITE_STRIPE_ENABLED`, `VITE_SENTRY_DSN`, `VITE_SENTRY_RELEASE`, `VITE_POSTHOG_KEY`/`_HOST`, `VITE_GOOGLE_SITE_VERIFICATION`, `VITE_BING_SITE_VERIFICATION`.
- Never prefix a server secret with `VITE_` — everything `VITE_*` is inlined into the public bundle. Server secrets (`STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `PAYMENT_WEBHOOK_SECRET`, Supabase service role, Resend key) go through `npx supabase secrets set KEY=...`. `.gitignore` blocks `.env*` everywhere except the examples.
- `frontend/public/_headers` owns the Cloudflare CSP, cache and `noindex` rules. Any new external origin (API host, CDN, font, image, analytics, Turnstile, Sentry) must be added to the matching CSP directive **there**, or it breaks in production only.
- Pages routing: marketing routes are prerendered files served directly; app routes fall back to `200.html` (the `noindex` SPA shell emitted by `scripts/prerender.mjs`). Do not add rewrite rules to `/app.html` in `public/_redirects` — Pages canonicalizes `.html` targets and the router loses the path. `/waitlist` 301s to `/signup`.
- `scripts/prerender.mjs` writes server HTML + per-route title/description/canonical/OG into `#root`, and exits 0 with a warning when there is no `dist/index.html`. Vite's prerender plugin can be skipped with `UJRAT_SKIP_PRERENDER` (used for fast/partial builds).

## Conventions & gotchas

- Conventional Commits (`feat:`, `fix:`, `chore:`, `docs:`).
- `frontend/tsconfig.app.json` is stricter than typical: `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `erasableSyntaxOnly` (node/shared configs use `strict` + `erasableSyntaxOnly`). Indexing arrays yields `T | undefined`, and `{ a?: string }` cannot be assigned `undefined` explicitly — expect friction, don't weaken the flags.
- Lint baseline is dirty: `npm run lint` reports 0 errors and ~270 warnings (mostly `no-explicit-any`). Don't mass-fix; don't add new violations.
- `frontend/package.json` has its own `typecheck` script (`tsc -b --noEmit`), `build` (`tsc -b && vite build`); root scripts just delegate.
- Docs drift: some files quote numbers (test counts, migration counts) that are stale, and `docs/TESTING_AND_SECURITY.md` does not exist despite older references. Trust `package.json`, `playwright.config.ts`, `vitest.config.ts` and the migrations directory over prose.
- Deeper references that do exist: `docs/ARCHITECTURE.md`, `docs/DEVELOPMENT_GUIDE.md`, `docs/OPERATIONS_RUNBOOK.md` (secret rotation, email pipeline, rate limits), `docs/DOCKER.md`, `docs/ROLLBACK_STRATEGY.md`, ADRs under `docs/adr/`.
