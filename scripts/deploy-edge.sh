#!/bin/bash
set -e
# Deploy Ujrat edge functions from the backend/ directory (where
# supabase/config.toml lives). The primary path is the GitHub workflow
# "Deploy Edge Functions" (.github/workflows/supabase-functions.yml), which
# also runs on pushes touching backend/supabase/functions/**; this script is
# the local fallback. One-time: chmod +x scripts/deploy-edge.sh
# Requires: SUPABASE_ACCESS_TOKEN in env (or a prior `supabase login`).

cd "$(dirname "$0")/.."
cd backend
npx -y supabase@3.0.0 link --project-ref ipibagojxiwunazkfkdx

npx -y supabase@3.0.0 secrets list | grep -q PAYMENT_WEBHOOK_SECRET \
  || { echo "PAYMENT_WEBHOOK_SECRET missing; set it first" >&2; exit 1; }

# payment-webhook: no Supabase JWT (verified in-function via x-webhook-signature)
npx -y supabase@3.0.0 functions deploy payment-webhook --no-verify-jwt

# create-signed-url: no Supabase JWT (portal token validated in the request body)
npx -y supabase@3.0.0 functions deploy create-signed-url --no-verify-jwt

# analytics-event: public landing beacon, rate-limited in-function
npx -y supabase@3.0.0 functions deploy analytics-event --no-verify-jwt

# send-invoice-email: authenticated in-function; returns 503 without email keys
npx -y supabase@3.0.0 functions deploy send-invoice-email --no-verify-jwt

# Stripe: optional until STRIPE_SECRET_KEY / STRIPE_WEBHOOK_SECRET are set;
# both functions return 503 without keys, so deploying them is inert.
npx -y supabase@3.0.0 functions deploy stripe-checkout --no-verify-jwt
npx -y supabase@3.0.0 functions deploy stripe-webhook --no-verify-jwt

# Stale live functions, deleted from repo — remove live copies (idempotent)
npx -y supabase@3.0.0 functions delete send-email || true
npx -y supabase@3.0.0 functions delete health || true

echo "Done. Verify with: npx -y supabase@3.0.0 functions list"
