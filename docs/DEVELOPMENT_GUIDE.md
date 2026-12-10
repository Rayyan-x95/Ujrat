# 🛠️ Developer Onboarding & Operations Guide

Welcome to the **Ujrat** internal codebase. This guide explains how authorized team members set up, develop, test, and deploy the proprietary application.

---

## 1. Prerequisites

* **Node.js**: `v20.x` or higher (LTS recommended)
* **npm**: `v10.x` or higher
* **Python**: `3.12` or higher (for backend operations service)
* **Git**

---

## 2. Quick Setup

```bash
# 1. Obtain the private repository from your authorized internal remote
git clone <private-repository-url>
cd Ujrat

# 2. Install Node monorepo dependencies
npm install

# 3. Configure environment variables
cp .env.example .env

# 4. Start local development server
npm run dev          # Frontend Vite SPA at http://localhost:5173
```

The web application will be available at `http://localhost:5173`.

---

## 3. Environment Variables (`.env`)

### Client-Side Variables (Vite Bundled)

| Variable | Description | Required | Example |
| :--- | :--- | :--- | :--- |
| `VITE_SUPABASE_URL` | Supabase project API URL | Yes | `https://xxxx.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | Public anonymous client API key | Yes | `eyJhbGciOi...` |
| `VITE_CAPTCHA_SITE_KEY` | Cloudflare Turnstile site key; CAPTCHA is skipped when unset | No | `0x4AAA...` |

### Server-Side Secrets (Never bundle with `VITE_`)

| Secret | Description | Required | Scope |
| :--- | :--- | :--- | :--- |
| `SUPABASE_SERVICE_ROLE_KEY` | Administrative service role key | For migrations/admin scripts | Edge Functions / CI |
| `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET` | Opt-in card checkout (inert until set) | For card payments | Edge Functions |

---

## 4. Common Scripts

* **`npm run dev`**: Starts Vite development server for the frontend (`@ujrat/frontend`).
* **`npm run build`**: Builds production bundle into `dist/` folder via `tsc -b && vite build`.
* **`npm run typecheck`**: Compiles TypeScript project references across all workspaces (`tsc -b --noEmit`).
* **`npm run typecheck:edge`**: Type-checks the Supabase edge functions with Deno (`npx deno check`); remote imports are fetched on first run.
* **`npm run lint`**: Lints the codebase with oxlint.
* **`npm test`**: Executes the 25 Vitest frontend test suites (234 tests) once.
* **`npm run test:all`**: Runs the complete test suite (frontend Vitest + backend Python).
* **`npm run validate:migrations`**: Validates SQL migration sequence, table naming, and RPC contracts.
* **`npm run validate:security`**: Verifies RLS invariants, HMAC payment webhook guards, and storage policies.
* **`npm run test:e2e`**: Executes end-to-end browser tests with Playwright.

---

## 5. Deployment Guide (Cloudflare Pages)

Ujrat deploys as a static SPA on **Cloudflare Pages** (project `ujrat`), with Supabase as the backend:

1. Connect the repository in the Cloudflare Pages dashboard (or let the `Deploy to Cloudflare Pages` workflow do it).
2. Build settings:
   * **Framework Preset**: `Vite`
   * **Build Command**: `npm run build`
   * **Output Directory**: `frontend/dist`
3. Add Environment Variables (production + preview):
   * `VITE_SUPABASE_URL`
   * `VITE_SUPABASE_ANON_KEY`
   * `VITE_CAPTCHA_SITE_KEY` (optional)
   * `VITE_STRIPE_ENABLED`, `VITE_SENTRY_DSN` (optional)
4. `frontend/public/_redirects` handles SPA route rewrites (app routes → `/app.html`) and `frontend/public/_headers` owns CSP/security headers and caching; both are copied into `dist/` by Vite.
