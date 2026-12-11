import { env } from '@/app/config/env';
import { capturePosthog, identifyPosthog } from '@/shared/lib/posthog';

// Analytics beacons: first-party inserts into analytics_events via native
// fetch (never pulls @supabase/supabase-js into public landing/marketing
// chunks), dual-written to PostHog when VITE_POSTHOG_KEY is configured.
// Failures are swallowed — analytics must never break a user flow.
const ANON_KEY = 'ujrat.anonId';
const ANON_TS_KEY = 'ujrat.anonIdAt';
// Rotate the anonymous id quarterly so the stored id is not a permanent
// cross-session identifier for a browser that never signs in.
const ANON_MAX_AGE_MS = 90 * 24 * 60 * 60_000;
const LANDING_KEY = 'ujrat.landingViewed';

/** Session access token from the stored Supabase session, when signed in. */
function sessionAccessToken(): string | null {
  try {
    const ref = new URL(env.VITE_SUPABASE_URL).hostname.split('.')[0];
    const raw = localStorage.getItem(`sb-${ref}-auth-token`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.currentSession?.access_token ?? parsed?.access_token ?? null;
  } catch {
    return null;
  }
}

function anonId(): string {
  try {
    const now = Date.now();
    const id = localStorage.getItem(ANON_KEY);
    const issuedAt = Number(localStorage.getItem(ANON_TS_KEY) ?? 0);
    if (id && issuedAt > 0 && now - issuedAt < ANON_MAX_AGE_MS) return id;
    const fresh = crypto.randomUUID();
    localStorage.setItem(ANON_KEY, fresh);
    localStorage.setItem(ANON_TS_KEY, String(now));
    return fresh;
  } catch {
    return 'unknown';
  }
}

export function track(event: string, userId?: string): void {
  try {
    if (typeof fetch === 'undefined') return;

    // landing_view counts once per browser session, not per route hop.
    if (event === 'landing_view') {
      if (sessionStorage.getItem(LANDING_KEY)) return;
      sessionStorage.setItem(LANDING_KEY, '1');
    }

    const params = new URLSearchParams(window.location.search);
    const path = window.location.pathname.replace(/\/portal\/[^/]+/g, '/portal/:token');

    if (userId) identifyPosthog(userId);
    capturePosthog(event, {
      path,
      utm_source: params.get('utm_source') ?? undefined,
      utm_medium: params.get('utm_medium') ?? undefined,
      utm_campaign: params.get('utm_campaign') ?? undefined,
    });
    const endpoint = `${env.VITE_SUPABASE_URL.replace(/\/+$/, '')}/functions/v1/analytics-event`;
    // Authenticated events must carry the real session token or the edge
    // function cannot attribute them (it discards anon-key bearers).
    const bearer = sessionAccessToken() || env.VITE_SUPABASE_ANON_KEY;

    void fetch(endpoint, {
      method: 'POST',
      keepalive: true,
      headers: {
        'Content-Type': 'application/json',
        apikey: env.VITE_SUPABASE_ANON_KEY,
        Authorization: `Bearer ${bearer}`,
      },
      body: JSON.stringify({
        event,
        path,
        referrer: document.referrer || null,
        utm_source: params.get('utm_source'),
        utm_medium: params.get('utm_medium'),
        utm_campaign: params.get('utm_campaign'),
        anon_id: anonId(),
        user_id: userId ?? null,
      }),
    }).then(() => {}, () => {});
  } catch {
    // swallow: analytics is best-effort only
  }
}
