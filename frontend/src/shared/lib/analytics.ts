import { supabase } from './supabaseClient';

// First-party analytics beacon (Promotion Plan Step 0): fire-and-forget
// inserts into analytics_events. No cookies, no third-party trackers.
// Failures are swallowed — analytics must never break a user flow.
const ANON_KEY = 'ujrat.anonId';
const LANDING_KEY = 'ujrat.landingViewed';

function anonId(): string {
  try {
    let id = localStorage.getItem(ANON_KEY);
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem(ANON_KEY, id);
    }
    return id;
  } catch {
    return 'unknown';
  }
}

export function track(event: string, userId?: string): void {
  try {
    // landing_view counts once per browser session, not per route hop.
    if (event === 'landing_view') {
      if (sessionStorage.getItem(LANDING_KEY)) return;
      sessionStorage.setItem(LANDING_KEY, '1');
    }
    const params = new URLSearchParams(window.location.search);
    const path = window.location.pathname.replace(/\/portal\/[^/]+/g, '/portal/:token');
    void supabase.functions.invoke('analytics-event', {
      body: {
        event,
        path,
        referrer: document.referrer || null,
        utm_source: params.get('utm_source'),
        utm_medium: params.get('utm_medium'),
        utm_campaign: params.get('utm_campaign'),
        anon_id: anonId(),
        user_id: userId ?? null,
      },
    }).then(() => {}, () => {});
  } catch {
    // swallow: analytics is best-effort only
  }
}
