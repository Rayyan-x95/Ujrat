/**
 * Shared CORS helper for Edge Functions.
 *
 * Replaces the previous `Access-Control-Allow-Origin: '*'` wildcard. The
 * allow-list is built from (in order):
 *   1. `ALLOWED_ORIGINS` env (comma-separated, e.g. "https://ujrat.ninety5.in")
 *   2. `APP_URL` env
 *   3. `http://localhost:5173` (local dev fallback — only when
 *      ENVIRONMENT is not production)
 *
 * The request's `Origin` is echoed back only when allow-listed; non-matching
 * origins get NO `Access-Control-Allow-Origin` header (fail-closed).
 * Webhook callers without an `Origin` header are unaffected.
 */

const BASE_HEADERS = 'authorization, x-client-info, apikey, content-type';

export function normalizeOrigin(value: string): string {
  const trimmed = value.trim();
  let end = trimmed.length;
  while (end > 0 && trimmed[end - 1] === '/') end -= 1;
  return trimmed.slice(0, end);
}

function originAllowlist(): string[] {
  const isProduction = (Deno.env.get('ENVIRONMENT') || '').toLowerCase() === 'production';
  const configured = (Deno.env.get('ALLOWED_ORIGINS') || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const appUrls = [
    Deno.env.get('APP_URL'),
    // Local dev (5173) + local preview/E2E server (4173). Only outside
    // production; the E2E server runs against the live project.
    isProduction ? null : 'http://localhost:5173',
    isProduction ? null : 'http://localhost:4173',
  ].filter((v): v is string => !!v);
  return [...new Set([...configured, ...appUrls].map(normalizeOrigin))];
}

/**
 * Exact match, plus single-label wildcard entries like
 * `https://*.ujrat.pages.dev` (preview/hash deploys). The `*` spans exactly
 * one host label and the entry must contain a scheme separator, so a bare
 * `*` can never allow everything.
 */
function isAllowlisted(origin: string): boolean {
  return originAllowlist().some((entry) => {
    const star = entry.indexOf('*');
    if (star === -1) return entry === origin;
    const prefix = entry.slice(0, star);
    const suffix = entry.slice(star + 1);
    if (!prefix.includes('://')) return false;
    if (!origin.startsWith(prefix) || !origin.endsWith(suffix)) return false;
    const middle = origin.slice(prefix.length, origin.length - suffix.length);
    return middle.length > 0 && !middle.includes('/');
  });
}

/** True only for an allow-listed Origin. Empty/absent Origin is not allowed. */
export function isOriginAllowed(originHeader: string): boolean {
  const origin = normalizeOrigin(originHeader);
  return origin !== '' && isAllowlisted(origin);
}

export function getCorsHeaders(req: Request, extraHeaders = ''): Record<string, string> {
  const origin = normalizeOrigin(req.headers.get('origin') || '');
  const allowOrigin = origin !== '' && isAllowlisted(origin) ? origin : '';

  const allowHeaders = extraHeaders ? `${BASE_HEADERS}, ${extraHeaders}` : BASE_HEADERS;

  const headers: Record<string, string> = {
    'Access-Control-Allow-Headers': allowHeaders,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin',
  };
  if (allowOrigin) {
    headers['Access-Control-Allow-Origin'] = allowOrigin;
  }
  return headers;
}
