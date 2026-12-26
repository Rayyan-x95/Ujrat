import React, { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button } from '@/shared/ui/Button';
import { ProjectStatusBadge } from '@/shared/ui/Badge';
import { Card } from '@/shared/ui/Card';
import { useProjectDetails } from '@/features/projects';
import { PROJECT_PROGRESS } from '@/features/projects/workflowProgress';
import type { ProjectStatus } from '@/shared/types';
import { BriefTab } from '@/features/briefs/components/BriefTab';
import { ProposalTab } from '@/features/proposals/components/ProposalTab';
import { ContractTab } from '@/features/contracts/components/ContractTab';
import { DeliverablesTab } from '@/features/deliverables/components/DeliverablesTab';
import { InvoicesTab } from '@/features/invoices/components/InvoicesTab';
import { ChevronLeft, Share2, AlertCircle, RotateCcw } from 'lucide-react';
import { useConfirmPayment } from '@/features/payments';
import { useWorkspaceSettings } from '@/features/settings';

interface ProjectDetailsProps {
  projectId: string;
  workspaceId: string;
  profileId: string;
  onBack: () => void;
  onShowInvoice: (invoiceId: string) => void;
  addToast: (type: 'success' | 'info' | 'warning' | 'error', message: string, desc?: string) => void;
}

export const ProjectDetailsTemplate: React.FC<ProjectDetailsProps> = ({
  projectId,
  workspaceId,
  profileId,
  onBack,
  onShowInvoice,
  addToast,
}) => {
  const {
    project,
    portalViewStats,
    deliverables,
    invoices,
    isLoading,
    activeTab,
    setActiveTab,
    saveProposal,
    sendProposal,
    saveContract,
    sendContract,
    uploadDeliverable,
    addDeliverableLink,
    removeDeliverable,
    generateInvoice,
    issueInvoice,
    editInvoice,
    removeInvoice,
    getInvoiceDetails,
    getInvoiceVersions,
    regeneratePortalToken,
    changeStatus,
  } = useProjectDetails({
    workspaceId,
    projectId,
    profileId,
    addToast,
  });

  const confirmPaymentMutation = useConfirmPayment(workspaceId, profileId, { addToast });
  const { settings: workspaceSettings } = useWorkspaceSettings(workspaceId, profileId);
  const [searchParams, setSearchParams] = useSearchParams();

  useEffect(() => {
    const tab = searchParams.get('tab');
    if (tab && ['brief', 'proposal', 'contract', 'deliverables', 'invoices'].includes(tab)) {
      setActiveTab(tab as 'brief' | 'proposal' | 'contract' | 'deliverables' | 'invoices');
    }
  }, [searchParams, setActiveTab]);

  useEffect(() => {
    if (searchParams.get('generate') === 'true' && activeTab === 'invoices') {
      const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent?.includes('Generate Invoice'));
      if (btn && !(btn as HTMLButtonElement).disabled) btn.click();
      const next = new URLSearchParams(searchParams);
      next.delete('generate');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, activeTab, setSearchParams]);

  const unwrapFirst = <T,>(val: T | T[] | null | undefined): T | null => Array.isArray(val) ? val[0] || null : val || null;
  const proposal = unwrapFirst(project?.proposals);
  const contract = unwrapFirst(project?.contracts);
  const client = unwrapFirst(project?.clients);
  const brief = unwrapFirst(project?.project_briefs);

  const handleSaveProposal = async (proposalData: { pricing: number; scope: string; timeline: string; terms: string; introduction?: string | undefined }, status: 'draft' | 'sent') => {
    try {
      if (status === 'sent') {
        await sendProposal({
          proposalId: proposal?.id,
          proposalData,
          status,
        });
      } else {
        await saveProposal({
          proposalId: proposal?.id,
          proposalData,
          status,
        });
      }
    } catch (e: any) {
      console.error('[ProjectDetails] Save proposal failed:', e?.message || e);
      addToast('error', 'Failed to save proposal', e?.message || 'Error occurred');
    }
  };

  const handleSaveContract = async (content: string, status: 'draft' | 'sent', fields?: { payment_schedule?: string | undefined; terms?: string | undefined }) => {
    try {
      if (status === 'sent') {
        await sendContract([content, status, fields]);
      } else {
        await saveContract([content, status, fields]);
      }
    } catch (e: any) {
      console.error('[ProjectDetails] Save contract failed:', e?.message || e);
      addToast('error', 'Failed to save contract', e?.message || 'Error occurred');
    }
  };

  const handleUploadDeliverable = async (file: File) => {
    try {
      await uploadDeliverable(file);
      addToast('success', 'File Uploaded', `${file.name} added to deliverables.`);
    } catch (e: any) {
      addToast('error', 'Upload Failed', e.message);
      throw e;
    }
  };

  const handleAddDeliverableLink = async (name: string, linkUrl: string) => {
    try {
      await addDeliverableLink({ name, linkUrl });
      addToast('success', 'Link Added', `Deliverable link "${name}" added successfully.`);
    } catch (e: any) {
      addToast('error', 'Failed to add link', e.message);
    }
  };

  const handleGenerateInvoice = async (
    invoiceNo: string,
    amount: number,
    note: string,
    currency?: string,
    exchangeRate?: number,
    sacCode?: string,
    gstRate?: number,
    description?: string,
  ) => {
    try {
      await generateInvoice([invoiceNo, amount, note, currency, exchangeRate, sacCode, gstRate, description]);
      addToast('success', 'Invoice Generated', `Draft created — issue it to share with the client.`);
    } catch (e: any) {
      addToast('error', 'Invoice Generation Failed', e.message);
    }
  };

  // Tokens are hashed at rest — the raw value exists only when generated.
  // "Share Portal" regenerates a fresh link on every share and copies it;
  // the previous link keeps working in a 30-day grace window, the one
  // before that stops. "New Link" (below) revokes immediately.
  const copyPortalLink = async () => {
    if (!project) return;
    const token = await regeneratePortalToken(false);
    await copyLinkToClipboard(`${window.location.origin}/portal/${token}`);
    addToast('success', 'Portal Link Generated & Copied', 'Fresh link issued for the client. The previous link keeps working for up to 30 days.');
  };

  const copyLinkToClipboard = async (link: string) => {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(link);
      return;
    }
    // Fallback for insecure HTTP contexts where the async clipboard is unavailable.
    const textarea = document.createElement('textarea');
    textarea.value = link;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    try {
      document.execCommand('copy');
    } finally {
      document.body.removeChild(textarea);
    }
  };

  const handleRegeneratePortalLink = async () => {
    try {
      const token = await regeneratePortalToken(true);
      await copyLinkToClipboard(`${window.location.origin}/portal/${token}`);
      addToast('success', 'New Portal Link Generated', 'Copied to clipboard. The previous link is now invalid.');
    } catch {
      // The mutation already surfaced the failure.
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-8.5 animate-pulse">
        <div className="space-y-3">
          <div className="flex justify-between items-start">
            <div className="space-y-2 flex-1">
              <div className="h-3.5 bg-secondary rounded w-20" />
              <div className="h-8.5 bg-secondary rounded w-1/3" />
            </div>
            <div className="h-9 bg-secondary rounded w-28" />
          </div>
          <div className="h-16 bg-secondary rounded w-full" />
        </div>
        <div className="flex gap-2 pb-2 border-b border-border">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-8 w-20 bg-secondary rounded" />
          ))}
        </div>
      </div>
    );
  }

  if (!project) {
    return (
      <Card className="p-8 text-center border-dashed">
        <p className="text-small text-destructive font-medium m-0">Project not found or deleted.</p>
        <Button variant="outline" size="sm" onClick={onBack} className="mt-4">Back to Projects</Button>
      </Card>
    );
  }

  const getWorkflowProgress = () => PROJECT_PROGRESS[project.status as ProjectStatus] ?? 10;
  const issuedInvoices = invoices.filter((inv) => inv.status !== 'draft' && inv.status !== 'cancelled');
  const allIssuedInvoicesPaid = issuedInvoices.length > 0 && issuedInvoices.every((inv) => inv.status === 'paid');
  const hasUnpaidIssuedInvoice = issuedInvoices.some((inv) => inv.status !== 'paid');
  const lifecycleSteps: Array<{ num: string; name: string; fill: number; tone: 'done' | 'active' | 'pending' }> = [
    {
      num: '1',
      name: 'Brief',
      fill: project.status === 'lead' ? 50 : 100,
      tone: project.status === 'lead' ? 'active' : 'done',
    },
    {
      num: '2',
      name: 'Proposal',
      fill: ['approved', 'contract_signed', 'advance_paid', 'in_progress', 'delivered', 'invoice_sent', 'paid', 'completed', 'archived'].includes(project.status)
        ? 100
        : project.status === 'proposal'
          ? 50
          : 0,
      tone: ['approved', 'contract_signed', 'advance_paid', 'in_progress', 'delivered', 'invoice_sent', 'paid', 'completed', 'archived'].includes(project.status)
        ? 'done'
        : project.status === 'proposal'
          ? 'active'
          : 'pending',
    },
    {
      num: '3',
      name: 'Contract',
      fill: ['contract_signed', 'advance_paid', 'in_progress', 'delivered', 'invoice_sent', 'paid', 'completed', 'archived'].includes(project.status)
        ? 100
        : project.status === 'approved'
          ? 50
          : 0,
      tone: ['contract_signed', 'advance_paid', 'in_progress', 'delivered', 'invoice_sent', 'paid', 'completed', 'archived'].includes(project.status)
        ? 'done'
        : project.status === 'approved'
          ? 'active'
          : 'pending',
    },
    {
      num: '4',
      name: 'Deliver',
      fill: ['delivered', 'invoice_sent', 'paid', 'completed', 'archived'].includes(project.status)
        ? 100
        : project.status === 'in_progress'
          ? 75
          : project.status === 'advance_paid'
            ? 50
            : 0,
      tone: ['delivered', 'invoice_sent', 'paid', 'completed', 'archived'].includes(project.status)
        ? 'done'
        : ['in_progress', 'advance_paid'].includes(project.status)
          ? 'active'
          : 'pending',
    },
    {
      num: '5',
      name: 'Payout',
      fill: ['paid', 'completed', 'archived'].includes(project.status)
        ? 100
        : project.status === 'invoice_sent' || (project.status === 'delivered' && hasUnpaidIssuedInvoice)
          ? 50
          : 0,
      tone: ['paid', 'completed', 'archived'].includes(project.status)
        ? 'done'
        : project.status === 'invoice_sent' || (project.status === 'delivered' && issuedInvoices.length > 0)
          ? 'active'
          : 'pending',
    },
  ];

  const getWorkflowMessage = () => {
    switch (project.status) {
      case 'proposal': return 'Proposal sent to client. Awaiting brief approval.';
      case 'approved': return 'Proposal approved! Draft a contract to lock requirements.';
      case 'contract_signed': return 'Contract signed by client. Ready to activate.';
      case 'in_progress': return 'Work in progress. Upload deliverables and milestones.';
      case 'delivered':
        if (allIssuedInvoicesPaid) return 'All issued invoices are paid. Update project status to Paid.';
        if (hasUnpaidIssuedInvoice) return 'Invoice issued. Awaiting client payment.';
        return 'Milestone delivered. Generate compliance invoice.';
      case 'invoice_sent':
        if (allIssuedInvoicesPaid) return 'All issued invoices are paid. Update project status to Paid.';
        return 'GST invoice sent. Awaiting UPI transaction reference.';
      case 'paid': return 'Project fully paid. Workflow complete!';
      case 'completed': return 'Project completed.';
      case 'archived': return 'Project archived.';
      default: return 'Draft a proposal to align on pricing and scope.';
    }
  };

  const getNextActionInfo = () => {
    switch (project.status) {
      case 'lead':
        return {
          title: 'Draft & Send Proposal',
          desc: 'Your client is waiting for a formal proposal outlining scope, pricing, and timelines.',
          btn: 'Draft Proposal',
          onClick: () => setActiveTab('proposal'),
        };
      case 'proposal':
        return {
          title: 'Wait for Proposal Approval',
          desc: 'The proposal has been shared. The client must approve it from their secure portal.',
          btn: 'View Proposal Details',
          onClick: () => setActiveTab('proposal'),
        };
      case 'approved':
        return {
          title: 'Setup & Finalize Contract',
          desc: 'The proposal is approved! Generate the project agreement so both parties can sign it.',
          btn: 'Create Contract',
          onClick: () => setActiveTab('contract'),
        };
      case 'contract_signed':
        return {
          title: 'Activate Project Workspace',
          desc: 'The agreement has been digitally signed by the client. Advance to the execution phase.',
          btn: 'Start Project Work',
          onClick: async () => {
            try {
              await changeStatus('in_progress');
              addToast('success', 'Project Active', 'Project status updated to In Progress.');
            } catch (e: any) {
              addToast('error', 'Status Update Failed', e.message);
            }
          },
        };
      case 'in_progress':
        const hasDeliverables = deliverables && deliverables.length > 0;
        return {
          title: hasDeliverables ? 'Deliver Project & Request Final Payment' : 'Submit Deliverables for Review',
          desc: hasDeliverables ? 'You have uploaded work deliverables. Submit them to transition the project to the delivered phase.' : 'Project is active. Upload finished assets and work files in the deliverables tab, then request payment.',
          btn: hasDeliverables ? 'Submit & Mark as Delivered' : 'Manage Deliverables',
          onClick: hasDeliverables
            ? async () => {
                try {
                  await changeStatus('delivered');
                  addToast('success', 'Project Delivered', 'Project status updated to Delivered.');
                } catch (e: any) {
                  addToast('error', 'Status Update Failed', e.message);
                }
              }
            : () => setActiveTab('deliverables'),
        };
      case 'delivered':
        if (allIssuedInvoicesPaid) {
          return {
            title: 'Payment Received — Complete Payout Step',
            desc: 'All issued invoices on this project are marked as Paid. Advance the project status to match.',
            btn: 'Mark Project as Paid',
            onClick: async () => {
              try {
                await changeStatus('invoice_sent');
                await changeStatus('paid');
                addToast('success', 'Project Paid', 'Project status updated to Paid.');
              } catch (e: any) {
                addToast('error', 'Status Update Failed', e.message);
              }
            },
          };
        }
        if (hasUnpaidIssuedInvoice) {
          return {
            title: 'Awaiting Client Payment',
            desc: 'An issued invoice already exists for this project. Track or share it from Invoices & Tax.',
            btn: 'View Invoices',
            onClick: () => setActiveTab('invoices'),
          };
        }
        return {
          title: 'Issue Invoice & Request Payout',
          desc: 'Work deliverables have been uploaded. Generate a compliant GST invoice to collect final payment.',
          btn: 'Generate Final Invoice',
          onClick: () => setActiveTab('invoices'),
        };
      case 'invoice_sent':
        if (allIssuedInvoicesPaid) {
          return {
            title: 'Payment Received — Complete Payout Step',
            desc: 'All issued invoices on this project are marked as Paid. Advance the project status to match.',
            btn: 'Mark Project as Paid',
            onClick: async () => {
              try {
                await changeStatus('paid');
                addToast('success', 'Project Paid', 'Project status updated to Paid.');
              } catch (e: any) {
                addToast('error', 'Status Update Failed', e.message);
              }
            },
          };
        }
        return {
          title: 'Awaiting Client Transfer',
          desc: 'The milestone invoice was sent to the client portal. Wait for them to submit their transaction reference.',
          btn: 'View Invoices',
          onClick: () => setActiveTab('invoices'),
        };
      case 'paid':
        return {
          title: 'Project Completed Successfully',
          desc: 'All invoices have been paid and verified. You can now archive the project to clean up your workspace.',
          btn: 'Archive Project',
          onClick: async () => {
            try {
              await changeStatus('archived');
              addToast('success', 'Project Archived', 'Project has been moved to archive.');
            } catch (e: any) {
              addToast('error', 'Archive Failed', e.message);
            }
          },
        };
      case 'archived':
        return {
          title: 'Project Archived',
          desc: 'This project is archived. You can reopen it as a lead if scope needs to be redefined.',
          btn: 'Reopen Project',
          onClick: async () => {
            try {
              await changeStatus('lead');
              addToast('success', 'Project Reopened', 'Project status reset to Lead.');
            } catch (e: any) {
              addToast('error', 'Reopen Failed', e.message);
            }
          },
        };
      default:
        return null;
    }
  };

  const nextAction = getNextActionInfo();

  return (
    <div className="space-y-6.5 animate-slide-up">
      {/* Project Header details */}
      <header className="space-y-4">
        <div className="flex flex-col sm:flex-row justify-between sm:items-start gap-4 pb-2">
          <div className="space-y-1.5 min-w-0">
            <div className="flex items-center gap-2 text-[12.5px] text-muted-foreground font-medium select-none">
              <button type="button" onClick={onBack} className="flex items-center gap-1 hover:text-foreground cursor-pointer transition-colors bg-transparent border-0 p-0 font-medium">
                <ChevronLeft className="h-3.5 w-3.5" />
                <span>Projects</span>
              </button>
              <span className="text-muted-foreground/40">/</span>
              <span className="truncate">{client?.name || 'Client Details'}</span>
            </div>
            <h1 className="font-serif text-[28px] sm:text-[34px] text-foreground font-normal tracking-[-0.04em] m-0 select-text">{project.name}</h1>
            {portalViewStats && portalViewStats.count > 0 && (
              <p className="text-[12px] text-muted-foreground m-0">
                Client portal viewed {portalViewStats.count}×
                {portalViewStats.lastViewedAt && (
                  <> · last {new Date(portalViewStats.lastViewedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</>
                )}
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0 select-none">
            <ProjectStatusBadge status={project.status} />
            <Button
              variant="outline"
              size="sm"
              onClick={copyPortalLink}
              icon={<Share2 className="h-3.5 w-3.5" />}
            >
              Share Portal
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleRegeneratePortalLink}
              title="Issue a new link; the old one stops working"
              icon={<RotateCcw className="h-3.5 w-3.5" />}
            >
              New Link
            </Button>
          </div>
        </div>

        {/* Status progression bar & Action Anchor */}
        <div className="border border-border bg-card p-5 rounded-xl shadow-xs flex flex-col gap-4 select-none">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[13px] font-medium">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-primary shrink-0" />
              <span className="text-foreground font-semibold">{getWorkflowMessage()}</span>
            </div>
            <span className="font-semibold text-primary font-mono tabular-amount bg-primary-subtle border border-primary/15 px-2.5 py-0.5 rounded-full text-[11.5px] self-start sm:self-auto whitespace-nowrap">
              {getWorkflowProgress()}% Complete
            </span>
          </div>

          {/* 5-segment step progress bar: every bar segment sits directly above its step */}
          <div className="grid grid-cols-5 gap-2" role="list" aria-label="Project progress">
            {lifecycleSteps.map((step) => {
              const barColor = step.tone === 'done' ? 'bg-success' : step.tone === 'active' ? 'bg-primary' : 'bg-transparent';
              return (
                <div key={step.num} role="listitem" className="flex flex-col gap-2 min-w-0">
                  <div className="h-1.5 w-full rounded-full bg-secondary overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-[width] duration-300 ${barColor}`}
                      style={{ width: `${step.fill}%` }}
                    />
                  </div>
                  <div
                    className={`flex items-center gap-1.5 min-w-0 text-[11px] font-medium ${
                      step.tone === 'done'
                        ? 'text-foreground font-semibold'
                        : step.tone === 'active'
                          ? 'text-primary font-semibold'
                          : 'text-muted-foreground/65'
                    }`}
                  >
                    <span
                      className={`h-4 w-4 rounded-md flex items-center justify-center font-mono text-[10px] shrink-0 ${
                        step.tone === 'done'
                          ? 'bg-success text-white font-semibold'
                          : step.tone === 'active'
                            ? 'bg-primary text-primary-foreground font-semibold'
                            : 'bg-surface border border-border-subtle text-muted-foreground'
                      }`}
                    >
                      {step.num}
                    </span>
                    <span className="truncate hidden sm:inline">{step.name}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Priority Action Highlight Panel */}
        {nextAction && (
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4.5 rounded-xl border border-primary/25 bg-primary-subtle/45 shadow-xs">
            <div className="space-y-1">
              <span className="text-[11px] font-semibold text-primary flex items-center gap-1.5 select-none">
                <AlertCircle className="h-3.5 w-3.5" />
                <span>Next Recommended Action</span>
              </span>
              <h4 className="font-display text-[14.5px] font-semibold text-foreground m-0">{nextAction.title}</h4>
              <p className="text-[12.5px] text-muted-foreground m-0 leading-normal">{nextAction.desc}</p>
            </div>
            <Button 
              variant="primary" 
              size="sm" 
              onClick={nextAction.onClick} 
              className="shrink-0 font-semibold"
            >
              {nextAction.btn}
            </Button>
          </div>
        )}
      </header>

      {/* Tab Navigation with Sequence Numbers */}
      <nav className="flex gap-1.5 overflow-x-auto pb-2 border-b border-border select-none" aria-label="Project workflow">
        {[
          { id: 'brief', label: '1. Brief' },
          { id: 'proposal', label: '2. Proposal' },
          { id: 'contract', label: '3. Contract' },
          { id: 'deliverables', label: '4. Deliverables' },
          { id: 'invoices', label: '5. Invoices & Tax' },
        ].map(t => {
          const isActive = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id as any)}
              className={`px-3.5 py-2 text-[13px] font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'bg-primary/10 text-primary font-semibold border border-primary/20'
                  : 'text-muted-foreground hover:text-foreground hover:bg-surface border border-transparent'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </nav>

      {/* Tab Panel contents */}
      <div className="min-h-90">
        {activeTab === 'brief' && (
          <BriefTab
            project={project}
            workspaceId={workspaceId}
            profileId={profileId}
            brief={brief}
            addToast={addToast}
          />
        )}

        {activeTab === 'proposal' && (
          <ProposalTab
            proposal={proposal}
            projectStatus={project.status}
            brief={brief}
            projectBudget={project.budget ?? 0}
            onSave={handleSaveProposal}
          />
        )}

        {activeTab === 'contract' && (
          <ContractTab
            contract={contract}
            projectId={project.id}
            projectStatus={project.status}
            budget={project.budget ?? 0}
            onSave={handleSaveContract}
            onViewProposal={() => setActiveTab('proposal')}
          />
        )}

        {activeTab === 'deliverables' && (
          <DeliverablesTab
            deliverables={deliverables}
            projectStatus={project.status}
            onUpload={handleUploadDeliverable}
            onAddLink={handleAddDeliverableLink}
            onDelete={async (id) => { await removeDeliverable(id); }}
            onNavigateTab={(targetTab) => setActiveTab(targetTab as any)}
            onActivateWork={async () => {
              try {
                await changeStatus('in_progress');
                addToast('success', 'Project Active', 'Project status updated to In Progress.');
              } catch (e: any) {
                addToast('error', 'Status Update Failed', e.message);
              }
            }}
          />
        )}

        {activeTab === 'invoices' && (
          <InvoicesTab
            invoices={invoices}
            projectStatus={project.status}
            projectBudget={project.budget ?? 0}
            defaultCurrency={client?.currency || workspaceSettings?.preferred_currency || 'INR'}
            onGenerateInvoice={handleGenerateInvoice}
            invoicePrefix={workspaceSettings?.invoice_prefix ?? null}
            invoiceNextNumber={workspaceSettings?.invoice_next_number ?? null}
            onIssueInvoice={async (invoiceId) => { await issueInvoice(invoiceId); }}
            onEditInvoice={async (payload) => {
              await editInvoice(payload);
              addToast('success', 'Invoice Updated', 'Draft invoice totals have been recalculated.');
            }}
            onDeleteInvoice={async (invoiceId) => {
              await removeInvoice(invoiceId);
              addToast('info', 'Invoice Deleted', 'Draft invoice has been deleted.');
            }}
            onLoadInvoiceDetails={getInvoiceDetails}
            onLoadInvoiceVersions={getInvoiceVersions}
            onShowInvoice={onShowInvoice}
            onConfirmPayment={async (invoiceId) => {
              await confirmPaymentMutation.mutateAsync(invoiceId);
            }}
            portalUrl={undefined}
            onGetPortalUrl={async () => {
              try {
                const token = await regeneratePortalToken(false);
                return `${window.location.origin}/portal/${token}`;
              } catch {
                return undefined;
              }
            }}
          />
        )}
      </div>
    </div>
  );
};
