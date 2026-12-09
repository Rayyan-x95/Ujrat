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
      <div className="border-b border-border-subtle bg-card/80 backdrop-blur-md sticky top-0 z-20">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <UjratLogo size={24} showText />
            <span className="text-border" aria-hidden="true">/</span>
            <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-muted-foreground truncate">
              <ShieldCheck className="h-3.5 w-3.5 text-success shrink-0" />
              Encrypted Client Room
            </span>
          </div>
          {hasFreelancerSession && (
            <Button variant="ghost" size="sm" onClick={() => void navigate(-1)}>
              ← Back to Workspace
            </Button>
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
