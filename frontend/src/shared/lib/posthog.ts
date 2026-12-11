import type { PostHog } from 'posthog-js';

// Product analytics (PostHog), lazy-loaded like Sentry so builds without a
// key pay nothing and marketing routes don't preload the SDK. Every entry
// point is a no-op until initPosthog() succeeds with a configured key.
let client: PostHog | null = null;
let starting: Promise<void> | null = null;
let identifiedAs: string | null = null;

const PORTAL_TOKEN_RE = /(\/portal\/)[^/?#\s"']+/g;
const PORTAL_PARAM_RE = /([?&]portal=)[^&\s"']+/gi;

export function scrubPortalTokens(value: string): string {
  return value.replace(PORTAL_TOKEN_RE, '$1:token').replace(PORTAL_PARAM_RE, '$1:token');
}

function scrubProperties(properties: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(properties)) {
    out[key] = typeof value === 'string' ? scrubPortalTokens(value) : value;
  }
  return out;
}

export function initPosthog(key: string | undefined, host?: string): void {
  if (!key || client || starting) return;
  starting = import('posthog-js')
    .then((mod) => {
      const ph = mod.default;
      ph.init(key, {
        api_host: host || 'https://us.i.posthog.com',
        defaults: 'latest',
        capture_pageview: 'history_change',
        autocapture: true,
        // Financial documents on screen: no session replay.
        disable_session_recording: true,
        person_profiles: 'identified_only',
        // Portal tokens are bearer credentials: scrub them from every
        // captured property (autocapture/pageview URLs included).
        before_send: (event) => {
          if (!event) return event;
          event.properties = scrubProperties(event.properties);
          return event;
        },
      });
      client = ph;
    })
    .catch(() => { /* analytics must never break the app */ });
}

export function capturePosthog(event: string, properties?: Record<string, unknown>): void {
  if (!client) return;
  try {
    client.capture(event, properties ? scrubProperties(properties) : undefined);
  } catch { /* analytics must never break a flow */ }
}

export function identifyPosthog(userId: string, properties?: Record<string, unknown>): void {
  if (!client || identifiedAs === userId) return;
  identifiedAs = userId;
  try {
    client.identify(userId, properties);
  } catch { /* analytics must never break a flow */ }
}

export function resetPosthog(): void {
  if (!client) return;
  identifiedAs = null;
  try {
    client.reset();
  } catch { /* analytics must never break a flow */ }
}
