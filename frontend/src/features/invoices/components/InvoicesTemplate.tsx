import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import type { ColumnDef } from '@/shared/ui/Table';
import Table, { PaginationFooter } from '@/shared/ui/Table';
import { LoadErrorCard } from '@/shared/ui/Feedback';
import { InvoiceStatusBadge, Badge } from '@/shared/ui/Badge';
import { Button } from '@/shared/ui/Button';
import { Metric } from '@/shared/ui/Card';
import { PageHeader } from '@/shared/ui/PageHeader';
import { Dialog } from '@/shared/ui/Dialog';
import { useInvoices } from '@/features/invoices';
import { InvoiceService } from '@/features/invoices/services/InvoiceService';
import { PaymentRepository } from '@/features/payments/repositories/PaymentRepository';
import { useWorkspaceSettings } from '@/features/settings';
import { track } from '@/shared/lib/analytics';
import type { Invoice, InvoiceWithItems } from '@/shared/types';
import { Printer, Check, Link, AlertCircle, TrendingUp, ShieldCheck, Download, MessageSquareShare, FileSpreadsheet, FileText, Briefcase, Copy, Share2, Plus, Pencil, Trash2, X, Mail } from 'lucide-react';
import { Input, Textarea, CurrencyInput } from '@/shared/ui/Input';
import { useProjects } from '@/features/projects';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';
import { createGstr1CsvWriter } from '@/shared/utils/csvExport';
import { generateInvoiceWhatsAppUrl } from '@/shared/utils/whatsappShare';
import { formatIndianDate } from '@/shared/utils/date';
import { formatCurrency } from '@/shared/utils/currency';
import { TaxReportsModal } from './TaxReportsModal';
import { OverflowMenu } from '@/shared/ui/Menu';
import type { OverflowMenuItem } from '@/shared/ui/Menu';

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
  const { projects } = useProjects(workspaceId, profileId, { pageSize: 1000, search: debouncedProjectSearch || undefined, enabled: showPicker });
  const [page, setPage] = useState(1);
  const [invoiceSearch, setInvoiceSearch] = useState('');
  const [sort, setSort] = useState<{ key: string | null; dir: 'asc' | 'desc' | null }>({ key: null, dir: null });
  const debouncedInvoiceSearch = useDebouncedValue(invoiceSearch);
  const { invoices, isLoading, error, refetch, metrics, total, totalPages, rejectPayment, verifyPayment, issueInvoice, editInvoice, removeInvoice, getInvoiceDetails, regeneratePortalToken, generateUpiLink } = useInvoices(workspaceId, profileId, { page, search: debouncedInvoiceSearch, sortBy: sort.key ?? undefined, sortOrder: sort.dir ?? undefined });
  const { settings, isLoading: settingsLoading } = useWorkspaceSettings(workspaceId, profileId);
  const vpa = settings?.upi_id ?? null;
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
      const first = await InvoiceService.listInvoices(workspaceId, { page: 1, pageSize: 1000 });
      if (first.success === false) throw first.error;
      const csv = createGstr1CsvWriter();
      csv.append(first.data.data.filter(i => issued.includes(i.status)));
      const totalPages = first.data.totalPages || 1;
      for (let start = 2; start <= totalPages; start += 5) {
        const batch = await Promise.all(
          Array.from({ length: Math.min(5, totalPages - start + 1) }, (_, i) => InvoiceService.listInvoices(workspaceId, { page: start + i, pageSize: 1000 }))
        );
        for (const res of batch) {
          if (res.success === false) throw res.error;
          csv.append(res.data.data.filter(i => issued.includes(i.status)));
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
    // /invoices route. Tokens are hashed at rest, so mint a fresh link for
    // the share (issue-and-copy; the previous link keeps a 30-day grace window).
    let portalUrl: string | undefined;
    try {
      const tokenRes = await regeneratePortalToken(row.project_id);
      if (tokenRes.success && tokenRes.data) {
        portalUrl = `${window.location.origin}/portal/${tokenRes.data}`;
      }
    } catch {
      // Without a link, the message still sends (invoice details only).
    }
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

  const handlePrintInvoice = useCallback(async (row: InvoiceWithItems) => {
    try {
      const tokenRes = await regeneratePortalToken(row.project_id);
      if (!tokenRes.success) throw tokenRes.error || new Error('Could not open print view');
      if (!tokenRes.data) throw new Error('Could not open print view');
      window.open(`/portal/${tokenRes.data}/invoice/${row.id}/print`, '_blank', 'noopener,noreferrer');
    } catch (e: any) {
      addToast('error', 'Print Failed', e?.message || 'Could not open print view');
    }
  }, [regeneratePortalToken, addToast]);

  const handleEmailInvoice = useCallback(async (row: InvoiceWithItems) => {
    if (emailingId) return;
    try {
      setEmailingId(row.id);
      const res = await InvoiceService.emailInvoiceToClient(row.id);
      if (res.success === false) throw res.error;
      track('invoice_emailed');
      addToast('success', 'Invoice Emailed', `${row.invoice_number} was emailed to your client with a portal link.`);
    } catch (e) {
      addToast('error', 'Email Failed', (e as Error).message);
    } finally {
      setEmailingId(null);
    }
  }, [emailingId, addToast]);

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
      render: row => <span className="font-mono text-xs text-primary font-semibold whitespace-nowrap">{row.invoice_number}</span>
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
      render: row => <span className="font-semibold text-foreground font-mono">{formatCurrency(row.total)}</span>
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
          { label: 'View details', icon: <Link className="h-3.5 w-3.5" />, onClick: () => onShowInvoiceDetail(row.id) },
          { label: 'Print', icon: <Printer className="h-3.5 w-3.5" />, onClick: () => void handlePrintInvoice(row) },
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
        }
        if (row.status === 'pending_verification') {
          secondary.push(
            { label: 'Reject payment', icon: <X className="h-3.5 w-3.5" />, danger: true, onClick: () => setInvoiceToReject(row) },
          );
        }
        return (
          <div className="flex min-w-max gap-1 justify-end items-center">
            {row.status === 'draft' && (
              <Button variant="primary" size="sm" className="min-h-[44px] min-w-[44px] whitespace-nowrap flex-none" onClick={() => void handleIssueInvoice(row)} loading={issuingId === row.id} icon={<Check className="h-3 w-3" />} title="Issue to client (makes it visible and payable in the portal)">
                Issue
              </Button>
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

      {/* Architectural 3-Card Financial Bento Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 select-none">
        <div className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-3">
          <Metric label="Total Invoiced" value={formatCurrency(totalInvoiced)} hint="Net + GST" />
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-primary bg-primary-subtle border border-primary/15 px-2.5 py-0.5 rounded-full">
            Aggregate pipeline
          </span>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-3">
          <Metric label="GST Collected" value={formatCurrency(totalGst)} hint="CGST + SGST / IGST split" />
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-success bg-success-subtle border border-success/20 px-2.5 py-0.5 rounded-full">
            <TrendingUp className="h-3 w-3" />
            Tax liability compliance
          </span>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-3">
          <Metric label="Outstanding" value={formatCurrency(outstanding)} hint="Awaiting client settlement" />
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-warning bg-warning-subtle border border-warning/25 px-2.5 py-0.5 rounded-full">
            <AlertCircle className="h-3 w-3" />
            Unpaid balance
          </span>
        </div>
      </div>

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

      {/* Confirmation Dialog for Verifying Invoice Settlement */}
      <Dialog
        open={!!invoiceToVerify}
        onClose={() => { setInvoiceToVerify(null); setPendingAttempt(null); }}
        title="Confirm Payment Settlement"
        size="sm"
      >
        <div className="space-y-4 pt-1">
          <div className="p-3.5 border border-border bg-surface rounded-lg space-y-1.5 text-small">
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Invoice Number:</span>
              <span className="font-mono font-semibold text-primary">{invoiceToVerify?.invoice_number}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Total Amount:</span>
              <span className="font-mono font-bold text-foreground">{invoiceToVerify?.total != null ? formatCurrency(invoiceToVerify.total) : '—'}</span>
            </div>
            {pendingAttempt && (
              <>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Claim Amount:</span>
                  <span className="font-mono font-bold text-success">{formatCurrency(pendingAttempt.amount)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">UTR Number:</span>
                  <span className="font-mono font-semibold text-foreground">{pendingAttempt.utr_number}</span>
                </div>
                {pendingAttempt.notes && (
                  <div className="flex justify-between items-start gap-4">
                    <span className="text-muted-foreground shrink-0">Client Notes:</span>
                    <span className="text-foreground text-right">{pendingAttempt.notes}</span>
                  </div>
                )}
                {pendingAttempt.screenshot_url && (
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">Screenshot:</span>
                    <a href={pendingAttempt.screenshot_url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline font-medium">View proof</a>
                  </div>
                )}
              </>
            )}
          </div>
          <p className="text-small text-muted-foreground leading-relaxed">
            Verifying this payment updates the invoice balance and revenue metrics. A payment covering the full total releases escrowed project deliverables for the client.
          </p>
          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button variant="ghost" size="sm" onClick={() => setInvoiceToVerify(null)} type="button">
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={confirmVerification} loading={verifying} icon={<ShieldCheck className="h-4 w-4" />}>
              Confirm Payment
            </Button>
          </div>
        </div>
      </Dialog>

      {/* Confirmation Dialog for Rejecting a Payment Attempt */}
      <Dialog
        open={!!invoiceToReject}
        onClose={() => setInvoiceToReject(null)}
        title="Reject Payment Attempt"
        size="sm"
      >
        <div className="space-y-4 pt-1">
          <p className="text-small text-muted-foreground leading-relaxed">
            Reject the payment submitted for <strong className="text-foreground font-mono">{invoiceToReject?.invoice_number}</strong>? The invoice returns to its unpaid state and the client can submit the payment again.
          </p>
          <Textarea
            label="Reason (optional)"
            placeholder="e.g. UTR not found in bank statement"
            value={rejectReason}
            onChange={e => setRejectReason(e.target.value)}
          />
          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button variant="ghost" size="sm" onClick={() => setInvoiceToReject(null)} type="button">
              Cancel
            </Button>
            <Button variant="danger" size="sm" onClick={confirmRejection} loading={rejecting} icon={<X className="h-4 w-4" />}>
              Reject Payment
            </Button>
          </div>
        </div>
      </Dialog>

      {/* Confirmation Dialog for Deleting a Draft Invoice */}
      <Dialog
        open={!!invoiceToDelete}
        onClose={() => setInvoiceToDelete(null)}
        title="Delete Draft Invoice"
        size="sm"
      >
        <div className="space-y-4 pt-1">
          <p className="text-small text-muted-foreground leading-relaxed">
            Delete draft invoice <strong className="text-foreground font-mono">{invoiceToDelete?.invoice_number}</strong>? This cannot be undone.
          </p>
          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button variant="ghost" size="sm" onClick={() => setInvoiceToDelete(null)} type="button">
              Cancel
            </Button>
            <Button variant="danger" size="sm" onClick={confirmDeleteInvoice} loading={deleting}>
              Delete Invoice
            </Button>
          </div>
        </div>
      </Dialog>

      {/* Edit Draft Invoice Dialog */}
      <Dialog
        open={!!invoiceToEdit}
        onClose={() => setInvoiceToEdit(null)}
        title={`Edit Invoice ${invoiceToEdit?.invoice_number ?? ''}`}
        description="Draft only — totals are recalculated with the GST engine on save."
        size="lg"
      >
        <div className="space-y-4 pt-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Issue Date" type="date" value={editDate} onChange={e => setEditDate(e.target.value)} required />
            <Input label="Due Date" type="date" value={editDue} onChange={e => setEditDue(e.target.value)} required />
          </div>

          <div className="space-y-2">
            <span className="block text-[11px] font-semibold text-muted-foreground">Line Items</span>
            {editItems.map((line, idx) => (
              <div key={line.id} className="space-y-1.5 rounded-md border border-border/60 p-2">
                <div className="grid grid-cols-12 gap-2 items-end">
                <div className="col-span-12 sm:col-span-4">
                  <Input label={idx === 0 ? 'Description' : ''} placeholder="Service description" value={line.description} onChange={e => setEditItems(editItems.map((l, i) => i === idx ? { ...l, description: e.target.value } : l))} />
                </div>
                <div className="col-span-3 sm:col-span-2">
                  <Input label={idx === 0 ? 'Qty' : ''} type="number" min="0" value={line.quantity} onChange={e => setEditItems(editItems.map((l, i) => i === idx ? { ...l, quantity: e.target.value } : l))} />
                </div>
                <div className="col-span-4 sm:col-span-3">
                  <CurrencyInput label={idx === 0 ? 'Rate (INR)' : ''} value={line.rate} onChange={e => setEditItems(editItems.map((l, i) => i === idx ? { ...l, rate: e.target.value } : l))} />
                </div>
                <div className="col-span-3 sm:col-span-2">
                  <Input label={idx === 0 ? 'GST %' : ''} type="number" min="0" value={line.gst_rate} onChange={e => setEditItems(editItems.map((l, i) => i === idx ? { ...l, gst_rate: e.target.value } : l))} />
                </div>
                <div className="col-span-2 sm:col-span-1 flex justify-end">
                  <Button type="button" variant="ghost" size="sm" onClick={() => setEditItems(editItems.filter((_, i) => i !== idx))} icon={<X className="h-3.5 w-3.5" />} title="Remove line" />
                </div>
                </div>
                <div className="grid grid-cols-12 gap-2 items-end">
                  <div className="col-span-5 sm:col-span-4">
                    <Input label={idx === 0 ? 'HSN / SAC' : ''} placeholder="998314" value={line.hsn_code} onChange={e => setEditItems(editItems.map((l, i) => i === idx ? { ...l, hsn_code: e.target.value } : l))} />
                  </div>
                  <div className="col-span-3 sm:col-span-3">
                    <Input label={idx === 0 ? 'Unit' : ''} placeholder="NOS" value={line.unit} onChange={e => setEditItems(editItems.map((l, i) => i === idx ? { ...l, unit: e.target.value } : l))} />
                  </div>
                  <div className="col-span-2 sm:col-span-2">
                    <Input label={idx === 0 ? 'Cess %' : ''} type="number" min="0" value={line.cess_rate} onChange={e => setEditItems(editItems.map((l, i) => i === idx ? { ...l, cess_rate: e.target.value } : l))} />
                  </div>
                  <div className="col-span-2 sm:col-span-3">
                    <Input label={idx === 0 ? 'Discount (INR)' : ''} type="number" min="0" value={line.discount_amount} onChange={e => setEditItems(editItems.map((l, i) => i === idx ? { ...l, discount_amount: e.target.value } : l))} />
                  </div>
                </div>
              </div>
            ))}
            <Button type="button" variant="outline" size="sm" onClick={() => setEditItems([...editItems, { id: crypto.randomUUID(), description: '', quantity: '1', rate: '0', gst_rate: '18', hsn_code: '', unit: 'NOS', cess_rate: '0', discount_amount: '0' }])} icon={<Plus className="h-3.5 w-3.5" />}>
              Add Line
            </Button>
          </div>

          <Textarea label="Notes" placeholder="Invoice notes / bank details" value={editNotes} onChange={e => setEditNotes(e.target.value)} />

          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button variant="ghost" size="sm" onClick={() => setInvoiceToEdit(null)} type="button">Cancel</Button>
            <Button variant="primary" size="sm" onClick={saveEditedInvoice} loading={editSubmitting} disabled={!editDate || !editDue}>
              Save & Recalculate
            </Button>
          </div>
        </div>
      </Dialog>

      {/* Project Picker for 2-click invoice creation */}
      <Dialog
        open={showPicker}
        onClose={() => setShowPicker(false)}
        title="Select a Project to Generate Invoice"
        description="Invoices are generated from a project workspace — pick one to continue."
        size="md"
      >
        <div className="space-y-2 pt-1">
          <Input label="Search projects" placeholder="Type to filter projects" value={projectSearch} onChange={e => setProjectSearch(e.target.value)} />
          {projects.length === 0 ? (
            <div className="space-y-3">
              <p className="text-small text-muted-foreground m-0">No projects yet. Create a project first, then generate an invoice from it.</p>
              <Button variant="primary" size="sm" onClick={() => { setShowPicker(false); void navigate('/projects'); }}>View Projects</Button>
            </div>
          ) : (
            projects.map(p => (
              <button
                key={p.id}
                type="button"
                onClick={() => handlePickProject(p.id)}
                className="w-full text-left p-3 border border-border rounded-lg hover:border-primary/40 hover:bg-surface transition-colors cursor-pointer"
              >
                <p className="text-small font-semibold text-foreground m-0">{p.name}</p>
                <p className="text-[11px] text-muted-foreground m-0">{p.clients?.name || 'No client'} • {formatCurrency(p.budget || 0)}</p>
              </button>
            ))
          )}
        </div>
      </Dialog>

      {/* GSTR-1 & Tax Reports Interactive Breakdown Modal */}
      <TaxReportsModal
        isOpen={showTaxReports}
        onClose={() => setShowTaxReports(false)}
        workspaceId={workspaceId}
      />
    </div>
  );
};
export default InvoicesTemplate;
