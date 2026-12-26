import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { lazy, Suspense, useEffect, useLayoutEffect, useRef } from 'react';

// UI Components
import { Spinner, ToastContainer } from '@/shared/ui/Feedback';
import { ErrorBoundary } from '@/shared/ui/ErrorBoundary';
import { useAuth, AuthProvider } from '@/features/auth/hooks/useAuth';
import { RoutingRedirects } from './RoutingRedirects';
import { track } from '@/shared/lib/analytics';
import { persistQueryCache } from '@/shared/lib/queryPersistence';
import { WORKSPACE_DATA_ROUTE } from '@/app/config/routes';
import { useHasStoredSession } from '@/shared/hooks/useHasStoredSession';
import type * as PublicPagesModule from '@/features/public/pages/PublicPages';
import type { LandingPage as LandingPageComponent } from '@/features/landing/pages/LandingPage';

// Public pages are prerendered, so the client tree must match on the first
// hydration render. main.tsx preloads these modules on public routes and passes
// them in; every other route loads them on demand (auth users never pay for
// marketing/legal copy).
export type PreloadedPublicPages = Partial<typeof PublicPagesModule> & {
  LandingPage?: typeof LandingPageComponent;
};

const lazyPage = <K extends keyof typeof PublicPagesModule>(name: K) =>
  lazy(() => import('@/features/public/pages/PublicPages').then(m => ({ default: m[name] })));

// Lazy-loaded route components — each route only downloads its chunk on first visit
const LazyLandingPage = lazy(() => import('@/features/landing/pages/LandingPage').then(m => ({ default: m.LandingPage })));
const LazyPrivacyPage = lazyPage('PrivacyPage');
const LazyTermsPage = lazyPage('TermsPage');
const LazySecurityPage = lazyPage('SecurityPage');
const LazyPricingPage = lazyPage('PricingPage');
const LazyFeaturesPage = lazyPage('FeaturesPage');
const LazyUseCasesPage = lazyPage('UseCasesPage');
const LazyGSTPage = lazyPage('GSTPage');
const LazyUPIPage = lazyPage('UPIPage');
const LazyContractsPage = lazyPage('ContractsPage');
const LazyDocsPage = lazyPage('DocsPage');
const LazyContactPage = lazyPage('ContactPage');
const LazyStatusPage = lazyPage('StatusPage');
const LazyFAQPage = lazyPage('FAQPage');
const LazyNotFoundPage = lazyPage('NotFoundPage');
const AuthPage = lazy(() => import('@/features/auth/pages/AuthPage').then(m => ({ default: m.AuthPage })));
const WorkspaceView = lazy(() => import('@/features/workspace/pages/WorkspaceView').then(m => ({ default: m.WorkspaceView })));
const PortalView = lazy(() => import('@/features/portal/pages/PortalView').then(m => ({ default: m.PortalView })));
const InvoicePrintView = lazy(() => import('@/features/invoices/components/InvoicePrintView').then(m => ({ default: m.InvoicePrintView })));

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,           // data is fresh for 60s — no refetch on mount
      gcTime: 30 * 60_000,         // keep cache 30 min (matches query persistence max-age)
      retry: 1,                    // retry once on failure (default is 3)
      refetchOnWindowFocus: false, // don't refetch when switching browser tabs
    },
  },
});

const useClientLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

// Minimal loading fallback shown while lazy chunks download
function RouteLoader() {
  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center">
      <Spinner size="lg" />
    </div>
  );
}

function UjratApp({ preloaded }: { preloaded?: PreloadedPublicPages | undefined }) {
  const { user, authLoading } = useAuth();
  const {
    LandingPage = LazyLandingPage,
    PrivacyPage = LazyPrivacyPage,
    TermsPage = LazyTermsPage,
    SecurityPage = LazySecurityPage,
    PricingPage = LazyPricingPage,
    FeaturesPage = LazyFeaturesPage,
    UseCasesPage = LazyUseCasesPage,
    GSTPage = LazyGSTPage,
    UPIPage = LazyUPIPage,
    ContractsPage = LazyContractsPage,
    DocsPage = LazyDocsPage,
    ContactPage = LazyContactPage,
    StatusPage = LazyStatusPage,
    FAQPage = LazyFAQPage,
    NotFoundPage = LazyNotFoundPage,
  } = preloaded ?? {};

  const location = useLocation();
  useEffect(() => { if (location.pathname === '/') track('landing_view'); }, [location.pathname]);

  // Every route starts at the top. Manual restoration also stops the browser
  // from restoring an old scroll offset on back/forward or reload.
  useClientLayoutEffect(() => {
    if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';
    window.scrollTo(0, 0);
  }, [location.pathname]);

  // Warm the workspace cache once the signed-in user is known, so the stored
  // rows are keyed to (and restored for) the right account.
  const stopPersistence = useRef<(() => void) | undefined>(undefined);
  const persistenceUserId = useRef<string | undefined>(undefined);
  useClientLayoutEffect(() => {
    if (!user || !WORKSPACE_DATA_ROUTE.test(location.pathname)) return;
    if (persistenceUserId.current === user.id) return;
    stopPersistence.current?.();
    persistenceUserId.current = user.id;
    stopPersistence.current = persistQueryCache(queryClient, user.id);
  }, [user, location.pathname]);
  useEffect(() => () => {
    stopPersistence.current?.();
    stopPersistence.current = undefined;
    persistenceUserId.current = undefined;
  }, []);

  // Public routes (landing, portal, print) render immediately.
  // Auth-gated routes get a spinner only while the session resolves.
  const authGate = (element: React.ReactNode) => {
    if (authLoading) return <RouteLoader />;
    return user ? <>{element}</> : <Navigate to="/login" replace />;
  };

  const guestOnly = (element: React.ReactNode) => {
    // Keep sign-in and recovery forms available while the local session is
    // checked. If a session is found, the redirect below replaces the form.
    return !user ? <>{element}</> : <Navigate to="/dashboard" replace />;
  };

  const hasPreviousSession = useHasStoredSession();

  const renderLandingPage = () => {
    if (authLoading && hasPreviousSession) {
      return <RouteLoader />;
    }
    return user ? <Navigate to="/dashboard" replace /> : <LandingPage />;
  };

  return (
    <Suspense fallback={<RouteLoader />}>
      <RoutingRedirects />
      <Routes>
        {/* Public Marketing Landing Page */}
        <Route path="/" element={renderLandingPage()} />

        {/* Public Legal, Marketing & Docs Pages */}
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route path="/security" element={<SecurityPage />} />
        <Route path="/pricing" element={<PricingPage />} />
        <Route path="/features" element={<FeaturesPage />} />
        <Route path="/use-cases" element={<UseCasesPage />} />
        <Route path="/gst" element={<GSTPage />} />
        <Route path="/upi" element={<UPIPage />} />
        <Route path="/contracts" element={<ContractsPage />} />
        <Route path="/docs" element={<DocsPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/status" element={<StatusPage />} />
        <Route path="/faq" element={<FAQPage />} />
        {/* Old pre-launch funnel — the product is live, so send it to signup. */}
        <Route path="/waitlist" element={<Navigate to="/signup" replace />} />

        {/* Public Client Portal */}
        <Route path="/portal/:portalToken" element={<PortalView />} />
        <Route path="/portal/:portalToken/invoice/:invoiceId/print" element={<InvoicePrintView />} />

        {/* Auth Routes */}
        <Route path="/login" element={guestOnly(<AuthPage mode="signin" />)} />
        <Route path="/signup" element={guestOnly(<AuthPage mode="signup" />)} />
        <Route path="/forgot" element={guestOnly(<AuthPage mode="forgot" />)} />
        <Route path="/reset" element={<AuthPage mode="reset" />} />

        {/* Authenticated Workspace Routes */}
        <Route path="/dashboard" element={authGate(<ErrorBoundary><WorkspaceView view="dashboard" /></ErrorBoundary>)} />
        <Route path="/clients" element={authGate(<ErrorBoundary><WorkspaceView view="clients" /></ErrorBoundary>)} />
        <Route path="/projects" element={authGate(<ErrorBoundary><WorkspaceView view="projects" /></ErrorBoundary>)} />
        <Route path="/projects/:projectId" element={authGate(<ErrorBoundary><WorkspaceView view="project-details" /></ErrorBoundary>)} />
        <Route path="/invoices" element={authGate(<ErrorBoundary><WorkspaceView view="invoices" /></ErrorBoundary>)} />
        <Route path="/invoices/:invoiceId" element={authGate(<ErrorBoundary><WorkspaceView view="invoice-details" /></ErrorBoundary>)} />
        <Route path="/payments" element={authGate(<ErrorBoundary><WorkspaceView view="payments" /></ErrorBoundary>)} />
        <Route path="/settings" element={authGate(<ErrorBoundary><WorkspaceView view="settings" /></ErrorBoundary>)} />
        <Route path="/settings/:tab" element={authGate(<ErrorBoundary><WorkspaceView view="settings" /></ErrorBoundary>)} />
        <Route path="/feedback" element={authGate(<ErrorBoundary><WorkspaceView view="feedback" /></ErrorBoundary>)} />

        {/* Dedicated 404 Route */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      <ToastContainer />
    </Suspense>
  );
}

// Everything above the router. The prerenderer renders this same tree inside a
// MemoryRouter so the server markup matches what the client hydrates.
export function AppShell({ preloaded }: { preloaded?: PreloadedPublicPages | undefined } = {}) {
  return (
    <QueryClientProvider client={queryClient}>
      <ErrorBoundary>
        <AuthProvider>
          <UjratApp preloaded={preloaded} />
        </AuthProvider>
      </ErrorBoundary>
    </QueryClientProvider>
  );
}

export default function App({ preloaded }: { preloaded?: PreloadedPublicPages | undefined } = {}) {
  return (
    <BrowserRouter>
      <AppShell preloaded={preloaded} />
    </BrowserRouter>
  );
}
