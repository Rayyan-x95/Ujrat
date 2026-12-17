import React, { Suspense, lazy, useEffect, useState } from 'react';
import { Button } from '@/shared/ui/Button';
import { Badge, ProjectStatusBadge } from '@/shared/ui/Badge';
import { Card } from '@/shared/ui/Card';
import { Textarea } from '@/shared/ui/Input';
import { AlertBanner, ClientPortalSkeleton } from '@/shared/ui/Feedback';
import { useClientPortal } from '@/features/portal';
import type { Invoice } from '@/shared/types';
import { formatCurrency } from '@/shared/utils/currency';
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
          <h2 className="text-small font-bold text-foreground mt-4 m-0">Security Token Invalid</h2>
          <p className="text-xs text-muted-foreground mt-2 leading-normal">
            This secure workspace link has expired or the security token is incorrect. Contact the freelancer for a new passwordless portal link.
          </p>
        </Card>
      </div>
    );
  }


  return (
    <div className="space-y-6 max-w-3xl mx-auto animate-slide-up">
      <header className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-3">
        <div className="flex flex-wrap justify-between items-start gap-4">
          <div className="space-y-1.5 min-w-0">
            <Badge variant="neutral" size="sm">Client Portal</Badge>
            <h1 className="font-serif text-[28px] sm:text-[34px] text-foreground font-normal tracking-[-0.04em] m-0">{project.name}</h1>
            <p className="text-[13px] text-muted-foreground m-0 flex items-center gap-1.5 font-medium">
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
      </header>

      {/* Tab Navigation */}
      <nav className="inline-flex w-full sm:w-max gap-1 overflow-x-auto p-1 rounded-xl bg-surface border border-border select-none" aria-label="Portal sections" role="tablist">
        {([
          { id: 'overview', label: 'Status' },
          { id: 'proposal', label: 'Proposal' },
          { id: 'contract', label: 'Contract' },
          { id: 'invoices', label: 'Invoices' },
          { id: 'deliverables', label: 'Deliverables' },
        ] as const).map(t => {
          const isActive = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              role="tab"
              aria-selected={isActive}
              aria-controls={`panel-${t.id}`}
              id={`tab-${t.id}`}
              tabIndex={isActive ? 0 : -1}
              className={`px-3.5 py-1.5 text-[13px] font-medium rounded-lg shrink-0 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer ${
                isActive
                  ? 'bg-card text-foreground font-semibold border border-border/80 shadow-xs'
                  : 'text-muted-foreground hover:text-foreground border border-transparent'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </nav>

      {/* Panel contents */}
      <div className="space-y-6">
        
        {/* Overview Panel */}
        {activeTab === 'overview' && (
          <Card role="tabpanel" id="panel-overview" aria-labelledby="tab-overview" className="p-5.5 space-y-6">
            <h2 className="text-small font-bold text-foreground m-0 flex items-center gap-1.5 select-none">
              <CheckCircle className="h-4.5 w-4.5 text-muted-foreground" />
              <span>Project Workflow progression</span>
            </h2>
            
            <div className="space-y-4">
              {[
                { title: 'Project Brief Outline', desc: 'Alignment on core specifications', done: !!brief },
                { title: 'Proposal Approved', desc: 'Scope, execution timeline, and pricing agreement', done: ['approved', 'contract_signed', 'advance_paid', 'in_progress', 'delivered', 'invoice_sent', 'paid', 'completed', 'archived'].includes(project.status) },
                { title: 'Contract Signed', desc: 'Identity verification & legal execution', done: ['contract_signed', 'advance_paid', 'in_progress', 'delivered', 'invoice_sent', 'paid', 'completed', 'archived'].includes(project.status) },
                { title: 'Project Output Review', desc: 'Inspect work deliverables and file assets', done: ['delivered', 'invoice_sent', 'paid', 'completed', 'archived'].includes(project.status) },
                { title: 'Milestone Settled', desc: 'GST compliant invoices payments and closing', done: project.status === 'paid' || invoices.some(inv => inv.status === 'paid') },
              ].map((s, index) => (
                <div key={index} className="flex gap-4">
                  <div className="flex flex-col items-center shrink-0 select-none">
                    <div className={`h-6.5 w-6.5 rounded-full border-2 flex items-center justify-center text-small font-semibold ${s.done ? 'border-success bg-success-foreground/10 text-success' : 'border-border text-muted-foreground bg-surface'}`}>
                      {s.done ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : index + 1}
                    </div>
                    {index < 4 && <div className={`w-0.5 h-10 ${s.done ? 'bg-success' : 'bg-border'}`} />}
                  </div>
                  <div className="pt-0.5">
                    <p className={`text-xs font-semibold m-0 ${s.done ? 'text-muted-foreground' : 'text-foreground'}`}>
                      {s.title}
                    </p>
                    <p className="text-[11px] text-muted-foreground m-0 mt-0.5 leading-normal">{s.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            {brief && (
              <div className="border-t border-border-subtle pt-4 space-y-3">
                <h3 className="text-small font-bold text-foreground m-0">Project Brief</h3>
                {brief.description && (
                  <p className="text-xs text-foreground whitespace-pre-wrap leading-relaxed m-0">{brief.description}</p>
                )}
                {brief.goals && (
                  <div>
                    <p className="text-[11px] font-semibold text-muted-foreground m-0">Goals</p>
                    <p className="text-xs text-foreground whitespace-pre-wrap leading-relaxed mt-1 m-0">{brief.goals}</p>
                  </div>
                )}
                <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-muted-foreground">
                  {brief.budget != null && <span>Budget: <span className="text-foreground font-medium">{formatCurrency(brief.budget)}</span></span>}
                  {brief.deadline && <span>Deadline: <span className="text-foreground font-medium">{brief.deadline}</span></span>}
                </div>
                {brief.references && (
                  <div>
                    <p className="text-[11px] font-semibold text-muted-foreground m-0">References</p>
                    <p className="text-xs text-foreground whitespace-pre-wrap leading-relaxed mt-1 m-0">{brief.references}</p>
                  </div>
                )}
              </div>
            )}
          </Card>
        )}

        {/* Proposal Panel */}
        {activeTab === 'proposal' && (
          <Card role="tabpanel" id="panel-proposal" aria-labelledby="tab-proposal" className="p-5.5 space-y-6">
            <h2 className="text-small font-bold text-foreground m-0 flex items-center gap-1.5 select-none">
              <MessageSquare className="h-4.5 w-4.5 text-muted-foreground" />
              <span>Project Outline & Scope</span>
            </h2>
            
            {proposal ? (
              <div className="space-y-5">
                <div className="border border-border p-4.5 rounded-xl space-y-4 bg-surface/50">
                  <div>
                    <span className="text-[11px] font-semibold text-muted-foreground block select-none">Project Value</span>
                    <p className="text-xl font-bold text-foreground mt-0.5 m-0 font-mono">{formatCurrency(proposal.pricing || 0)}</p>
                  </div>
                  {proposal.introduction && (
                    <p className="text-xs text-foreground whitespace-pre-wrap leading-relaxed m-0">{proposal.introduction}</p>
                  )}
                  {proposal.scope && (
                    <div>
                      <span className="text-[11px] font-semibold text-muted-foreground block select-none">Scope & Features</span>
                      <p className="text-xs text-foreground mt-1 whitespace-pre-wrap leading-relaxed m-0 font-sans">{proposal.scope}</p>
                    </div>
                  )}
                  {proposal.timeline && (
                    <div>
                      <span className="text-[11px] font-semibold text-muted-foreground block select-none">Timeline</span>
                      <p className="text-xs text-foreground mt-1 m-0 font-medium">{proposal.timeline}</p>
                    </div>
                  )}
                  {proposal.terms && (
                    <div>
                      <span className="text-[11px] font-semibold text-muted-foreground block select-none">Revision Guidelines & Terms</span>
                      <p className="text-xs text-foreground mt-1 whitespace-pre-wrap leading-relaxed m-0">{proposal.terms}</p>
                    </div>
                  )}
                </div>

                {proposal.status === 'sent' && (
                  <div className="flex flex-col gap-4 border-t border-border pt-4">
                    <Button variant="primary" className="w-full" onClick={handleApproveProposal}>
                      Approve Proposal
                    </Button>
                    <div className="space-y-2">
                      <Textarea
                        label="Revision Request Notes"
                        placeholder="Detail any alterations or feedback regarding price or scope..."
                        value={feedback}
                        onChange={e => setFeedback(e.target.value)}
                      />
                      <Button variant="outline" size="sm" onClick={handleSubmitProposalFeedback} disabled={!feedback.trim()}>
                        Submit Revisions request
                      </Button>
                    </div>
                  </div>
                )}

                {proposal.status === 'approved' && (
                  <AlertBanner variant="success" title="Scope Approved" message="Proposal has been approved. Please select the Contract tab to execute the agreement." />
                )}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground m-0 bg-surface/30 p-4 border border-dashed rounded-xl text-center">No proposal details shared yet by the freelancer.</p>
            )}
          </Card>
        )}

        {/* Contract Panel */}
        {activeTab === 'contract' && (
          <Card role="tabpanel" id="panel-contract" aria-labelledby="tab-contract" className="p-5.5 space-y-6">
            <h2 className="text-small font-bold text-foreground m-0 flex items-center gap-1.5 select-none">
              <FileCheck className="h-4.5 w-4.5 text-muted-foreground" />
              <span>Project Service Contract Agreement</span>
            </h2>

            {contract ? (
              <div className="space-y-4">
                  <div className="space-y-4 text-xs font-mono leading-relaxed text-foreground select-text">
                    {contract.introduction && (
                      <div className="space-y-1">
                        <span className="font-bold block border-b border-border/40 pb-0.5 text-[11px] text-muted-foreground">1. Introduction & Scope</span>
                        <p className="m-0 whitespace-pre-wrap">{contract.introduction}</p>
                      </div>
                    )}
                    {contract.payment_schedule && (
                      <div className="space-y-1 mt-4">
                        <span className="font-bold block border-b border-border/40 pb-0.5 text-[11px] text-muted-foreground">2. Payment Milestones & Schedule</span>
                        <p className="m-0 whitespace-pre-wrap">{contract.payment_schedule}</p>
                      </div>
                    )}
                    {contract.terms && (
                      <div className="space-y-1 mt-4">
                        <span className="font-bold block border-b border-border/40 pb-0.5 text-[11px] text-muted-foreground">3. Terms & Conditions</span>
                        <p className="m-0 whitespace-pre-wrap">{contract.terms}</p>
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
          <div role="tabpanel" id="panel-invoices" aria-labelledby="tab-invoices" className="space-y-6">
            
            {/* Invoice list */}
            <Card className="p-5.5 space-y-4">
              <h2 className="text-small font-bold text-foreground m-0 flex items-center gap-1.5 select-none">
                <Receipt className="h-4.5 w-4.5 text-muted-foreground" />
                <span>GST Compliance Invoices</span>
              </h2>
              
              {invoices.length === 0 ? (
                <p className="text-xs text-muted-foreground m-0 bg-surface/30 p-4 border border-dashed rounded-xl text-center">No invoices issued for this project workspace yet.</p>
              ) : (
                <PortalInvoiceTable
                  invoices={invoices}
                  upiId={settings?.upi_id}
                  payeeName={settings?.company_name}
                  selectedId={selectedInvoice?.id}
                  onSelect={setSelectedInvoice}
                />
              )}
            </Card>

            {/* Pay selected invoice form */}
            {selectedInvoice && (
              <Card className="p-5 sm:p-6 space-y-5 border-primary/25 bg-card shadow-sm">
                <div className="flex flex-wrap justify-between items-center gap-3 border-b border-border-subtle pb-3.5">
                  <h3 className="font-display text-[14.5px] font-semibold text-foreground m-0 flex items-center gap-2">
                    <QrCode className="h-4 w-4 text-primary" />
                    <span>Settle Payout ({selectedInvoice.invoice_number})</span>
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
                    <span className="font-mono tabular-amount text-foreground">₹{(selectedInvoice.subtotal ?? 0).toFixed(2)}</span>
                  </div>
                  {selectedInvoice.is_interstate ? (
                    <div className="flex justify-between text-muted-foreground">
                      <span>IGST Tax Value</span>
                      <span className="font-mono">₹{(selectedInvoice.igst ?? 0).toFixed(2)}</span>
                    </div>
                  ) : (
                    <>
                      <div className="flex justify-between text-muted-foreground">
                        <span>CGST Tax Value</span>
                        <span className="font-mono">₹{(selectedInvoice.cgst ?? 0).toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between text-muted-foreground">
                        <span>SGST Tax Value</span>
                        <span className="font-mono">₹{(selectedInvoice.sgst ?? 0).toFixed(2)}</span>
                      </div>
                    </>
                  )}
                  <div className="flex justify-between text-small font-bold border-t border-border pt-2 text-foreground">
                    <span>Total Invoiced</span>
                    <span className="font-mono">{formatCurrency(selectedInvoice.total)}</span>
                  </div>
                </div>

                {PAYABLE_STATUSES.includes(selectedInvoice.status) ? (
                  <div className="space-y-4">
                    {settings?.upi_id ? (
                      <Suspense fallback={null}>
                        <UPIPaymentCard
                          invoiceId={selectedInvoice.id}
                          invoiceNumber={selectedInvoice.invoice_number}
                          amount={selectedInvoice.outstanding_balance ?? selectedInvoice.total}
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
                      <p className="text-xs text-muted-foreground m-0">UPI configuration VPA is not configured for this freelancer account.</p>
                    )}

                    {env.VITE_STRIPE_ENABLED && CARD_PAYABLE_STATUSES.includes(selectedInvoice.status) && (selectedInvoice.currency || 'INR') === 'INR' && (
                      <Button
                        variant="outline"
                        className="w-full"
                        loading={payingWithCard}
                        onClick={() => handleCardPayment(selectedInvoice.id)}
                      >
                        Pay {formatCurrency(selectedInvoice.outstanding_balance ?? selectedInvoice.total)} by card
                      </Button>
                    )}
                  </div>
                ) : selectedInvoice.status === 'paid' ? (
                  <AlertBanner variant="success" title="Milestone Settled" message="This invoice reference has been verified and marked as fully paid." />
                ) : selectedInvoice.status === 'pending_verification' ? (
                  <AlertBanner variant="warning" title="Payment under verification" message="We have your payment claim. Please do not pay again — the freelancer is verifying it." />
                ) : (
                  <p className="text-xs text-muted-foreground m-0">This invoice is not payable.</p>
                )}
              </Card>
            )}

          </div>
        )}

        {/* Deliverables Panel */}
        {activeTab === 'deliverables' && (
          <Card role="tabpanel" id="panel-deliverables" aria-labelledby="tab-deliverables" className="p-5.5 space-y-6">
            <h2 className="text-small font-bold text-foreground m-0 flex items-center gap-1.5 select-none">
              <Download className="h-4.5 w-4.5 text-muted-foreground" />
              <span>Inspected Project Deliverables</span>
            </h2>
            
            {deliverables.length === 0 ? (
              <p className="text-xs text-muted-foreground m-0 bg-surface/30 p-4 border border-dashed rounded-xl text-center">No deliverables shared yet by the freelancer.</p>
            ) : (
              <div className="space-y-2">
                {hasUnpaidInvoices && (
                  <AlertBanner
                    variant="warning"
                    title="Downloads locked"
                    message="Deliverables release once every issued invoice is paid."
                  />
                )}
                {deliverables.map(deliv => (
                  <div key={deliv.id} className="flex justify-between items-center p-3.5 border border-border bg-card hover:bg-surface/30 rounded-xl transition-colors">
                    <div className="min-w-0 pr-2">
                      <p className="text-xs font-semibold text-foreground truncate m-0 flex items-center gap-1.5">
                        {deliv.file_type === 'link' && <Link className="h-3.5 w-3.5 text-muted-foreground shrink-0" />}
                        <span>{deliv.name}</span>
                      </p>
                      <p className="text-[11px] text-muted-foreground mt-0.5 m-0">
                        {deliv.file_type === 'link' 
                          ? 'External Cloud Resource' 
                          : (deliv.file_size || 0) > 0 ? `${(deliv.file_size! / 1024 / 1024).toFixed(2)} MB` : 'Attached File'}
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
