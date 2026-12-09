import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import '@/app/styles/index.css'
import App, { queryClient, type PreloadedPublicPages } from '@/app/router/App.tsx'
import { restorePersistedQueryCache } from '@/shared/lib/queryPersistence'

// Error tracking: lazy chunk, only when a DSN is configured — builds without
// one pay nothing and never break on SDK load failure.
const sentryDsn = import.meta.env.VITE_SENTRY_DSN as string | undefined;
// Hostname, not import.meta.env.MODE: `vite preview` of a production build also
// reports MODE=production, which buried dev chunk errors in the production feed.
function sentryEnvironment(): string {
  const host = window.location.hostname;
  if (host === 'ujrat.ninety5.in') return 'production';
  if (host === 'localhost' || host === '127.0.0.1') return 'development';
  return 'preview';
}
if (sentryDsn) {
  void import('@sentry/react')
    .then((Sentry) => Sentry.init({
      dsn: sentryDsn,
      environment: sentryEnvironment(),
      tracesSampleRate: 0.1,
      beforeSend(event) {
        const scrub = (value: string) => value.replace(/(\/portal\/)[^/?#]+/g, '$1:token');
        if (event.request?.url) event.request.url = scrub(event.request.url);
        for (const breadcrumb of event.breadcrumbs ?? []) {
          if (!breadcrumb.data) continue;
          for (const key of ['from', 'to']) {
            const value = breadcrumb.data?.[key];
            if (typeof value === 'string') breadcrumb.data[key] = scrub(value);
          }
        }
        return event;
      },
    }))
    .catch(() => { /* tracking must never break the app */ });
}

// Auth/portal routes never render marketing pages, so their chunks stay out of
// the app entry. Public routes preload the matching page module before hydrate
// so the prerendered HTML is reused instead of replaced by a Suspense fallback.
const APP_ROUTE = /^\/(?:dashboard|clients|projects|invoices|payments|settings|login|signup|forgot|reset|portal|waitlist)(?:\/|$)/;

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
  if (/^\/(?:dashboard|clients|projects|invoices|payments|settings)(?:\/|$)/.test(window.location.pathname)) {
    // Hydrate compact cached workspace data before route components mount, so
    // they can render it immediately without delaying public/auth pages.
    restorePersistedQueryCache(queryClient);
  }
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

void bootstrap();

// Register the PWA service worker after first paint
const registerServiceWorker = () => {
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
