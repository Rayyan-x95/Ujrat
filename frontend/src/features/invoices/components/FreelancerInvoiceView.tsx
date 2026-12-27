import React, { useCallback, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  Mail,
  MessageSquareShare,
  Pencil,
  Printer,
  Trash2,
  X,
} from 'lucide-react';
import { InvoiceService } from '../services/InvoiceService';
import { ProjectService } from '@/features/projects/services/ProjectService';
import { PaymentService } from '@/features/payments/services/PaymentService';
import { useWorkspaceSettings } from '@/features/settings';
import { Button } from '@/shared/ui/Button';
import { Card } from '@/shared/ui/Card';
import { Badge, InvoiceStatusBadge } from '@/shared/ui/Badge';
import { LoadErrorCard, Spinner } from '@/shared/ui/Feedback';
import { unwrapResult } from '@/shared/utils/result';
import { formatCurrency } from '@/shared/utils/currency';
import { formatIndianDate } from '@/shared/utils/date';
import { generateInvoiceWhatsAppUrl } from '@/shared/utils/whatsappShare';
import { track } from '@/shared/lib/analytics';
import type { Invoice, InvoiceWithItems } from '@/shared/types';
import { TaxInvoiceSheet } from './InvoicePrintView';
import {
  DeleteInvoiceDialog,
  EditInvoiceDialog,
  RejectPaymentDialog,
  VerifyPaymentDialog,
  VoidInvoiceDialog,
  type EditItem,
  type PendingAttempt,
} from './InvoiceDialogs';

interface FreelancerInvoiceViewProps {
  workspaceId: string;
  profileId: string;
  invoiceId: string;
  addToast: (type: 'success' | 'info' | 'warning' | 'error', message: string, desc?: string) => void;
}

interface InvoiceRouteState {
  from?: 'project' | 'invoices';
  projectId?: string;
}

async function copyText(text: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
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
}

export const FreelancerInvoiceView: React.FC<FreelancerInvoiceViewProps> = ({
  workspaceId,
  profileId,
  invoiceId,
  addToast,
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const routeState = (location.state as InvoiceRouteState | null) ?? null;

  // Authenticated workspace read — never calls PortalService.getPortalData,
  // never mints a portal token on view, and never marks a sent invoice VIEWED.
  const invoiceQuery = useQuery({
    queryKey: ['invoice', workspaceId, invoiceId],
    queryFn: async () => unwrapResult(await InvoiceService.getInvoiceDetails(workspaceId, invoiceId)),
    enabled: !!workspaceId && !!invoiceId,
    staleTime: 0,
  });

  const invoice = invoiceQuery.data ?? null;
  const projectId = invoice?.project_id ?? '';

  const projectQuery = useQuery({
    queryKey: ['project', workspaceId, projectId],
    queryFn: async () => unwrapResult(await ProjectService.getProjectDetails(workspaceId, projectId)),
    enabled: !!workspaceId && !!projectId,
    staleTime: 5 * 60_000,
  });

  const paymentsQuery = useQuery({
    queryKey: ['invoice-payments', workspaceId, invoiceId],
    queryFn: async () => unwrapResult(await PaymentService.getPaymentsByInvoice(workspaceId, invoiceId)),
    enabled: !!workspaceId && !!invoiceId,
    staleTime: 0,
  });

  const versionsQuery = useQuery({
    queryKey: ['invoice-versions', workspaceId, invoiceId],
    queryFn: async () => unwrapResult(await InvoiceService.getInvoiceVersions(workspaceId, invoiceId)),
    enabled: !!workspaceId && !!invoiceId,
    staleTime: 60_000,
  });

  const { settings } = useWorkspaceSettings(workspaceId, profileId);

  // Cache a single minted portal token per page session so sharing across
  // Copy / WhatsApp / Email never retires a link just created on this screen.
  const portalTokenRef = useRef<string | undefined>(undefined);
  const ensurePortalToken = useCallback(async (targetProjectId: string): Promise<string | undefined> => {
    if (portalTokenRef.current) return portalTokenRef.current;
    const res = await ProjectService.regeneratePortalToken(workspaceId, targetProjectId, false, profileId);
    if (res.success === false) throw res.error;
    portalTokenRef.current = res.data;
    return res.data;
  }, [workspaceId, profileId]);

  const [issuing, setIssuing] = useState(false);
  const [emailing, setEmailing] = useState(false);
  const [copyingLink, setCopyingLink] = useState(false);

  const [invoiceToDelete, setInvoiceToDelete] = useState<InvoiceWithItems | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [invoiceToVoid, setInvoiceToVoid] = useState<Invoice | null>(null);
  const [voiding, setVoiding] = useState(false);

  const [invoiceToEdit, setInvoiceToEdit] = useState<InvoiceWithItems | null>(null);
  const [editDate, setEditDate] = useState('');
  const [editDue, setEditDue] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editItems, setEditItems] = useState<EditItem[]>([]);
  const [editSubmitting, setEditSubmitting] = useState(false);

  const [invoiceToVerify, setInvoiceToVerify] = useState<Invoice | null>(null);
  const [pendingAttempt, setPendingAttempt] = useState<PendingAttempt | null>(null);
  const [verifying, setVerifying] = useState(false);

  const [invoiceToReject, setInvoiceToReject] = useState<Invoice | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejecting, setRejecting] = useState(false);

  const invalidateAll = useCallback(async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['invoice', workspaceId, invoiceId] }),
      queryClient.invalidateQueries({ queryKey: ['invoice-payments', workspaceId, invoiceId] }),
      queryClient.invalidateQueries({ queryKey: ['invoice-versions', workspaceId, invoiceId] }),
      queryClient.invalidateQueries({ queryKey: ['invoices', workspaceId] }),
      queryClient.invalidateQueries({ queryKey: ['payments', workspaceId] }),
      queryClient.invalidateQueries({ queryKey: ['projects', workspaceId] }),
      queryClient.invalidateQueries({ queryKey: ['dashboard', workspaceId, profileId] }),
    ]);
  }, [queryClient, workspaceId, invoiceId, profileId]);

  const backTarget = routeState?.from === 'project' && (routeState.projectId || projectId)
    ? `/projects/${routeState.projectId || projectId}?tab=invoices`
    : '/invoices';
  const backLabel = routeState?.from === 'project' ? 'Back to Project' : 'Back to Invoices';

  const loadInvoiceVersions = useCallback(async (id: string) => {
    const res = await InvoiceService.getInvoiceVersions(workspaceId, id);
    if (res.success === false) throw res.error;
    return res.data;
  }, [workspaceId]);

  const startEdit = (inv: InvoiceWithItems) => {
    setInvoiceToEdit(inv);
    setEditDate(inv.invoice_date || '');
    setEditDue(inv.due_date || '');
    setEditNotes(inv.notes || '');
    setEditItems(
      (inv.invoice_items || []).map((item) => ({
        id: item.id || crypto.randomUUID(),
        description: item.description || '',
        quantity: String(item.quantity ?? 1),
        rate: String(item.rate ?? 0),
        gst_rate: String(item.gst_rate ?? 18),
        hsn_code: item.hsn_code || item.sac_code || '',
        unit: item.unit || 'NOS',
        cess_rate: String(item.cess_rate ?? 0),
        discount_amount: String(item.discount_amount ?? 0),
      })),
    );
  };

  const saveEdit = async () => {
    if (!invoiceToEdit || !editDate || !editDue) return;
    const items = editItems
      .filter((l) => l.description.trim())
      .map((l) => ({
        description: l.description.trim(),
        quantity: Number.parseFloat(l.quantity) || 0,
        rate: Number.parseFloat(l.rate) || 0,
        gst_rate: Number.parseFloat(l.gst_rate) || 0,
        hsn_code: l.hsn_code.trim() || null,
        sac_code: l.hsn_code.trim() || null,
        unit: l.unit.trim() || 'NOS',
        cess_rate: Number.parseFloat(l.cess_rate) || 0,
        discount_amount: Number.parseFloat(l.discount_amount) || 0,
      }));
    if (items.length === 0) {
      addToast('warning', 'Validation Warning', 'At least one line item with a description is required.');
      return;
    }
    try {
      setEditSubmitting(true);
      const res = await InvoiceService.editInvoiceDraft(workspaceId, profileId, invoiceToEdit.id, {
        invoice_date: editDate,
        due_date: editDue,
        notes: editNotes || null,
        items,
      });
      if (res.success === false) throw res.error;
      setInvoiceToEdit(null);
      await invalidateAll();
      addToast('success', 'Invoice Updated', `${invoiceToEdit.invoice_number} has been recalculated.`);
    } catch (e) {
      addToast('error', 'Update Failed', (e as Error).message);
    } finally {
      setEditSubmitting(false);
    }
  };

  const confirmDelete = async () => {
    if (!invoiceToDelete) return;
    try {
      setDeleting(true);
      const res = await InvoiceService.removeInvoice(workspaceId, profileId, invoiceToDelete.id);
      if (res.success === false) throw res.error;
      setInvoiceToDelete(null);
      await queryClient.invalidateQueries({ queryKey: ['invoices', workspaceId] });
      await queryClient.invalidateQueries({ queryKey: ['projects', workspaceId] });
      await queryClient.invalidateQueries({ queryKey: ['dashboard', workspaceId, profileId] });
      addToast('info', 'Invoice Deleted', `Invoice ${invoiceToDelete.invoice_number} has been deleted.`);
      void navigate(backTarget, { replace: true });
    } catch (e) {
      addToast('error', 'Delete Failed', (e as Error).message);
    } finally {
      setDeleting(false);
    }
  };

  const confirmVoid = async () => {
    if (!invoiceToVoid) return;
    try {
      setVoiding(true);
      const res = await InvoiceService.updateInvoiceStatus(workspaceId, profileId, invoiceToVoid.id, 'cancelled');
      if (res.success === false) throw res.error;
      setInvoiceToVoid(null);
      await invalidateAll();
      addToast('info', 'Invoice Voided', `${invoiceToVoid.invoice_number} has been marked as cancelled.`);
    } catch (e) {
      addToast('error', 'Void Failed', (e as Error).message);
    } finally {
      setVoiding(false);
    }
  };

  const handleIssue = async () => {
    if (!invoice) return;
    try {
      setIssuing(true);
      const res = await InvoiceService.updateInvoiceStatus(workspaceId, profileId, invoice.id, 'sent');
      if (res.success === false) throw res.error;
      track('invoice_sent', profileId);
      await invalidateAll();
      addToast('success', 'Invoice Issued', `${invoice.invoice_number} is now visible in the client portal.`);
    } catch (e) {
      addToast('error', 'Issue Failed', (e as Error).message);
    } finally {
      setIssuing(false);
    }
  };

  const openVerify = async () => {
    if (!invoice) return;
    setInvoiceToVerify(invoice);
    setPendingAttempt(null);
    const attemptRes = await PaymentService.getLatestAttempt(workspaceId, invoice.id);
    if (attemptRes.success) setPendingAttempt(attemptRes.data);
  };

  const confirmVerify = async () => {
    if (!invoiceToVerify) return;
    try {
      setVerifying(true);
      const res = await PaymentService.verifyPendingPayment(workspaceId, profileId, invoiceToVerify.id, 'completed');
      if (res.success === false) throw res.error;
      track('payment_received', profileId);
      setInvoiceToVerify(null);
      setPendingAttempt(null);
      await invalidateAll();
      addToast('success', 'Payment Verified', `The payment for ${invoiceToVerify.invoice_number} has been verified.`);
    } catch (e) {
      addToast('error', 'Verification Failed', (e as Error).message);
    } finally {
      setVerifying(false);
    }
  };

  const confirmReject = async () => {
    if (!invoiceToReject) return;
    try {
      setRejecting(true);
      const res = await PaymentService.verifyPendingPayment(
        workspaceId,
        profileId,
        invoiceToReject.id,
        'failed',
        rejectReason.trim() || undefined,
      );
      if (res.success === false) throw res.error;
      setInvoiceToReject(null);
      setRejectReason('');
      await invalidateAll();
      addToast('success', 'Payment Rejected', `The payment for ${invoiceToReject.invoice_number} was rejected.`);
    } catch (e) {
      addToast('error', 'Rejection Failed', (e as Error).message);
    } finally {
      setRejecting(false);
    }
  };

  const handleCopyClientLink = async () => {
    if (!invoice) return;
    try {
      setCopyingLink(true);
      const token = await ensurePortalToken(invoice.project_id);
      if (!token) throw new Error('Could not generate portal link');
      await copyText(`${window.location.origin}/portal/${token}`);
      track('portal_link_shared');
      addToast('success', 'Client Portal Link Copied', 'Previous link stays active for up to 30 days.');
    } catch (e) {
      addToast('error', 'Copy Failed', (e as Error).message);
    } finally {
      setCopyingLink(false);
    }
  };

  const handleWhatsAppShare = async () => {
    if (!invoice) return;
    try {
      const token = await ensurePortalToken(invoice.project_id);
      const portalUrl = token ? `${window.location.origin}/portal/${token}` : undefined;
      const url = generateInvoiceWhatsAppUrl({
        invoiceNumber: invoice.invoice_number,
        total: invoice.total,
        dueDate: invoice.due_date,
        portalUrl,
      });
      track('portal_link_shared');
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (e) {
      addToast('error', 'Share Failed', (e as Error).message);
    }
  };

  const handleEmailClient = async () => {
    if (!invoice || emailing) return;
    try {
      setEmailing(true);
      const portalToken = await ensurePortalToken(invoice.project_id);
      const res = await InvoiceService.emailInvoiceToClient(invoice.id, portalToken);
      if (res.success === false) throw res.error;
      track('invoice_emailed');
      addToast('success', 'Invoice Emailed', `${invoice.invoice_number} was emailed to your client with their portal link.`);
    } catch (e) {
      addToast('error', 'Email Failed', (e as Error).message);
    } finally {
      setEmailing(false);
    }
  };

  if (invoiceQuery.isLoading) {
    return (
      <div className="flex flex-col items-center justify-center p-24 gap-3">
        <Spinner size="lg" />
        <p className="text-xs text-muted-foreground m-0">Loading invoice...</p>
      </div>
    );
  }

  if (invoiceQuery.error) {
    return (
      <div className="flex flex-col gap-4">
        <Button variant="ghost" size="sm" onClick={() => void navigate(backTarget)} icon={<ArrowLeft className="h-3.5 w-3.5" />} className="self-start">
          {backLabel}
        </Button>
        <LoadErrorCard
          title="Failed to Load Invoice"
          message={invoiceQuery.error instanceof Error ? invoiceQuery.error.message : 'An error occurred while loading this invoice.'}
          onRetry={() => void invoiceQuery.refetch()}
        />
      </div>
    );
  }

  if (!invoice) {
    return (
      <Card className="p-8 text-center border-dashed flex flex-col items-center gap-3">
        <p className="text-small font-semibold text-foreground m-0">Invoice not found</p>
        <p className="text-xs text-muted-foreground m-0">This invoice may have been deleted or belongs to another workspace.</p>
        <Button variant="outline" size="sm" onClick={() => void navigate(backTarget)}>
          {backLabel}
        </Button>
      </Card>
    );
  }

  const project = projectQuery.data ?? null;
  const rawClient = project?.clients;
  const client = Array.isArray(rawClient) ? (rawClient[0] ?? null) : (rawClient ?? null);
  const payments = paymentsQuery.data ?? [];
  const versions = versionsQuery.data ?? [];
  const currency = invoice.currency || 'INR';
  const outstandingBalance = Number(invoice.outstanding_balance ?? invoice.total ?? 0);
  const tdsAmount = Number(invoice.tds_amount ?? 0);
  const netReceivable = Number(invoice.net_receivable ?? invoice.total ?? 0);
  const isDraft = invoice.status === 'draft';
  const projectName = project?.name || (invoice as { projects?: { name?: string } | null }).projects?.name || 'Project';

  return (
    <div className="flex flex-col gap-5 print:block print:gap-0">
      {/* Freelancer Workspace Action Bar (hidden on print) */}
      <header className="print:hidden flex flex-col gap-3.5 rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-col gap-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void navigate(backTarget)}
                className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer bg-transparent border-0 p-0"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>{backLabel}</span>
              </button>
              <span className="text-border" aria-hidden="true">·</span>
              <Badge variant="outline" size="sm">Workspace Copy</Badge>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-mono text-[20px] sm:text-[22px] font-bold tracking-tight text-foreground m-0">
                {invoice.invoice_number}
              </h1>
              <InvoiceStatusBadge status={invoice.status} />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {isDraft && (
              <>
                <Button variant="outline" size="sm" onClick={() => startEdit(invoice)} icon={<Pencil className="h-3.5 w-3.5" />}>
                  Edit Draft
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setInvoiceToDelete(invoice)}
                  className="text-destructive hover:border-destructive/40"
                  icon={<Trash2 className="h-3.5 w-3.5" />}
                >
                  Delete
                </Button>
                <Button variant="primary" size="sm" onClick={() => void handleIssue()} loading={issuing} icon={<Check className="h-3.5 w-3.5" />}>
                  Issue to Client
                </Button>
              </>
            )}
            {invoice.status === 'pending_verification' && (
              <>
                <Button variant="outline" size="sm" onClick={() => setInvoiceToReject(invoice)} className="text-destructive" icon={<X className="h-3.5 w-3.5" />}>
                  Reject Payment
                </Button>
                <Button variant="primary" size="sm" onClick={() => void openVerify()} icon={<Check className="h-3.5 w-3.5" />}>
                  Verify Payment
                </Button>
              </>
            )}
            {/* pending_verification excluded: voiding strands the pending
                claim (verify_payment_transactional refuses cancelled
                invoices). Reject the payment first. */}
            {['sent', 'viewed', 'partially_paid', 'overdue'].includes(invoice.status) && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setInvoiceToVoid(invoice)}
                className="text-destructive hover:border-destructive/40"
                icon={<Trash2 className="h-3.5 w-3.5" />}
              >
                Void
              </Button>
            )}
            <Button variant={isDraft || invoice.status === 'pending_verification' ? 'outline' : 'primary'} size="sm" onClick={() => window.print()} icon={<Printer className="h-3.5 w-3.5" />}>
              Print / Save PDF
            </Button>
          </div>
        </div>
      </header>

      {/* Main Split: Printable Tax Invoice + Freelancer Controls */}
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_316px] gap-6 items-start print:block">
        <div className="min-w-0 overflow-x-auto print:overflow-visible">
          <TaxInvoiceSheet
            invoice={invoice}
            projectName={projectName}
            client={client}
            settings={settings}
          />
        </div>

        <aside aria-label="Invoice workspace controls" className="print:hidden flex flex-col gap-4 w-full min-w-0">
          {/* Summary */}
          <Card className="p-4 sm:p-5 flex flex-col gap-3.5">
            <h2 className="text-[13px] font-bold text-foreground m-0 pb-2.5 border-b border-border-subtle">
              Invoice Summary
            </h2>
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 text-[12.5px] m-0">
              <dt className="text-muted-foreground">Project</dt>
              <dd className="m-0 text-right min-w-0">
                <button
                  type="button"
                  onClick={() => void navigate(`/projects/${invoice.project_id}?tab=invoices`)}
                  className="inline-flex items-center gap-1 text-primary hover:underline font-medium bg-transparent border-0 p-0 cursor-pointer truncate max-w-full"
                >
                  <span className="truncate">{projectName}</span>
                  <ExternalLink className="h-3 w-3 shrink-0" />
                </button>
              </dd>

              <dt className="text-muted-foreground">Client</dt>
              <dd className="m-0 text-right font-medium text-foreground truncate">
                {client?.name || '—'}
              </dd>

              <dt className="text-muted-foreground">Issued</dt>
              <dd className="m-0 text-right text-foreground tabular-nums">
                {formatIndianDate(invoice.invoice_date)}
              </dd>

              <dt className="text-muted-foreground">Due</dt>
              <dd className="m-0 text-right text-foreground tabular-nums">
                {formatIndianDate(invoice.due_date)}
              </dd>

              <dt className="text-muted-foreground">Grand Total</dt>
              <dd className="m-0 text-right font-mono font-semibold text-foreground tabular-nums">
                {formatCurrency(Number(invoice.total ?? 0), currency)}
              </dd>

              <dt className="text-muted-foreground">Balance Due</dt>
              <dd className="m-0 text-right font-mono font-bold text-foreground tabular-nums">
                {formatCurrency(outstandingBalance, currency)}
              </dd>

              {tdsAmount > 0 && (
                <>
                  <dt className="text-muted-foreground">Net Receivable</dt>
                  <dd className="m-0 text-right font-mono font-semibold text-success tabular-nums">
                    {formatCurrency(netReceivable, currency)}
                  </dd>
                </>
              )}
            </dl>
            <p className="text-[11px] leading-relaxed text-muted-foreground m-0 pt-2.5 border-t border-border-subtle">
              Internal workspace view. Opening this page does not mark the invoice as Viewed or change your client&apos;s portal link.
            </p>
          </Card>

          {/* Client Portal Sharing (Explicitly separated from freelancer view) */}
          <Card className="p-4 sm:p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-border-subtle">
              <h2 className="text-[13px] font-bold text-foreground m-0">Client Portal</h2>
              <Badge variant="primary" size="sm">For Client</Badge>
            </div>
            <p className="text-[12px] leading-relaxed text-muted-foreground m-0">
              {isDraft
                ? 'Issue this draft first so it becomes visible and payable in your client’s private portal.'
                : 'Share the private client portal so your client can view, print, and submit UPI payment proof.'}
            </p>
            <div className="flex flex-col gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => void handleCopyClientLink()}
                loading={copyingLink}
                disabled={isDraft}
                icon={<Copy className="h-3.5 w-3.5" />}
                className="w-full justify-center whitespace-nowrap"
              >
                Copy Client Portal Link
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void handleWhatsAppShare()}
                disabled={isDraft}
                icon={<MessageSquareShare className="h-3.5 w-3.5 text-success" />}
                className="w-full justify-center whitespace-nowrap"
              >
                Share on WhatsApp
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void handleEmailClient()}
                loading={emailing}
                disabled={isDraft}
                icon={<Mail className="h-3.5 w-3.5" />}
                className="w-full justify-center whitespace-nowrap"
              >
                Email Client Portal Link
              </Button>
            </div>
          </Card>

          {/* Payment History */}
          {payments.length > 0 && (
            <Card className="p-4 sm:p-5 flex flex-col gap-3">
              <h2 className="text-[13px] font-bold text-foreground m-0 pb-2.5 border-b border-border-subtle">
                Payment History
              </h2>
              <ul className="flex flex-col gap-2.5 list-none p-0 m-0">
                {payments.map((payment) => (
                  <li key={payment.id} className="flex items-start justify-between gap-3 text-[12px] rounded-lg border border-border-subtle bg-surface/40 p-2.5">
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <span className="font-semibold text-foreground">{payment.payment_method || 'UPI'}</span>
                      {payment.transaction_reference && (
                        <span className="font-mono text-[11px] text-muted-foreground truncate">
                          UTR: {payment.transaction_reference}
                        </span>
                      )}
                      {payment.payment_date && (
                        <span className="text-[11px] text-muted-foreground">
                          {formatIndianDate(payment.payment_date)}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <span className="font-mono font-semibold text-foreground tabular-nums">
                        {formatCurrency(Number(payment.amount ?? 0), currency)}
                      </span>
                      <Badge
                        size="sm"
                        dot
                        variant={
                          payment.status === 'completed'
                            ? 'success'
                            : payment.status === 'failed'
                              ? 'destructive'
                              : payment.status === 'pending' || payment.status === 'pending_verification'
                                ? 'warning'
                                : 'neutral'
                        }
                      >
                        {payment.status.replace(/_/g, ' ')}
                      </Badge>
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          {/* Revision Snapshots */}
          {versions.length > 0 && (
            <Card className="p-4 sm:p-5 flex flex-col gap-2.5">
              <h2 className="text-[13px] font-bold text-foreground m-0 pb-2.5 border-b border-border-subtle">
                Revision Snapshots
              </h2>
              <ul className="flex flex-col gap-1.5 list-none p-0 m-0">
                {versions.map((v) => (
                  <li key={v.id} className="text-[12px] text-muted-foreground">
                    v{v.version} · {formatIndianDate(v.created_at)}
                    {v.invoice_data?.status && <> · {v.invoice_data.status}</>}
                    {v.invoice_data?.total != null && <> · {formatCurrency(Number(v.invoice_data.total), currency)}</>}
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </aside>
      </div>

      <DeleteInvoiceDialog
        invoiceToDelete={invoiceToDelete}
        deleting={deleting}
        confirmDeleteInvoice={() => void confirmDelete()}
        setInvoiceToDelete={setInvoiceToDelete}
      />

      <VoidInvoiceDialog
        invoiceToVoid={invoiceToVoid}
        voiding={voiding}
        confirmVoidInvoice={() => void confirmVoid()}
        setInvoiceToVoid={setInvoiceToVoid}
      />

      <EditInvoiceDialog
        invoiceToEdit={invoiceToEdit}
        setInvoiceToEdit={setInvoiceToEdit}
        editDate={editDate}
        setEditDate={setEditDate}
        editDue={editDue}
        setEditDue={setEditDue}
        editItems={editItems}
        setEditItems={setEditItems}
        editNotes={editNotes}
        setEditNotes={setEditNotes}
        editSubmitting={editSubmitting}
        saveEditedInvoice={() => void saveEdit()}
        onLoadVersions={loadInvoiceVersions}
      />

      <VerifyPaymentDialog
        invoiceToVerify={invoiceToVerify}
        pendingAttempt={pendingAttempt}
        verifying={verifying}
        confirmVerification={() => void confirmVerify()}
        setInvoiceToVerify={setInvoiceToVerify}
        setPendingAttempt={setPendingAttempt}
      />

      <RejectPaymentDialog
        invoiceToReject={invoiceToReject}
        rejectReason={rejectReason}
        setRejectReason={setRejectReason}
        rejecting={rejecting}
        confirmRejection={() => void confirmReject()}
        setInvoiceToReject={setInvoiceToReject}
      />
    </div>
  );
};

export default FreelancerInvoiceView;
