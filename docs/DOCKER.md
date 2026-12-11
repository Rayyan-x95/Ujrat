# Docker & Delivery Pipelines

Production today runs on **Cloudflare Pages** (frontend, git-triggered deploys) +
**Supabase** (database, auth, storage, edge functions). Docker is an
additional, optional delivery path for the static frontend — it does not
replace Cloudflare Pages, and nothing in this setup changes the live deployment
unless you choose to roll the image out yourself.

## What exists

| Piece | Purpose |
|---|---|
| `backend/Dockerfile` | Multi-stage build: Node 22 builds `frontend/dist` (incl. SSR prerender), nginx:alpine serves it. Final image has no Node, source, or dev deps. |
| `backend/docker/nginx.conf` | Routing/caching/security headers mirroring `frontend/public/_headers` + `_redirects`: prerendered route dirs, app routes → `app.html`, real 404s, immutable `/assets/` + `/fonts/`, `/waitlist` → `/signup`. |
| `backend/docker/security-headers.conf` | CSP/HSTS/etc., shared by every location that sets its own `Cache-Control`. |
| `backend/docker-compose.yml` | App replicas behind an nginx round-robin load balancer (`lb`), published on `http://localhost:8080`. Scale with `--scale app=N`. |
| `.github/workflows/docker.yml` | Builds the image, smoke-tests the running container (home, `/pricing` prerender, `/login` shell, unknown → 404, header checks), and publishes to GHCR on master pushes when `CONTAINER_IMAGE` is configured. |
| `.github/workflows/supabase-functions.yml` | Deploys the 6 edge functions on pushes touching `backend/supabase/functions/**` (manual dispatch also available); applies pending migrations on migration pushes when `SUPABASE_DB_PASSWORD` is set. |
| `.github/workflows/ci.yml` | Existing verify pipeline (validators, typecheck, lint, tests, audit, build). Unchanged. |

## Build & run locally

```bash
# Public Vite config is baked in at build time (same values as Cloudflare Pages;
# the anon key is a public client key — never put service-role keys here).
docker build -f backend/Dockerfile \
  --build-arg VITE_SUPABASE_URL=https://<project>.supabase.co \
  --build-arg VITE_SUPABASE_ANON_KEY=<anon-key> \
  --build-arg VITE_CAPTCHA_SITE_KEY=<turnstile-site-key> \
  -t ujrat .

docker run -d --name ujrat -p 8080:80 ujrat
# or, from the repo root: docker compose -f backend/docker-compose.yml up -d --build
# (reads VITE_* + APP_PORT from env)

curl -I http://localhost:8080/pricing   # prerendered marketing route
curl -I http://localhost:8080/login     # SPA shell (app.html)
curl -I http://localhost:8080/no-such   # 404
```

## Scaling / load balancing (Docker path)

`docker compose -f backend/docker-compose.yml up -d --build --scale app=3` runs 3 app replicas behind
the `lb` nginx service, which resolves `app` via Docker DNS per request
(re-resolved every 10s) and round-robins across replicas — replicas can
be added or replaced without restarting the balancer.

Production on Cloudflare Pages needs none of this: Cloudflare's edge network already
load-balances and caches static assets globally, and Supabase handles
database/API pooling server-side.

## Pipelines

- **Docker CI** runs on pushes/PRs touching the app or Docker files. Every
  run builds the image and smoke-tests it. Publishing additionally requires
  both repo variables `VITE_SUPABASE_URL` and `CONTAINER_IMAGE`
  (e.g. `ghcr.io/<org>/ujrat`; Settings → Secrets and variables → Actions →
  Variables, alongside `VITE_SUPABASE_ANON_KEY` / `VITE_CAPTCHA_SITE_KEY`) —
  the workflow refuses to publish an unconfigured image and warns when the
  variables are missing.
- **Edge-function deploys** are automatic on pushes touching
  `backend/supabase/functions/**`, and can also be run manually: Actions →
  "Deploy Edge Functions" → Run workflow. Requires the
  `SUPABASE_ACCESS_TOKEN` secret; migration pushes additionally apply
  pending migrations when `SUPABASE_DB_PASSWORD` is set.
  Equivalent local commands (from `backend/`):

  ```bash
  npx supabase link --project-ref ipibagojxiwunazkfkdx
  npx supabase functions deploy analytics-event --no-verify-jwt --yes
  npx supabase functions deploy create-signed-url --no-verify-jwt --yes
  npx supabase functions deploy payment-webhook --no-verify-jwt --yes
  npx supabase functions deploy send-invoice-email --no-verify-jwt --yes
  npx supabase functions deploy stripe-checkout --no-verify-jwt --yes
  npx supabase functions deploy stripe-webhook --no-verify-jwt --yes
  ```
