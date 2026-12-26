import React from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '@/features/auth';
import { Button } from '@/shared/ui/Button';
import { Spinner } from '@/shared/ui/Feedback';
import { ErrorBoundary } from '@/shared/ui/ErrorBoundary';
import { UjratLogo } from '@/shared/ui/UjratLogo';
import { ShieldCheck } from 'lucide-react';

const ClientPortalTemplate = React.lazy(() => import('../components/ClientPortalTemplate').then(m => ({ default: m.ClientPortalTemplate })));

export const PortalView: React.FC = () => {
  const { portalToken } = useParams<{ portalToken: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const hasFreelancerSession = !!user;

  if (!portalToken) return <Navigate to="/login" replace />;

  return (
    <div className="min-h-screen bg-background text-foreground pb-20">
      {/* Top Portal Identity Strip */}
      <div className="border-b border-border bg-card/95 backdrop-blur-md sticky top-0 z-20">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <UjratLogo size={24} showText />
            <span className="text-border" aria-hidden="true">/</span>
            <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-muted-foreground truncate">
              <ShieldCheck className="h-3.5 w-3.5 text-success shrink-0" aria-hidden="true" />
              <span className="truncate">Private Client Portal</span>
            </span>
          </div>
          {hasFreelancerSession && (
            <div className="flex items-center gap-2 shrink-0">
              <span className="hidden sm:inline-flex items-center rounded-full border border-warning/30 bg-warning-subtle px-2.5 py-0.5 text-[11px] font-medium text-warning">
                Client Portal Preview
              </span>
              <Button variant="ghost" size="sm" onClick={() => void navigate(-1)}>
                ← Back
              </Button>
            </div>
          )}
        </div>
      </div>

      <div className="px-4 sm:px-6 pt-8">
        <ErrorBoundary key={portalToken}>
          <React.Suspense fallback={<div className="flex items-center justify-center p-24"><Spinner size="lg" /></div>}>
            <ClientPortalTemplate portalToken={portalToken} />
          </React.Suspense>
        </ErrorBoundary>
      </div>
    </div>
  );
};
