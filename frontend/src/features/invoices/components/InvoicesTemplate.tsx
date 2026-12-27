import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import type { ColumnDef } from '@/shared/ui/Table';
import Table, { PaginationFooter } from '@/shared/ui/Table';
import { LoadErrorCard } from '@/shared/ui/Feedback';
import { InvoiceStatusBadge, Badge } from '@/shared/ui/Badge';
import { Button } from '@/shared/ui/Button';
import { PageHeader } from '@/shared/ui/PageHeader';
import { useInvoices } from '@/features/invoices';
import { InvoiceService } from '@/features/invoices/services/InvoiceService';
import { PaymentRepository } from '@/features/payments/repositories/PaymentRepository';
import { useWorkspaceSettings } from '@/features/settings';
import { track } from '@/shared/lib/analytics';
import type { Invoice, InvoiceWithItems } from '@/shared/types';
import { Printer, Check, Download, MessageSquareShare, FileSpreadsheet, FileText, Briefcase, Copy, Share2, Plus, Pencil, Trash2, X, Mail } from 'lucide-react';
import { useProjects } from '@/features/projects';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';
import { createGstr1CsvWriter } from '@/shared/utils/csvExport';
import { generateInvoiceWhatsAppUrl } from '@/shared/utils/whatsappShare';
import { formatIndianDate } from '@/shared/utils/date';
import { formatCurrency } from '@/shared/utils/currency';
import { TaxReportsModal } from './TaxReportsModal';
import { OverflowMenu } from '@/shared/ui/Menu';
import type { OverflowMenuItem } from '@/shared/ui/Menu';
import {
  InvoiceMetricsStrip,
  VerifyPaymentDialog,
  RejectPaymentDialog,
  DeleteInvoiceDialog,
  VoidInvoiceDialog,
  EditInvoiceDialog,
  ProjectPickerDialog,
} from './InvoiceDialogs';

interface InvoicesTemplateProps {
  workspaceId: string;
  profileId: string;
  onShowInvoiceDetail: (invoiceId: string) => void;
  addToast: (type: 'success' | 'info' | 'warning' | 'error', message: string, desc?: string) => void;
}

export const InvoicesTemplate: React.FC<InvoicesTemplateProps> = ({
  workspaceId,
  profileId,
  onShowInvoiceDetail,
  addToast,
}) => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [showPicker, setShowPicker] = useState(false);
  const [projectSearch, setProjectSearch] = useState('');
  const debouncedProjectSearch = useDebouncedValue(projectSearch);
  const { projects } = useProjects(workspaceId, profileId, { pageSize: 50, search: debouncedProjectSearch || undefined, enabled: showPicker });
  const [page, setPage] = useState(1);
  const [invoiceSearch, setInvoiceSearch] = useState('');
  const [sort, setSort] = useState<{ key: string | null; dir: 'asc' | 'desc' | null }>({ key: null, dir: null });
  const debouncedInvoiceSearch = useDebouncedValue(invoiceSearch);
  const { invoices, isLoading, error, refetch, metrics, total, totalPages, rejectPayment, verifyPayment, issueInvoice, cancelInvoice, editInvoice, removeInvoice, getInvoiceDetails, getInvoiceVersions, regeneratePortalToken, generateUpiLink } = useInvoices(workspaceId, profileId, { page, search: debouncedInvoiceSearch, sortBy: sort.key ?? undefined, sortOrder: sort.dir ?? undefined });
  const { settings, isLoading: settingsLoading } = useWorkspaceSettings(workspaceId, profileId);
  const vpa = settings?.upi_id ?? null;
  // One portal token per project per page session. Tokens are hashed at rest,
  // so every mint retires the previous link; without this, printing after
  // emailing would invalidate the link the client just received.
  const portalTokens = useRef(new Map<string, string>());
  const getPortalToken = useCallback(async (projectId: string): Promise<string | undefined> => {
    const cached = portalTokens.current.get(projectId);
    if (cached) return cached;
    const res = await regeneratePortalToken(projectId);
    const token = res.success ? res.data : undefined;
    if (token) portalTokens.current.set(projectId, token);
    return token;
  }, [regeneratePortalToken]);
  const [invoiceToVerify, setInvoiceToVerify] = useState<Invoice | null>(null);
  const [pendingAttempt, setPendingAttempt] = useState<{ utr_number: string; amount: number; screenshot_url: string | null; notes: string | null } | null>(null);

  const openVerify = useCallback(async (row: Invoice) => {
    setInvoiceToVerify(row);
    setPendingAttempt(null);
    try {
      const attempt = await PaymentRepository.getLatestAttempt(workspaceId, row.id);
      setPendingAttempt(attempt);
    } catch {
      // Dialog still opens with invoice totals; claim details stay hidden.
    }
  }, [workspaceId]);
  const [invoiceToReject, setInvoiceToReject] = useState<Invoice | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejecting, setRejecting] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [showTaxReports, setShowTaxReports] = useState(false);
  const [invoiceToDelete, setInvoiceToDelete] = useState<InvoiceWithItems | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [invoiceToVoid, setInvoiceToVoid] = useState<Invoice | null>(null);
  const [voiding, setVoiding] = useState(false);
  const [invoiceToEdit, setInvoiceToEdit] = useState<InvoiceWithItems | null>(null);
  const [issuingId, setIssuingId] = useState<string | null>(null);
  const [emailingId, setEmailingId] = useState<string | null>(null);
  const [, setEditLoading] = useState(false);
  const [editDate, setEditDate] = useState('');
  const [editDue, setEditDue] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editItems, setEditItems] = useState<Array<{ id: string; description: string; quantity: string; rate: string; gst_rate: string; hsn_code: string; unit: string; cess_rate: string; discount_amount: string }>>([]);
  const [editSubmitting, setEditSubmitting] = useState(false);

  useEffect(() => {
    if (searchParams.get('create') === 'true' || searchParams.get('invoice') === 'true') {
      setShowPicker(true);
      const next = new URLSearchParams(searchParams);
      next.delete('create');
      next.delete('invoice');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const handlePickProject = (id: string) => {
    setShowPicker(false);
    void navigate(`/projects/${id}?tab=invoices&generate=true`);
  };

  const fallbackMetrics = useMemo(() => {
    let invoiced = 0;
    let gst = 0;
    let out = 0;
    for (const inv of invoices) {
      if (inv.status === 'draft' || inv.status === 'cancelled') continue;
      const tot = inv.total || 0;
      invoiced += tot;
      if (inv.status === 'paid') {
        const splits = (inv.cgst || 0) + (inv.sgst || 0) + (inv.igst || 0);
        // Legacy rows may carry the tax only inside total−subtotal.
        gst += splits > 0 ? splits : Math.max(0, tot - (inv.subtotal ?? tot));
      }
      out += inv.outstanding_balance ?? tot;
    }
    return { totalInvoiced: invoiced, totalGst: gst, outstanding: out };
  }, [invoices]);

  // RPC metrics are authoritative once loaded; the page-local sum is only a
  // first-paint/test fallback (it can only see the current page).
  const { totalInvoiced, totalGst, outstanding } = metrics ?? fallbackMetrics;

  const confirmVerification = async () => {
    if (!invoiceToVerify) return;
    try {
      setVerifying(true);
      // Approves the pending claim itself: a partial payment settles the
      // invoice partially_paid, a covering payment marks it paid.
      await verifyPayment(invoiceToVerify.id);
      addToast('success', 'Payment Verified', `The payment for ${invoiceToVerify.invoice_number} has been verified.`);
      setInvoiceToVerify(null);
    } catch (e) {
      addToast('error', 'Verification Failed', (e as Error).message);
    } finally {
      setVerifying(false);
    }
  };

  const confirmRejection = async () => {
    if (!invoiceToReject) return;
    try {
      setRejecting(true);
      await rejectPayment({ invoiceId: invoiceToReject.id, reason: rejectReason.trim() || undefined });
      addToast('success', 'Payment Rejected', `The payment for ${invoiceToReject.invoice_number} was rejected.`);
      setInvoiceToReject(null);
      setRejectReason('');
    } catch (e) {
      addToast('error', 'Rejection Failed', (e as Error).message);
    } finally {
      setRejecting(false);
    }
  };

  const handleIssueInvoice = useCallback(async (row: InvoiceWithItems) => {
    try {
      setIssuingId(row.id);
      await issueInvoice(row.id);
      addToast('success', 'Invoice Issued', `${row.invoice_number} is now visible in the client portal.`);
    } catch (e) {
      addToast('error', 'Issue Failed', (e as Error).message);
    } finally {
      setIssuingId(null);
    }
  }, [issueInvoice, addToast]);

  const handleExportCsv = async () => {
    try {
      // The table is server-paginated; GSTR-1 needs the full issued set,
      // fetched on demand page by page (one 1000-row page silently drops
      // the rest). Drafts were never issued and cancelled invoices are
      // void, so neither belongs in a GSTR-1 file.
      const issued = ['sent', 'viewed', 'pending_verification', 'partially_paid', 'paid', 'overdue'];
      const first = await InvoiceService.listInvoices(workspaceId, { page: 1, pageSize: 1000, filter: { statuses: issued } });
      if (first.success === false) throw first.error;
      const csv = createGstr1CsvWriter();
      csv.append(first.data.data);
      const totalPages = first.data.totalPages || 1;
      for (let start = 2; start <= totalPages; start += 5) {
        const batch = await Promise.all(
          Array.from({ length: Math.min(5, totalPages - start + 1) }, (_, i) => InvoiceService.listInvoices(workspaceId, { page: start + i, pageSize: 1000, filter: { statuses: issued } }))
        );
        for (const res of batch) {
          if (res.success === false) throw res.error;
          csv.append(res.data.data);
        }
      }
      if (csv.count === 0) {
        addToast('warning', 'No Invoices', 'There are no issued invoices available to export.');
        return;
      }
      csv.download();
      addToast('success', 'GSTR-1 Export Generated', `Exported ${csv.count} invoices to CSV.`);
    } catch (err) {
      console.error('[Invoices] GSTR-1 export failed:', err);
      addToast('error', 'Export Failed', 'Could not generate the GSTR-1 export. Please try again.');
    }
  };

  const handleWhatsAppShare = async (row: InvoiceWithItems) => {
    // Share the zero-auth client portal, never the freelancer's auth-gated
    // /invoices route.
    const token = await getPortalToken(row.project_id);
    const portalUrl = token ? `${window.location.origin}/portal/${token}` : undefined;
    const url = generateInvoiceWhatsAppUrl({
      invoiceNumber: row.invoice_number,
      total: row.total,
      dueDate: row.due_date,
      portalUrl,
    });
    track('portal_link_shared');
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleCopyUpiId = async () => {
    if (!vpa) {
      addToast('warning', 'UPI ID Missing', 'No UPI ID configured in workspace settings.');
      return;
    }
    try {
      await navigator.clipboard.writeText(vpa);
      addToast('info', 'Copied to Clipboard', 'UPI ID copied.');
    } catch (e) {
      addToast('error', 'Copy Failed', (e as Error).message);
    }
  };

  const handleShareUpi = async (row: InvoiceWithItems) => {
    if (!vpa) {
      void handleWhatsAppShare(row);
      return;
    }
    try {
      const upiLink = generateUpiLink({
        vpa,
        // What the client still owes, not the invoice total - a partly paid
        // invoice must not ask for the full amount again.
        amountPaise: Math.round((row.outstanding_balance ?? row.total) * 100),
        payeeName: settings?.company_name || 'Freelancer',
        reference: row.invoice_number,
        note: `Invoice ${row.invoice_number}`,
        currency: 'INR',
      });
      if (typeof navigator?.share === 'function') {
        await navigator.share({ title: `Pay ${row.invoice_number}`, text: `UPI payment for ${row.invoice_number}`, url: upiLink });
        return;
      }
      window.open(upiLink, '_blank', 'noopener,noreferrer');
    } catch {
      // Fall through to wa.me fallback
      void handleWhatsAppShare(row);
    }
  };

  const handlePrintInvoice = useCallback((row: InvoiceWithItems) => {
    onShowInvoiceDetail(row.id);
  }, [onShowInvoiceDetail]);

  const handleEmailInvoice = useCallback(async (row: InvoiceWithItems) => {
    if (emailingId) return;
    try {
      setEmailingId(row.id);
      const portalToken = await getPortalToken(row.project_id);
      const res = await InvoiceService.emailInvoiceToClient(row.id, portalToken);
      if (res.success === false) throw res.error;
      track('invoice_emailed');
      addToast('success', 'Invoice Emailed', `${row.invoice_number} was emailed to your client with a portal link.`);
    } catch (e) {
      addToast('error', 'Email Failed', (e as Error).message);
    } finally {
      setEmailingId(null);
    }
  }, [emailingId, getPortalToken, addToast]);

  const startEditInvoice = useCallback(async (row: InvoiceWithItems) => {
    try {
      setEditLoading(true);
      const detail = await getInvoiceDetails(row.id);
      if (!detail) throw new Error('Invoice not found');
      setInvoiceToEdit(detail);
      setEditDate(detail.invoice_date || '');
      setEditDue(detail.due_date || '');
      setEditNotes(detail.notes || '');
      setEditItems(
        (detail.invoice_items || []).map(item => ({
          id: item.id || crypto.randomUUID(),
          description: item.description || '',
          quantity: String(item.quantity ?? 1),
          rate: String(item.rate ?? 0),
          gst_rate: String(item.gst_rate ?? 18),
          hsn_code: item.hsn_code || item.sac_code || '',
          unit: item.unit || 'NOS',
          cess_rate: String(item.cess_rate ?? 0),
          discount_amount: String(item.discount_amount ?? 0),
        }))
      );
    } catch (e) {
      addToast('error', 'Edit Failed', (e as Error).message);
    } finally {
      setEditLoading(false);
    }
  }, [getInvoiceDetails, addToast]);

  const confirmDeleteInvoice = async () => {
    if (!invoiceToDelete) return;
    try {
      setDeleting(true);
      await removeInvoice(invoiceToDelete.id);
      addToast('info', 'Invoice Deleted', `Invoice ${invoiceToDelete.invoice_number} has been deleted.`);
      setInvoiceToDelete(null);
    } catch (e) {
      addToast('error', 'Delete Failed', (e as Error).message);
    } finally {
      setDeleting(false);
    }
  };

  const confirmVoidInvoice = async () => {
    if (!invoiceToVoid) return;
    try {
      setVoiding(true);
      await cancelInvoice(invoiceToVoid.id);
      addToast('info', 'Invoice Voided', `${invoiceToVoid.invoice_number} has been marked as cancelled.`);
      setInvoiceToVoid(null);
    } catch (e) {
      addToast('error', 'Void Failed', (e as Error).message);
    } finally {
      setVoiding(false);
    }
  };

  const saveEditedInvoice = async () => {
    if (!invoiceToEdit || !editDate || !editDue) return;
    const items = editItems
      .filter(l => l.description.trim())
      .map(l => ({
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
      await editInvoice({
        invoiceId: invoiceToEdit.id,
        invoice_date: editDate,
        due_date: editDue,
        notes: editNotes || null,
        items,
      });
      addToast('success', 'Invoice Updated', `Invoice ${invoiceToEdit.invoice_number} has been recalculated.`);
      setInvoiceToEdit(null);
    } catch (e) {
      addToast('error', 'Update Failed', (e as Error).message);
    } finally {
      setEditSubmitting(false);
    }
  };

  const columns: ColumnDef<InvoiceWithItems>[] = [
    {
      key: 'invoice_number',
      header: 'Invoice #',
      sortable: true,
      render: row => (
        <button
          type="button"
          onClick={() => onShowInvoiceDetail(row.id)}
          className="font-mono text-xs text-primary font-semibold whitespace-nowrap bg-transparent border-0 p-0 cursor-pointer hover:underline"
        >
          {row.invoice_number}
        </button>
      )
    },
    {
      key: 'status',
      header: 'Status',
      render: row => (
        <span className="inline-flex items-center gap-1.5">
          <InvoiceStatusBadge status={row.status} />
          {row.status === 'overdue' && <Badge variant="destructive" size="sm">Overdue</Badge>}
        </span>
      )
    },
    {
      key: 'invoice_date',
      header: 'Issue Date',
      render: row => <span>{formatIndianDate(row.invoice_date)}</span>
    },
    {
      key: 'due_date',
      header: 'Due Date',
      render: row => <span>{formatIndianDate(row.due_date)}</span>
    },
    {
      key: 'total',
      header: 'Total Value',
      align: 'right',
      sortable: true,
      render: row => (
        <div className="text-right">
          <span className="font-semibold text-foreground font-mono tabular-amount">
            {formatCurrency(row.total, row.currency || 'INR')}
          </span>
          {row.currency && row.currency !== 'INR' && row.inr_total != null && (
            <span className="block text-[10px] text-muted-foreground font-mono tabular-amount">
              ≈ {formatCurrency(Number(row.inr_total), 'INR')}
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: row => {
        const secondary: OverflowMenuItem[] = [
          { label: 'Copy UPI ID', icon: <Copy className="h-3.5 w-3.5" />, onClick: () => void handleCopyUpiId() },
          { label: 'Share payment link', icon: <Share2 className="h-3.5 w-3.5" />, disabled: settingsLoading, onClick: () => void handleShareUpi(row) },
          { label: 'Share on WhatsApp', icon: <MessageSquareShare className="h-3.5 w-3.5 text-success" />, onClick: () => void handleWhatsAppShare(row) },
          { label: 'View invoice', icon: <FileText className="h-3.5 w-3.5" />, onClick: () => onShowInvoiceDetail(row.id) },
          { label: 'Print / PDF', icon: <Printer className="h-3.5 w-3.5" />, onClick: () => handlePrintInvoice(row) },
        ];
        if (row.status !== 'draft') {
          secondary.push({
            label: 'Email to client',
            icon: <Mail className="h-3.5 w-3.5" />,
            disabled: emailingId === row.id,
            onClick: () => void handleEmailInvoice(row),
          });
        }
        if (row.status === 'draft') {
          secondary.push(
            { label: 'Edit draft', icon: <Pencil className="h-3.5 w-3.5" />, onClick: () => void startEditInvoice(row) },
            { label: 'Delete draft', icon: <Trash2 className="h-3.5 w-3.5" />, danger: true, onClick: () => setInvoiceToDelete(row) },
          );
        } else if (['sent', 'viewed', 'partially_paid', 'overdue'].includes(row.status)) {
          // pending_verification excluded: voiding strands the pending claim.
          secondary.push(
            { label: 'Edit invoice', hint: 'Draft only — void & recreate', icon: <Pencil className="h-3.5 w-3.5" />, disabled: true, onClick: () => {} },
            { label: 'Void / Cancel invoice', hint: 'Marks cancelled for GST', icon: <Trash2 className="h-3.5 w-3.5" />, danger: true, onClick: () => setInvoiceToVoid(row) },
          );
        } else {
          secondary.push(
            { label: 'Edit invoice', hint: 'Locked after issue', icon: <Pencil className="h-3.5 w-3.5" />, disabled: true, onClick: () => {} },
            { label: 'Delete invoice', hint: 'Kept for GST records', icon: <Trash2 className="h-3.5 w-3.5" />, disabled: true, onClick: () => {} },
          );
        }
        if (row.status === 'pending_verification') {
          secondary.push(
            { label: 'Reject payment', icon: <X className="h-3.5 w-3.5" />, danger: true, onClick: () => setInvoiceToReject(row) },
          );
        }
        return (
          <div className="flex min-w-max gap-1 justify-end items-center">
            {row.status === 'draft' && (
              <>
                <Button
                  variant="ghost"
                  size="sm"
                  className="min-h-[44px] min-w-[44px] px-2 flex-none"
                  onClick={() => void startEditInvoice(row)}
                  icon={<Pencil className="h-3.5 w-3.5" />}
                  title={`Edit draft ${row.invoice_number}`}
                  aria-label={`Edit draft ${row.invoice_number}`}
                />
                <Button
                  variant="ghost"
                  size="sm"
                  className="min-h-[44px] min-w-[44px] px-2 text-destructive flex-none"
                  onClick={() => setInvoiceToDelete(row)}
                  icon={<Trash2 className="h-3.5 w-3.5" />}
                  title={`Delete draft ${row.invoice_number}`}
                  aria-label={`Delete draft ${row.invoice_number}`}
                />
                <Button variant="primary" size="sm" className="min-h-[44px] min-w-[44px] whitespace-nowrap flex-none" onClick={() => void handleIssueInvoice(row)} loading={issuingId === row.id} icon={<Check className="h-3 w-3" />} title="Issue to client (makes it visible and payable in the portal)">
                  Issue
                </Button>
              </>
            )}
            {row.status === 'pending_verification' && (
              <Button variant="primary" size="sm" className="min-h-[44px] min-w-[44px] whitespace-nowrap flex-none" onClick={() => void openVerify(row)} icon={<Check className="h-3 w-3" />}>
                Verify
              </Button>
            )}
            <OverflowMenu label={`Actions for invoice ${row.invoice_number}`} items={secondary} />
          </div>
        );
      }
    }
  ];

  if (error && !isLoading) {
    return (
      <div className="space-y-6.5 animate-slide-up">
        <PageHeader
          title="Invoices"
          description="Invoices could not be loaded."
        />
        <LoadErrorCard
          title="Failed to Load Invoices"
          message={error instanceof Error ? error.message : 'An error occurred while fetching your invoices. Please try again.'}
          onRetry={() => refetch?.()}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6.5 animate-slide-up">
      <PageHeader
        title="Invoices"
        description={isLoading ? 'Loading bills...' : `${total ?? invoices.length} compliant GST invoice${(total ?? invoices.length) === 1 ? '' : 's'} registered`}
        actions={
          <>
            <Button
              variant="primary"
              size="sm"
              onClick={() => setShowPicker(true)}
              icon={<Plus className="h-4 w-4" />}
            >
              Create Invoice
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowTaxReports(true)}
              icon={<FileSpreadsheet className="h-4 w-4" />}
            >
              GST Tax Report
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleExportCsv}
              icon={<Download className="h-4 w-4" />}
            >
              Export GSTR-1 (CSV)
            </Button>
          </>
        }
      />
      <InvoiceMetricsStrip totalInvoiced={totalInvoiced} totalGst={totalGst} outstanding={outstanding} />

      <Table<Invoice>
        columns={columns}
        data={invoices}
        keyField="id"
        searchable
        search={invoiceSearch}
        onSearchChange={(value) => { setInvoiceSearch(value); setPage(1); }}
        sortKey={sort.key}
        sortDir={sort.dir}
        onSortChange={(key, dir) => { setSort({ key, dir }); setPage(1); }}
        totalCount={total}
        searchPlaceholder="Search invoices by invoice code..."
        emptyState={{
          icon: <FileText className="h-5 w-5" />,
          title: "No Invoices Generated Yet",
          description: "Invoices are generated directly from milestone deliverables inside your project workspaces.",
          action: (
            <Button
              variant="primary"
              size="sm"
              onClick={() => void navigate('/projects')}
              icon={<Briefcase className="h-4 w-4" />}
            >
              View Active Projects
            </Button>
          ),
          tips: [
            "Invoices automatically calculate CGST, SGST, and IGST based on client state.",
            "Each invoice generates a zero-fee dynamic UPI QR code linked to your bank account.",
            "Marking invoices as Paid automatically releases escrowed project deliverables."
          ]
        }}
        loading={isLoading}
      />

      <PaginationFooter page={page} totalPages={totalPages ?? 0} onPage={setPage} />

      <VerifyPaymentDialog
        invoiceToVerify={invoiceToVerify}
        pendingAttempt={pendingAttempt}
        verifying={verifying}
        confirmVerification={() => void confirmVerification()}
        setInvoiceToVerify={setInvoiceToVerify}
        setPendingAttempt={setPendingAttempt}
      />

      <RejectPaymentDialog
        invoiceToReject={invoiceToReject}
        rejectReason={rejectReason}
        setRejectReason={setRejectReason}
        rejecting={rejecting}
        confirmRejection={() => void confirmRejection()}
        setInvoiceToReject={setInvoiceToReject}
      />

      <DeleteInvoiceDialog
        invoiceToDelete={invoiceToDelete}
        deleting={deleting}
        confirmDeleteInvoice={() => void confirmDeleteInvoice()}
        setInvoiceToDelete={setInvoiceToDelete}
      />

      <VoidInvoiceDialog
        invoiceToVoid={invoiceToVoid}
        voiding={voiding}
        confirmVoidInvoice={() => void confirmVoidInvoice()}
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
        saveEditedInvoice={() => void saveEditedInvoice()}
        onLoadVersions={getInvoiceVersions}
      />

      <ProjectPickerDialog
        showPicker={showPicker}
        setShowPicker={setShowPicker}
        projects={projects}
        projectSearch={projectSearch}
        setProjectSearch={setProjectSearch}
        handlePickProject={handlePickProject}
        onViewProjects={() => { setShowPicker(false); void navigate('/projects'); }}
      />

      <TaxReportsModal
        isOpen={showTaxReports}
        onClose={() => setShowTaxReports(false)}
        workspaceId={workspaceId}
      />
    </div>
  );
};
export default InvoicesTemplate;
