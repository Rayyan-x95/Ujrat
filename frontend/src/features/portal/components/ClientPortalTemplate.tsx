import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { Button } from '@/shared/ui/Button';
import { Badge, ProjectStatusBadge } from '@/shared/ui/Badge';
import { Card } from '@/shared/ui/Card';
import { Textarea } from '@/shared/ui/Input';
import { AlertBanner, ClientPortalSkeleton } from '@/shared/ui/Feedback';
import { useClientPortal } from '@/features/portal';
import type { Invoice } from '@/shared/types';
import { formatCurrency } from '@/shared/utils/currency';
import { formatIndianDate } from '@/shared/utils/date';
import { useToastStore } from '@/shared/hooks/useToastStore';
import { env } from '@/app/config/env';
import { StorageService } from '@/features/settings/services/StorageService';

// Payment card (QR) and signature pad render only after a selection, so
// keep them (and qrcode.react) out of the initial portal bundle.
const UPIPaymentCard = lazy(() =>
  import('@/features/payments/components/UPIPaymentCard').then((m) => ({ default: m.UPIPaymentCard })),
);
const SignaturePad = lazy(() =>
  import('./SignaturePad').then((m) => ({ default: m.SignaturePad })),
);


import { PortalInvoiceTable } from './PortalInvoiceTable';

import { 
  Lock, 
  CheckCircle, 
  Building, 
  Download, 
  MessageSquare,
  FileCheck,
  Receipt,
  QrCode,
  Link,
  ArrowUpRight,
  Check
} from 'lucide-react';

interface ClientPortalProps {
  portalToken: string;
}

// Only these statuses can actually settle — cancelled/draft invoices must
// not render a payable UPI card (clients could pay dead invoices), and a
// pending_verification invoice already has a claim under review.
const PAYABLE_STATUSES = ['sent', 'viewed', 'partially_paid', 'overdue'];
// Card checkout is blocked while a UPI claim is pending; the edge function
// enforces the same list.
const CARD_PAYABLE_STATUSES = ['sent', 'viewed', 'partially_paid', 'overdue'];

export const ClientPortalTemplate: React.FC<ClientPortalProps> = ({ portalToken }) => {
  const addToast = useToastStore((state) => state.addToast);
  const {
    portalData,
    isLoading,
    refetch,
    signContract: executeSignContract,
    submitFeedback: executeSubmitFeedback,
    approveProposal: executeApproveProposal,
    downloadDeliverable,
    startCardPayment,
    error,
  } = useClientPortal(portalToken);

  const [activeTab, setActiveTab] = useState<'overview' | 'proposal' | 'contract' | 'invoices' | 'deliverables'>('overview');

  // Interactive states
  const [signing, setSigning] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [feedback, setFeedback] = useState('');
  const [payingWithCard, setPayingWithCard] = useState(false);
  const settlementRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Partial<Record<typeof activeTab, HTMLButtonElement | null>>>({});

  const PORTAL_TABS = ['overview', 'proposal', 'contract', 'invoices', 'deliverables'] as const;

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, currentIdx: number) => {
    let nextIdx = -1;
    if (e.key === 'ArrowRight') nextIdx = (currentIdx + 1) % PORTAL_TABS.length;
    else if (e.key === 'ArrowLeft') nextIdx = (currentIdx - 1 + PORTAL_TABS.length) % PORTAL_TABS.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = PORTAL_TABS.length - 1;
    if (nextIdx === -1) return;
    e.preventDefault();
    const nextTab = PORTAL_TABS[nextIdx]!;
    setActiveTab(nextTab);
    tabRefs.current[nextTab]?.focus();
  };

  // Stripe Checkout returns with ?payment=success|cancelled. The webhook
  // settles asynchronously, so refetch once after it lands.
  useEffect(() => {
    const payment = new URLSearchParams(window.location.search).get('payment');
    if (!payment) return undefined;
    window.history.replaceState({}, '', window.location.pathname + window.location.hash);

    if (payment === 'success') {
      addToast('success', 'Card payment received', 'We are confirming it with the bank; this invoice updates in a moment.');
      const timer = window.setTimeout(() => { void refetch(); }, 3000);
      return () => window.clearTimeout(timer);
    }
    if (payment === 'cancelled') {
      addToast('info', 'Card payment cancelled', 'No money was taken. You can try again or pay by UPI.');
    }
    return undefined;
  }, [addToast, refetch]);

  const project = portalData?.project || null;
  const settings = portalData?.settings || null;
  const proposal = portalData?.proposal || null;
  const contract = portalData?.contract || null;
  const brief = portalData?.brief || null;
  const invoices = portalData?.invoices || [];
  const deliverables = portalData?.deliverables || [];
  // Escrow: the edge function enforces this too; the UI just explains it.
  const hasUnpaidInvoices = invoices.some(inv => inv.status !== 'paid' && inv.status !== 'cancelled');

  const handleApproveProposal = async () => {
    try {
      await executeApproveProposal();
      addToast('success', 'Proposal Approved', 'Thank you! The project scope and pricing has been approved.');
      setActiveTab('contract');
    } catch (e: any) {
      addToast('error', 'Error approving proposal', e.message);
    }
  };

  const handleSubmitProposalFeedback = async () => {
    if (!feedback.trim()) return;
    try {
      await executeSubmitFeedback(feedback);
      addToast('info', 'Revision Requested', 'Feedback shared with freelancer.');
      setFeedback('');
    } catch (e: any) {
      addToast('error', 'Failed to submit feedback', e.message);
    }
  };

  const handleSignContract = async (signature: { name: string; image: string; type: 'drawn' | 'typed' }) => {
    try {
      setSigning(true);
      await executeSignContract({
        signatureName: signature.name,
        signatureImage: signature.image,
        signatureType: signature.type,
      });
      addToast('success', 'Agreement Signed & Executed', 'Contract signed via the portal. The freelancer has been notified.');
      setActiveTab('overview');
    } catch (e: any) {
      addToast('error', 'Failed to sign agreement', e.message);
    } finally {
      setSigning(false);
    }
  };



  const handleCardPayment = async (invoiceId: string) => {
    try {
      setPayingWithCard(true);
      const url = await startCardPayment(invoiceId);
      window.location.assign(url);
    } catch (e: any) {
      addToast('error', 'Card payment failed', e.message);
      setPayingWithCard(false);
    }
  };

  const handleDownloadDeliverable = async (name: string, fileUrl?: string | null) => {
    if (fileUrl) {
      if (hasUnpaidInvoices) {
        addToast('warning', 'Downloads locked', 'Deliverables release once every issued invoice is paid.');
        return;
      }
      if (fileUrl.startsWith('http://') || fileUrl.startsWith('https://')) {
        window.open(fileUrl, '_blank', 'noopener,noreferrer');
        return;
      }
      // Reserve the new tab synchronously during the user's click. Opening it
      // only after the signed-URL request resolves is blocked as a popup by
      // browsers that no longer consider the async continuation user-initiated.
      const downloadWindow = window.open('about:blank', '_blank');
      if (downloadWindow) downloadWindow.opener = null;
      try {
        const signedUrl = await downloadDeliverable(fileUrl);
        if (!downloadWindow || downloadWindow.closed) {
          addToast('error', 'Download blocked', 'Allow pop-ups for this site and try again.');
          return;
        }
        downloadWindow.location.replace(signedUrl);
      } catch (err: any) {
        downloadWindow?.close();
        addToast('error', 'Download failed', err.message);
      }
      return;
    }

    addToast(
      'warning',
      'Download unavailable',
      `${name} does not have a downloadable file attached yet.`
    );
  };

  if (isLoading) {
    return <ClientPortalSkeleton />;
  }

  if (error || !project) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background p-8 select-none">
        <Card className="p-8 text-center max-w-sm border-dashed">
          <div className="h-12 w-12 rounded-full bg-destructive/10 border border-destructive/20 flex items-center justify-center text-destructive mx-auto shadow-sm">
            <Lock className="h-5 w-5" />
          </div>
          <h2 className="text-small font-bold text-foreground mt-4 m-0">Link Expired or Invalid</h2>
          <p className="text-xs text-muted-foreground mt-2 leading-normal">
            This portal link has expired or is no longer valid. Ask your freelancer to share a fresh link.
          </p>
        </Card>
      </div>
    );
  }


  const proposalNeedsAction = proposal?.status === 'sent';
  const contractNeedsAction = contract?.status === 'sent';
  const payableInvoices = invoices.filter(inv => PAYABLE_STATUSES.includes(inv.status));
  const defaultCurrency = payableInvoices[0]?.currency || invoices[0]?.currency || 'INR';
  // Only sum invoices in the displayed currency: adding a USD balance to an
  // INR headline produces a nonsense total. Per-invoice cards below show
  // their own currency.
  const totalBalanceDue = payableInvoices
    .filter(inv => (inv.currency || 'INR') === defaultCurrency)
    .reduce((sum, inv) => sum + Number(inv.outstanding_balance ?? inv.total ?? 0), 0);

  const formatFileSize = (bytes: number): string => {
    if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
    if (bytes > 0) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
    return 'Attached File';
  };

  const nextAction = proposalNeedsAction
    ? { title: 'Proposal awaiting your approval', cta: 'Review Proposal', tab: 'proposal' as const }
    : contractNeedsAction
      ? { title: 'Service agreement ready to sign', cta: 'Review & Sign', tab: 'contract' as const }
      : payableInvoices.length > 0
        ? {
            title: `${payableInvoices.length} invoice${payableInvoices.length > 1 ? 's' : ''} awaiting payment (${formatCurrency(totalBalanceDue, defaultCurrency)})`,
            cta: 'Pay Invoice',
            tab: 'invoices' as const,
          }
        : null;

  return (
    <div className="flex flex-col gap-5 max-w-3xl mx-auto animate-slide-up">
      <header className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs">
        <div className="flex flex-wrap justify-between items-start gap-4">
          <div className="flex flex-col gap-1.5 min-w-0">
            <Badge variant="neutral" size="sm" className="w-fit">Client Portal</Badge>
            <h1 className="font-display text-[24px] sm:text-[28px] text-foreground font-semibold tracking-[-0.025em] leading-tight">{project.name}</h1>
            <p className="text-[13px] text-muted-foreground flex items-center gap-1.5 font-medium">
              {settings?.logo_url ? (
                <img src={StorageService.publicUrl('branding', settings.logo_url)} alt="" className="h-5 w-auto shrink-0" />
              ) : (
                <Building className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              )}
              <span>Workspace provided by <span className="text-foreground font-semibold">{settings?.company_name || 'Freelancer'}</span></span>
            </p>
          </div>
          <div className="shrink-0 select-none">
            <ProjectStatusBadge status={project.status} />
          </div>
        </div>

        {(invoices.length > 0 || deliverables.length > 0) && (
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-border-subtle pt-3 text-[12px]">
            <div>
              <span className="text-muted-foreground">Balance due: </span>
              <span className={`font-mono font-semibold tabular-amount ${totalBalanceDue > 0 ? 'text-foreground' : 'text-success'}`}>
                {formatCurrency(totalBalanceDue, defaultCurrency)}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground">Invoices: </span>
              <span className="font-semibold text-foreground">{invoices.length}</span>
            </div>
            <div>
              <span className="text-muted-foreground">Deliverables: </span>
              <span className="font-semibold text-foreground">
                {deliverables.length}
                {deliverables.length > 0 ? (hasUnpaidInvoices ? ' (locked)' : ' (ready)') : ''}
              </span>
            </div>
          </div>
        )}
      </header>

      {/* Tab Navigation */}
      <nav className="inline-flex w-full sm:w-max gap-1 overflow-x-auto p-1 rounded-xl bg-surface border border-border select-none" aria-label="Portal sections" role="tablist">
        {([
          { id: 'overview', label: 'Status' },
          { id: 'proposal', label: 'Proposal', dot: proposalNeedsAction },
          { id: 'contract', label: 'Contract', dot: contractNeedsAction },
          { id: 'invoices', label: 'Invoices', count: invoices.length, dot: payableInvoices.length > 0 },
          { id: 'deliverables', label: 'Deliverables', count: deliverables.length },
        ] as const).map((t, idx) => {
          const isActive = activeTab === t.id;
          return (
            <button
              key={t.id}
              ref={el => { tabRefs.current[t.id] = el; }}
              type="button"
              onClick={() => setActiveTab(t.id)}
              onKeyDown={e => handleTabKeyDown(e, idx)}
              role="tab"
              aria-selected={isActive}
              aria-controls={`panel-${t.id}`}
              id={`tab-${t.id}`}
              tabIndex={isActive ? 0 : -1}
              className={`inline-flex items-center gap-1.5 min-h-9 px-2.5 sm:px-3.5 py-1.5 text-[12px] sm:text-[13px] font-medium rounded-lg shrink-0 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer ${
                isActive
                  ? 'bg-card text-foreground font-semibold border border-border/80 shadow-xs'
                  : 'text-muted-foreground hover:text-foreground border border-transparent'
              }`}
            >
              <span>{t.label}</span>
              {'count' in t && t.count > 0 && (
                <span className={`font-mono text-[10.5px] px-1.5 py-0.2 rounded-full ${isActive ? 'bg-surface text-foreground' : 'bg-card/80 text-muted-foreground'}`}>
                  {t.count}
                </span>
              )}
              {'dot' in t && t.dot && (
                <span className="h-1.5 w-1.5 rounded-full bg-primary shrink-0" aria-label="Action needed" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Panel contents */}
      <div className="flex flex-col gap-5">
        
        {/* Overview Panel */}
        {activeTab === 'overview' && (
          <Card role="tabpanel" id="panel-overview" aria-labelledby="tab-overview" className="flex flex-col gap-5 p-5 sm:p-6">
            {nextAction && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/25 bg-primary-subtle/55 px-4 py-3">
                <span className="text-[12.5px] font-semibold text-foreground">{nextAction.title}</span>
                <Button variant="primary" size="sm" onClick={() => setActiveTab(nextAction.tab)}>
                  {nextAction.cta}
                </Button>
              </div>
            )}

            <div className="flex flex-col gap-4">
              <h2 className="text-[14px] font-semibold text-foreground pb-3 border-b border-border-subtle flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
                <span>Project Progress</span>
              </h2>
              
              <div className="flex flex-col">
                {[
                  { title: 'Project Brief Outline', desc: 'Alignment on core specifications', done: !!brief, tab: 'overview' as const },
                  { title: 'Proposal Approved', desc: 'Scope, execution timeline, and pricing agreement', done: proposal ? proposal.status === 'approved' : ['approved', 'contract_signed', 'advance_paid', 'in_progress', 'delivered', 'invoice_sent', 'paid', 'completed', 'archived'].includes(project.status), tab: 'proposal' as const },
                  { title: 'Contract Signed', desc: 'Identity verification & acceptance trail', done: contract ? contract.status === 'signed' : ['contract_signed', 'advance_paid', 'in_progress', 'delivered', 'invoice_sent', 'paid', 'completed', 'archived'].includes(project.status), tab: 'contract' as const },
                  { title: 'Project Deliverables', desc: 'Inspect work deliverables and file assets', done: deliverables.length > 0 || ['delivered', 'invoice_sent', 'paid', 'completed', 'archived'].includes(project.status), tab: 'deliverables' as const },
                  { title: 'Invoices Settled', desc: 'GST compliant invoices and direct UPI payments', done: project.status === 'paid' || (invoices.length > 0 && invoices.every(inv => inv.status === 'paid' || inv.status === 'cancelled')), tab: 'invoices' as const },
                ].map((s, index) => (
                  <div key={index} className="flex items-stretch gap-3.5">
                    <div className="flex flex-col items-center shrink-0 select-none">
                      <div className={`h-7 w-7 shrink-0 rounded-full border-2 flex items-center justify-center text-[11.5px] font-semibold ${s.done ? 'border-success bg-success-subtle text-success' : 'border-border text-muted-foreground bg-surface'}`}>
                        {s.done ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : index + 1}
                      </div>
                      {index < 4 && <div className={`w-0.5 flex-1 min-h-6 ${s.done ? 'bg-success' : 'bg-border'}`} />}
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab(s.tab)}
                      className={`group flex flex-col gap-0.5 text-left cursor-pointer pt-0.5 ${index < 4 ? 'pb-5' : 'pb-0.5'}`}
                    >
                      <span className={`text-[13px] font-semibold transition-colors group-hover:text-primary ${s.done ? 'text-muted-foreground' : 'text-foreground'}`}>
                        {s.title}
                      </span>
                      <span className="text-[12px] text-muted-foreground leading-snug">{s.desc}</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {brief && (
              <div className="flex flex-col gap-3 rounded-xl border border-border-subtle bg-surface/45 p-4 sm:p-5">
                <h3 className="text-[13px] font-semibold text-foreground">Project Brief</h3>
                {brief.description && (
                  <p className="text-[13px] text-foreground whitespace-pre-wrap leading-relaxed">{brief.description}</p>
                )}
                {brief.goals && brief.goals.trim() !== (brief.description || '').trim() && (
                  <div className="flex flex-col gap-1 pt-1">
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Goals</span>
                    <p className="text-[13px] text-foreground whitespace-pre-wrap leading-relaxed">{brief.goals}</p>
                  </div>
                )}
                {(brief.budget != null || brief.deadline) && (
                  <div className="flex flex-wrap gap-x-6 gap-y-2 border-t border-border-subtle pt-3 text-[12.5px] text-muted-foreground">
                    {brief.budget != null && (
                      <span>Budget: <span className="text-foreground font-semibold font-mono tabular-amount">{formatCurrency(brief.budget, defaultCurrency)}</span></span>
                    )}
                    {brief.deadline && (
                      <span>Deadline: <span className="text-foreground font-semibold">{formatIndianDate(brief.deadline)}</span></span>
                    )}
                  </div>
                )}
                {brief.references && (
                  <div className="flex flex-col gap-1 border-t border-border-subtle pt-3">
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">References</span>
                    <p className="text-[12.5px] text-foreground whitespace-pre-wrap leading-relaxed">{brief.references}</p>
                  </div>
                )}
              </div>
            )}
          </Card>
        )}

        {/* Proposal Panel */}
        {activeTab === 'proposal' && (
          <Card role="tabpanel" id="panel-proposal" aria-labelledby="tab-proposal" className="flex flex-col gap-5 p-5 sm:p-6">
            <h2 className="text-[14px] font-semibold text-foreground pb-3 border-b border-border-subtle flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
              <span>Project Outline &amp; Scope</span>
            </h2>
            
            {proposal ? (
              <div className="flex flex-col gap-5">
                <div className="flex flex-col gap-4 border border-border p-4 sm:p-5 rounded-xl bg-surface/50">
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Project Value</span>
                    <p className="text-xl font-bold text-foreground font-mono tabular-amount">{formatCurrency(proposal.pricing || 0, defaultCurrency)}</p>
                  </div>
                  {proposal.introduction && (
                    <p className="text-[13px] text-foreground whitespace-pre-wrap leading-relaxed">{proposal.introduction}</p>
                  )}
                  {proposal.scope && (
                    <div className="flex flex-col gap-1">
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Scope &amp; Features</span>
                      <p className="text-[13px] text-foreground whitespace-pre-wrap leading-relaxed font-sans">{proposal.scope}</p>
                    </div>
                  )}
                  {proposal.timeline && (
                    <div className="flex flex-col gap-1">
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Timeline</span>
                      <p className="text-[13px] text-foreground font-medium">{proposal.timeline}</p>
                    </div>
                  )}
                  {proposal.terms && (
                    <div className="flex flex-col gap-1">
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Revision Guidelines &amp; Terms</span>
                      <p className="text-[13px] text-foreground whitespace-pre-wrap leading-relaxed">{proposal.terms}</p>
                    </div>
                  )}
                </div>

                {proposal.status === 'sent' && (
                  <div className="flex flex-col gap-4 border-t border-border pt-4">
                    <Button variant="primary" className="w-full" onClick={handleApproveProposal}>
                      Approve Proposal
                    </Button>
                    <div className="flex flex-col gap-2">
                      <Textarea
                        label="Revision Request Notes"
                        placeholder="Detail any alterations or feedback regarding price or scope..."
                        value={feedback}
                        onChange={e => setFeedback(e.target.value)}
                      />
                      <Button variant="outline" size="sm" className="w-fit" onClick={handleSubmitProposalFeedback} disabled={!feedback.trim()}>
                        Submit Revision Request
                      </Button>
                    </div>
                  </div>
                )}

                {proposal.status === 'approved' && (
                  <AlertBanner variant="success" title="Scope Approved" message="Proposal has been approved. Please select the Contract tab to execute the agreement." />
                )}
              </div>
            ) : (
              <p className="text-[13px] text-muted-foreground bg-surface/30 p-5 border border-dashed border-border rounded-xl text-center">No proposal details shared yet by the freelancer.</p>
            )}
          </Card>
        )}

        {/* Contract Panel */}
        {activeTab === 'contract' && (
          <Card role="tabpanel" id="panel-contract" aria-labelledby="tab-contract" className="flex flex-col gap-5 p-5 sm:p-6">
            <h2 className="text-[14px] font-semibold text-foreground pb-3 border-b border-border-subtle flex items-center gap-2">
              <FileCheck className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
              <span>Service Agreement</span>
            </h2>

            {contract ? (
              <div className="flex flex-col gap-5">
                  <div className="flex flex-col gap-4 text-[13px] font-sans leading-[1.65] text-foreground">
                    {contract.introduction && (
                      <div className="flex flex-col gap-1.5">
                        <span className="font-semibold border-b border-border-subtle pb-1 text-[11px] uppercase tracking-wide text-muted-foreground">1. Introduction &amp; Scope</span>
                        <p className="whitespace-pre-wrap">{contract.introduction}</p>
                      </div>
                    )}
                    {contract.payment_schedule && (
                      <div className="flex flex-col gap-1.5">
                        <span className="font-semibold border-b border-border-subtle pb-1 text-[11px] uppercase tracking-wide text-muted-foreground">2. Payment Milestones &amp; Schedule</span>
                        <p className="whitespace-pre-wrap">{contract.payment_schedule}</p>
                      </div>
                    )}
                    {contract.terms && (
                      <div className="flex flex-col gap-1.5">
                        <span className="font-semibold border-b border-border-subtle pb-1 text-[11px] uppercase tracking-wide text-muted-foreground">3. Terms &amp; Conditions</span>
                        <p className="whitespace-pre-wrap">{contract.terms}</p>
                      </div>
                    )}
                  </div>

                {contract.status === 'sent' && (
                  <div className="border-t border-border pt-4">
                    <Suspense fallback={null}>
                      <SignaturePad
                        initialName={portalData?.client?.name || ''}
                        onSign={handleSignContract}
                        isSubmitting={signing}
                      />
                    </Suspense>
                  </div>
                )}

                {contract.status === 'signed' && (
                  <AlertBanner variant="success" title="Contract Executed" message="Both parties have signed this project services agreement." />
                )}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground m-0 bg-surface/30 p-4 border border-dashed rounded-xl text-center">No contract agreement prepared yet by the freelancer.</p>
            )}
          </Card>
        )}

        {/* Invoices Panel */}
        {activeTab === 'invoices' && (
          <div role="tabpanel" id="panel-invoices" aria-labelledby="tab-invoices" className="flex flex-col gap-5">
            
            {/* Invoice list */}
            <Card className="flex flex-col gap-4 p-5 sm:p-6">
              <h2 className="text-[14px] font-semibold text-foreground pb-3 border-b border-border-subtle flex items-center gap-2">
                <Receipt className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
                <span>Invoices</span>
              </h2>
              
              {invoices.length === 0 ? (
                <p className="text-[13px] text-muted-foreground bg-surface/30 p-5 border border-dashed border-border rounded-xl text-center">No invoices issued for this project workspace yet.</p>
              ) : (
                <PortalInvoiceTable
                  invoices={invoices}
                  upiId={settings?.upi_id}
                  payeeName={settings?.company_name}
                  selectedId={selectedInvoice?.id}
                  onSelect={inv => {
                    setSelectedInvoice(inv);
                    window.requestAnimationFrame(() => {
                      settlementRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                    });
                  }}
                />
              )}
            </Card>

            {/* Pay selected invoice form */}
            {selectedInvoice && (() => {
              const invCurrency = selectedInvoice.currency || 'INR';
              const invTds = Number(selectedInvoice.tds_amount ?? 0);
              const invNet = Number(selectedInvoice.net_receivable ?? selectedInvoice.total ?? 0);
              const invBalance = Number(selectedInvoice.outstanding_balance ?? selectedInvoice.total ?? 0);
              return (
              <div ref={settlementRef} className="scroll-mt-20">
              <Card className="flex flex-col gap-5 p-5 sm:p-6 border-primary/25 bg-card shadow-sm">
                <div className="flex flex-wrap justify-between items-center gap-3 border-b border-border-subtle pb-3.5">
                  <h3 className="font-display text-[14.5px] font-semibold text-foreground m-0 flex items-center gap-2">
                    <QrCode className="h-4 w-4 text-primary" />
                    <span>Invoice Details ({selectedInvoice.invoice_number})</span>
                  </h3>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => window.open(`/portal/${portalToken}/invoice/${selectedInvoice.id}/print`, '_blank', 'noopener,noreferrer')} icon={<Download className="h-3.5 w-3.5" />}>
                      Print PDF
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => setSelectedInvoice(null)}>Close</Button>
                  </div>
                </div>

                <div className="rounded-xl border border-border-subtle bg-surface/55 p-4 space-y-2 text-[12.5px]">
                  <div className="flex justify-between text-muted-foreground">
                    <span>Subtotal Base Value</span>
                    <span className="font-mono tabular-amount text-foreground">{formatCurrency(selectedInvoice.subtotal ?? 0, invCurrency)}</span>
                  </div>
                  {selectedInvoice.is_interstate ? (
                    <div className="flex justify-between text-muted-foreground">
                      <span>IGST Tax Value</span>
                      <span className="font-mono tabular-amount text-foreground">{formatCurrency(selectedInvoice.igst ?? 0, invCurrency)}</span>
                    </div>
                  ) : (
                    <>
                      <div className="flex justify-between text-muted-foreground">
                        <span>CGST Tax Value</span>
                        <span className="font-mono tabular-amount text-foreground">{formatCurrency(selectedInvoice.cgst ?? 0, invCurrency)}</span>
                      </div>
                      <div className="flex justify-between text-muted-foreground">
                        <span>SGST Tax Value</span>
                        <span className="font-mono tabular-amount text-foreground">{formatCurrency(selectedInvoice.sgst ?? 0, invCurrency)}</span>
                      </div>
                    </>
                  )}
                  <div className="flex justify-between text-small font-bold border-t border-border pt-2 text-foreground">
                    <span>Total Invoiced</span>
                    <span className="font-mono tabular-amount">{formatCurrency(selectedInvoice.total, invCurrency)}</span>
                  </div>
                  {invTds > 0 && (
                    <>
                      <div className="flex justify-between text-warning text-[12px]">
                        <span>TDS ({selectedInvoice.tds_section || 'applicable'} @ {selectedInvoice.tds_rate ?? 0}%)</span>
                        <span className="font-mono tabular-amount">-{formatCurrency(invTds, invCurrency)}</span>
                      </div>
                      <div className="flex justify-between text-small font-bold border-t border-border-subtle pt-1.5 text-success">
                        <span>Net Receivable</span>
                        <span className="font-mono tabular-amount">{formatCurrency(invNet, invCurrency)}</span>
                      </div>
                    </>
                  )}
                </div>

                {PAYABLE_STATUSES.includes(selectedInvoice.status) ? (
                  <div className="space-y-4">
                    {settings?.upi_id ? (
                      <Suspense fallback={null}>
                        <UPIPaymentCard
                          invoiceId={selectedInvoice.id}
                          invoiceNumber={selectedInvoice.invoice_number}
                          amount={invBalance}
                          currency={invCurrency}
                          payeeVpa={settings.upi_id}
                          payeeName={settings?.company_name || 'Freelancer'}
                          portalToken={portalToken}
                          onPaymentSubmitted={() => {
                            setSelectedInvoice(null);
                          }}
                          addToast={addToast}
                        />
                      </Suspense>
                    ) : (
                      <p className="text-xs text-muted-foreground m-0">UPI payment details haven't been added yet. Use the bank details on the printable PDF or contact the freelancer.</p>
                    )}

                    {env.VITE_STRIPE_ENABLED && CARD_PAYABLE_STATUSES.includes(selectedInvoice.status) && invCurrency === 'INR' && (
                      <Button
                        variant="outline"
                        className="w-full"
                        loading={payingWithCard}
                        onClick={() => handleCardPayment(selectedInvoice.id)}
                      >
                        Pay {formatCurrency(invBalance, invCurrency)} by card
                      </Button>
                    )}
                  </div>
                ) : selectedInvoice.status === 'paid' ? (
                  <AlertBanner variant="success" title="Invoice Paid" message="This invoice payment has been verified and marked as fully paid." />
                ) : selectedInvoice.status === 'pending_verification' ? (
                  <AlertBanner variant="warning" title="Payment under verification" message="We have your payment claim. Please do not pay again — the freelancer is verifying it." />
                ) : (
                  <p className="text-xs text-muted-foreground m-0">This invoice is not payable.</p>
                )}
              </Card>
              </div>
              );
            })()}

          </div>
        )}

        {/* Deliverables Panel */}
        {activeTab === 'deliverables' && (
          <Card role="tabpanel" id="panel-deliverables" aria-labelledby="tab-deliverables" className="flex flex-col gap-5 p-5 sm:p-6">
            <h2 className="text-[14px] font-semibold text-foreground pb-3 border-b border-border-subtle flex items-center gap-2">
              <Download className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
              <span>Project Deliverables</span>
            </h2>
            
            {deliverables.length === 0 ? (
              <p className="text-[13px] text-muted-foreground bg-surface/30 p-5 border border-dashed border-border rounded-xl text-center">No deliverables shared yet by the freelancer.</p>
            ) : (
              <div className="flex flex-col gap-3">
                {hasUnpaidInvoices && (
                  <AlertBanner
                    variant="warning"
                    title="Downloads locked"
                    message="Deliverables release once every issued invoice is paid."
                  />
                )}
                {deliverables.map(deliv => (
                  <div key={deliv.id} className="flex justify-between items-center gap-3 p-3.5 border border-border bg-card hover:bg-surface/30 rounded-xl transition-colors">
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <p className="text-[13px] font-semibold text-foreground truncate flex items-center gap-1.5">
                        {deliv.file_type === 'link' && <Link className="h-3.5 w-3.5 text-muted-foreground shrink-0" />}
                        <span className="truncate">{deliv.name}</span>
                      </p>
                      <p className="text-[11.5px] text-muted-foreground">
                        {deliv.file_type === 'link'
                          ? 'External Cloud Resource'
                          : formatFileSize(deliv.file_size || 0)}
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDownloadDeliverable(deliv.name, deliv.file_url)}
                      disabled={hasUnpaidInvoices}
                      icon={deliv.file_type === 'link' ? <ArrowUpRight className="h-3.5 w-3.5" /> : <Download className="h-3.5 w-3.5" />}
                    >
                      {deliv.file_type === 'link' ? 'Open Link' : 'Download'}
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        )}

        <p className="text-center text-[11px] text-muted-foreground pt-2 m-0">
          Powered by <a href="https://ujrat.ninety5.in" target="_blank" rel="noreferrer" className="font-medium text-primary hover:underline">Ujrat</a> — free for freelancers
        </p>

      </div>
    </div>
  );
};
