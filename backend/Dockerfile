# syntax=docker/dockerfile:1

# ---- Build stage ------------------------------------------------------------
# glibc (slim) rather than alpine: Vite/Rolldown ship glibc-first native
# bindings, and this stage is discarded — final image size is unaffected.
FROM node:25-slim AS build
WORKDIR /app

# Workspace manifests first so the install layer caches across source changes.
# (Root npm workspaces: frontend + packages/*, incl. @ujrat/shared-types.)
COPY package.json package-lock.json ./
COPY frontend/package.json frontend/package.json
COPY packages/shared-types/package.json packages/shared-types/package.json
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund

COPY frontend ./frontend
COPY packages ./packages
COPY scripts ./scripts
# Only backend files the frontend build touches: tsconfig/vite alias
# @/supabase -> ../backend/supabase, and tests import _shared helpers
# (stripe.ts, rate-limit.ts) — `tsc -b` includes src/__tests__.
COPY backend/supabase/functions/_shared ./backend/supabase/functions/_shared

# Public Vite config baked into the bundle (anon key is public; never put
# service-role keys or other secrets here).
ARG VITE_SUPABASE_URL=""
ARG VITE_SUPABASE_ANON_KEY=""
ARG VITE_STRIPE_ENABLED=""
ARG VITE_SENTRY_DSN=""
ARG VITE_SENTRY_RELEASE=""
ARG VITE_POSTHOG_KEY=""
ARG VITE_POSTHOG_HOST=""
ARG VITE_GOOGLE_SITE_VERIFICATION=""
ARG VITE_BING_SITE_VERIFICATION=""
ARG VITE_CAPTCHA_SITE_KEY=""
ENV VITE_SUPABASE_URL=$VITE_SUPABASE_URL \
    VITE_SUPABASE_ANON_KEY=$VITE_SUPABASE_ANON_KEY \
    VITE_STRIPE_ENABLED=$VITE_STRIPE_ENABLED \
    VITE_SENTRY_DSN=$VITE_SENTRY_DSN \
    VITE_SENTRY_RELEASE=$VITE_SENTRY_RELEASE \
    VITE_POSTHOG_KEY=$VITE_POSTHOG_KEY \
    VITE_POSTHOG_HOST=$VITE_POSTHOG_HOST \
    VITE_GOOGLE_SITE_VERIFICATION=$VITE_GOOGLE_SITE_VERIFICATION \
    VITE_BING_SITE_VERIFICATION=$VITE_BING_SITE_VERIFICATION \
    VITE_CAPTCHA_SITE_KEY=$VITE_CAPTCHA_SITE_KEY

RUN npm run build

# ---- Runtime stage ----------------------------------------------------------
# Static prerendered dist only; no Node, no source, no dev dependencies.
# Standard nginx image pattern: master process root, workers run as the
# unprivileged `nginx` user (main nginx.conf `user` directive).
FROM nginx:1.27-alpine AS runtime
COPY backend/docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY backend/docker/security-headers.conf /etc/nginx/snippets/security-headers.conf
COPY --from=build /app/frontend/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1/ || exit 1
