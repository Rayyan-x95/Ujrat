import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import '@/app/styles/index.css'
import App, { type PreloadedPublicPages } from '@/app/router/App.tsx'
import { APP_ROUTE } from '@/app/config/routes'
import { initPosthog } from '@/shared/lib/posthog'
import { reloadOnceForChunkError } from '@/shared/utils/chunkReload'

// Error tracking: lazy chunk, only when a DSN is configured — builds without
// one pay nothing and never break on SDK load failure.
const sentryDsn = import.meta.env.VITE_SENTRY_DSN as string | undefined;
// Hostname, not import.meta.env.MODE: `vite preview` of a production build also
// reports MODE=production, which buried dev chunk errors in the production feed.
// Every *.ujrat.pages.dev host (hash deploys, pr-* previews, manual previews)
// is a preview build; the production custom domain is ujrat.ninety5.in.
function sentryEnvironment(): string {
  const host = window.location.hostname;
  if (host.endsWith('.ninety5.in')) return 'production';
  if (host === 'localhost' || host === '127.0.0.1') return 'development';
  return 'preview';
}
if (sentryDsn) {
  void import('@sentry/react')
    .then((Sentry) => Sentry.init({
      dsn: sentryDsn,
      environment: sentryEnvironment(),
      // Errors are never sampled; this only governs performance traces.
      // v11 needs the integration explicitly, or no traces are sent.
      tracesSampleRate: 0.1,
      integrations: [Sentry.browserTracingIntegration()],
      release: (import.meta.env.VITE_SENTRY_RELEASE as string | undefined) || undefined,
      beforeSend(event) {
        // Portal tokens are bearer credentials: scrub them from every string
        // field that could carry a URL (request, query string, exceptions,
        // breadcrumbs of any shape, contexts) before anything leaves the app.
        const scrub = (value: string) => value
          .replace(/(\/portal\/)[^/?#\s"']+/g, '$1:token')
          .replace(/([?&]portal=)[^&\s"']+/gi, '$1:token');
        const scrubDeep = (value: unknown, depth = 0): unknown => {
          if (typeof value === 'string') return scrub(value);
          if (depth > 5) return value;
          if (Array.isArray(value)) return value.map((v) => scrubDeep(v, depth + 1));
          if (value && typeof value === 'object') {
            return Object.fromEntries(
              Object.entries(value as Record<string, unknown>).map(([k, v]) => [k, scrubDeep(v, depth + 1)]),
            );
          }
          return value;
        };
        if (event.request?.url) event.request.url = scrub(event.request.url);
        if (typeof event.request?.query_string === 'string') {
          event.request.query_string = scrub(event.request.query_string);
        } else if (event.request?.query_string && typeof event.request.query_string === 'object') {
          event.request.query_string = scrubDeep(event.request.query_string) as typeof event.request.query_string;
        }
        for (const ex of event.exception?.values ?? []) {
          if (ex.value) ex.value = scrub(ex.value);
          for (const frame of ex.stacktrace?.frames ?? []) {
            if (frame.filename) frame.filename = scrub(frame.filename);
          }
        }
        for (const breadcrumb of event.breadcrumbs ?? []) {
          if (typeof breadcrumb.message === 'string') breadcrumb.message = scrub(breadcrumb.message);
          if (breadcrumb.data) breadcrumb.data = scrubDeep(breadcrumb.data) as typeof breadcrumb.data;
        }
        if (event.contexts) {
          event.contexts = scrubDeep(event.contexts) as typeof event.contexts;
        }
        return event;
      },
    }))
    .catch(() => { /* tracking must never break the app */ });
}

// Product analytics: same lazy pattern — inert until VITE_POSTHOG_KEY is set.
initPosthog(
  import.meta.env.VITE_POSTHOG_KEY as string | undefined,
  import.meta.env.VITE_POSTHOG_HOST as string | undefined,
);

// Auth/portal routes never render marketing pages, so their chunks stay out of
// the app entry. Public routes preload the matching page module before hydrate
// so the prerendered HTML is reused instead of replaced by a Suspense fallback.
async function preloadPublicPages(): Promise<PreloadedPublicPages | undefined> {
  const pathname = window.location.pathname;
  let pathEnd = pathname.length;
  while (pathEnd > 0 && pathname[pathEnd - 1] === '/') pathEnd -= 1;
  const path = pathname.slice(0, pathEnd) || '/';
  if (APP_ROUTE.test(path)) return undefined;
  if (path === '/') {
    const { LandingPage } = await import('@/features/landing/pages/LandingPage');
    return { LandingPage };
  }
  return import('@/features/public/pages/PublicPages');
}

async function bootstrap() {
  const isAppRoute = APP_ROUTE.test(window.location.pathname);
  const preloaded = await preloadPublicPages();
  const container = document.getElementById('root')!;
  const app = (
    <StrictMode>
      <App preloaded={preloaded} />
    </StrictMode>
  );

  // Prerendered routes arrive with real HTML (see scripts/prerender.mjs); hydrate
  // those so the static content is not thrown away on first paint.
  if (container.hasChildNodes() && !isAppRoute) {
    hydrateRoot(container, app);
  } else {
    createRoot(container).render(app);
  }
}

void bootstrap().catch((err) => {
  // A chunk that vanished mid-deploy fails the public-page preload; reload
  // once into the fresh index instead of leaving a blank page. Forced: this
  // runs during initial load, before the grace window applies elsewhere.
  if (!reloadOnceForChunkError(err, undefined, Date.now(), true)) {
    console.error('[bootstrap] failed to start', err);
  }
});

// Vite fires this when a preloaded dep chunk fails (also a stale-deploy
// symptom); recover the same way as bootstrap chunk failures.
window.addEventListener('vite:preloadError', (event) => {
  const err = (event as unknown as { payload?: unknown }).payload;
  if (reloadOnceForChunkError(err instanceof Error ? err : new Error(String(err ?? 'chunk preload failed')))) {
    event.preventDefault();
  }
});

// Register the PWA service worker after first paint (production only —
// in dev it serves stale chunks and invites cache debugging sessions).
const registerServiceWorker = () => {
  if (!import.meta.env.PROD) return;
  if ('serviceWorker' in navigator && window.location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('/sw.js').catch((err) => {
      if (import.meta.env.DEV) {
        console.debug('[PWA] ServiceWorker registration skipped or failed:', err);
      }
    });
  }
};

if ('requestIdleCallback' in window) {
  (window as any).requestIdleCallback(registerServiceWorker, { timeout: 3000 });
} else {
  setTimeout(registerServiceWorker, 3000);
}
