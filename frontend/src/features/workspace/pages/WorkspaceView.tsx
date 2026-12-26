import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { DashboardLayout } from '@/app/layouts/DashboardLayout';
import { Spinner } from '@/shared/ui/Feedback';
import { Button } from '@/shared/ui/Button';
import { useAuth } from '@/features/auth';
import { useToastStore } from '@/shared/hooks/useToastStore';
import { ErrorBoundary } from '@/shared/ui/ErrorBoundary';

// Lazy-loaded Templates with preloader references
const loadDashboard = () => import('@/features/dashboard/components/DashboardTemplate').then(m => ({ default: m.DashboardTemplate }));
const loadClients = () => import('@/features/clients/components/ClientsTemplate').then(m => ({ default: m.ClientsTemplate }));
const loadProjects = () => import('@/features/projects/components/ProjectsTemplate').then(m => ({ default: m.ProjectsTemplate }));
const loadProjectDetails = () => import('@/features/projects/components/ProjectDetailsTemplate').then(m => ({ default: m.ProjectDetailsTemplate }));
const loadInvoices = () => import('@/features/invoices/components/InvoicesTemplate').then(m => ({ default: m.InvoicesTemplate }));
const loadInvoiceDetails = () => import('@/features/invoices/components/FreelancerInvoiceView').then(m => ({ default: m.FreelancerInvoiceView }));
const loadSettings = () => import('@/features/settings/components/SettingsTemplate').then(m => ({ default: m.SettingsTemplate }));
const loadPayments = () => import('@/features/payments/components/PaymentsTemplate').then(m => ({ default: m.PaymentsTemplate }));
const loadFeedback = () => import('@/features/feedback/components/FeedbackTemplate').then(m => ({ default: m.FeedbackTemplate }));

const DashboardTemplate = React.lazy(loadDashboard);
const ClientsTemplate = React.lazy(loadClients);
const ProjectsTemplate = React.lazy(loadProjects);
const ProjectDetailsTemplate = React.lazy(loadProjectDetails);
const InvoicesTemplate = React.lazy(loadInvoices);
const FreelancerInvoiceView = React.lazy(loadInvoiceDetails);
const SettingsTemplate = React.lazy(loadSettings);
const PaymentsTemplate = React.lazy(loadPayments);
const FeedbackTemplate = React.lazy(loadFeedback);

export interface WorkspaceViewProps {
  view: 'dashboard' | 'clients' | 'projects' | 'project-details' | 'invoices' | 'invoice-details' | 'payments' | 'settings' | 'feedback';
}

export const WorkspaceView: React.FC<WorkspaceViewProps> = ({ view }) => {
  const navigate = useNavigate();
  const { projectId, invoiceId, tab } = useParams<{ projectId?: string; invoiceId?: string; tab?: string }>();
  const addToast = useToastStore((state) => state.addToast);

  const { user, workspaceId, profileId, authLoading, signOut: handleSignOut } = useAuth();

  // Workspace resolution normally finishes in well under a second. If it
  // has not after 6s it has failed (creation error swallowed upstream), so
  // surface a retry instead of spinning forever.
  const [workspaceStuck, setWorkspaceStuck] = useState(false);
  useEffect(() => {
    if (!user || workspaceId) {
      setWorkspaceStuck(false);
      return;
    }
    const t = setTimeout(() => setWorkspaceStuck(true), 6000);
    return () => clearTimeout(t);
  }, [user, workspaceId]);

  // getPortalToken and getInvoiceDetails are called directly via services
  // inside event handlers rather than pre-loading full collections via hooks,
  // which was firing redundant Supabase fetches on every WorkspaceView mount.

  const handleViewChange = (v: string) => {
    void navigate(`/${v}`);
  };

  const handleQuickAction = useCallback((action: 'client' | 'project' | 'invoice') => {
    if (action === 'client') {
      void navigate('/clients?create=true');
    } else if (action === 'project') {
      void navigate('/projects?create=true');
    } else if (action === 'invoice') {
      void navigate('/invoices');
    }
  }, [navigate]);

  // Open invoices inside the authenticated workspace route so viewing an
  // invoice never rotates client portal links or marks it VIEWED.
  const handleShowInvoiceForProject = useCallback((targetInvoiceId: string) => {
    void navigate(`/invoices/${targetInvoiceId}`, { state: { from: 'project', projectId } });
  }, [navigate, projectId]);

  const handleShowInvoiceDetail = useCallback((targetInvoiceId: string) => {
    void navigate(`/invoices/${targetInvoiceId}`, { state: { from: 'invoices' } });
  }, [navigate]);

  const layoutCurrentView = view === 'project-details' ? 'projects' : view === 'invoice-details' ? 'invoices' : view;
  const breadcrumbs = view === 'invoice-details'
    ? ['Ujrat Workspace', 'Invoices', 'Invoice Details']
    : view === 'project-details'
      ? ['Ujrat Workspace', 'Projects', 'Project Details']
      : ['Ujrat Workspace', view.charAt(0).toUpperCase() + view.slice(1)];

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <Spinner size="lg" />
      </div>
    );
  }

  if (user && !workspaceId) {
    return (
      <div className="min-h-screen bg-background text-foreground">
        <DashboardLayout
          currentView={layoutCurrentView}
          onViewChange={handleViewChange}
          breadcrumbs={breadcrumbs}
          user={user}
          workspaceId={workspaceId}
          profileId={profileId}
          onQuickAction={handleQuickAction}
        >
          {workspaceStuck ? (
            <div className="flex flex-col items-center justify-center gap-3 p-24 text-center">
              <p className="text-sm font-semibold text-foreground m-0">We couldn't set up your workspace</p>
              <p className="text-xs text-muted-foreground m-0">Something went wrong while preparing your workspace. Retrying usually fixes it.</p>
              <div className="flex gap-2">
                <Button size="sm" onClick={() => window.location.reload()}>Retry</Button>
                <Button size="sm" variant="outline" onClick={() => handleSignOut()}>Sign out</Button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center p-24"><Spinner size="lg" /></div>
          )}
        </DashboardLayout>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <DashboardLayout
        currentView={layoutCurrentView}
        onViewChange={handleViewChange}
        breadcrumbs={breadcrumbs}
        user={user}
        workspaceId={workspaceId}
        profileId={profileId}
        onQuickAction={handleQuickAction}
      >
        <ErrorBoundary key={`${view}-${projectId || invoiceId || ''}`} workspaceId={workspaceId}>
          <React.Suspense fallback={<div className="flex items-center justify-center p-24"><Spinner size="lg" /></div>}>
            {view === 'project-details' && projectId ? (
              <ProjectDetailsTemplate
                projectId={projectId}
                workspaceId={workspaceId}
                profileId={profileId}
                onBack={() => void navigate('/projects')}
                onShowInvoice={handleShowInvoiceForProject}
                addToast={addToast}
              />
            ) : view === 'invoice-details' && invoiceId ? (
              <FreelancerInvoiceView
                workspaceId={workspaceId}
                profileId={profileId}
                invoiceId={invoiceId}
                addToast={addToast}
              />
            ) : (
              <>
                {view === 'dashboard' && (
                  <DashboardTemplate workspaceId={workspaceId} profileId={profileId} accountCreatedAt={user?.created_at} />
                )}
                {view === 'clients' && (
                  <ClientsTemplate workspaceId={workspaceId} profileId={profileId} addToast={addToast} />
                )}
                {view === 'projects' && (
                  <ProjectsTemplate
                    workspaceId={workspaceId}
                    profileId={profileId}
                    onSelectProject={(id) => void navigate(`/projects/${id}`)}
                    addToast={addToast}
                  />
                )}
                {view === 'invoices' && (
                  <InvoicesTemplate
                    workspaceId={workspaceId}
                    profileId={profileId}
                    onShowInvoiceDetail={handleShowInvoiceDetail}
                    addToast={addToast}
                  />
                )}
                {view === 'payments' && (
                  <PaymentsTemplate workspaceId={workspaceId} profileId={profileId} addToast={addToast} />
                )}
                {view === 'settings' && (
                  <div className="space-y-6">
                    <SettingsTemplate workspaceId={workspaceId} profileId={profileId} addToast={addToast} activeTab={tab || 'profile'} />
                    <div className="flex justify-end border-t border-border pt-4">
                      <Button variant="ghost" size="sm" onClick={handleSignOut}>
                        Sign Out / Exit Workspace
                      </Button>
                    </div>
                  </div>
                )}
                {view === 'feedback' && (
                  <FeedbackTemplate
                    workspaceId={workspaceId}
                    profileId={profileId}
                    accountCreatedAt={user?.created_at}
                    addToast={addToast}
                  />
                )}
              </>
            )}
          </React.Suspense>
        </ErrorBoundary>
      </DashboardLayout>
    </div>
  );
};
export default WorkspaceView;
