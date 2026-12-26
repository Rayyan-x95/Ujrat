import { useEffect, useState, type Dispatch, type SetStateAction } from 'react';
import { Dialog } from '@/shared/ui/Dialog';
import { Button } from '@/shared/ui/Button';
import { Metric } from '@/shared/ui/Card';
import { Input, Textarea, CurrencyInput } from '@/shared/ui/Input';
import { formatCurrency } from '@/shared/utils/currency';
import type { Invoice, InvoiceWithItems, ProjectWithClient } from '@/shared/types';
import { AlertCircle, TrendingUp, ShieldCheck, X, Plus } from 'lucide-react';

export interface InvoiceVersionDisplay {
  id: string;
  version: number;
  created_at: string;
  invoice_data: { status?: string; total?: number; invoice_number?: string; currency?: string } | null;
}

export interface PendingAttempt {
  utr_number: string;
  amount: number;
  screenshot_url: string | null;
  notes: string | null;
}

export interface EditItem {
  id: string;
  description: string;
  quantity: string;
  rate: string;
  gst_rate: string;
  hsn_code: string;
  unit: string;
  cess_rate: string;
  discount_amount: string;
}

export function InvoiceMetricsStrip({
  totalInvoiced,
  totalGst,
  outstanding,
}: {
  totalInvoiced: number;
  totalGst: number;
  outstanding: number;
}) {
  return (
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
  );
}

export function VerifyPaymentDialog({
  invoiceToVerify,
  pendingAttempt,
  verifying,
  confirmVerification,
  setInvoiceToVerify,
  setPendingAttempt,
}: {
  invoiceToVerify: Invoice | null;
  pendingAttempt: PendingAttempt | null;
  verifying: boolean;
  confirmVerification: () => void;
  setInvoiceToVerify: Dispatch<SetStateAction<Invoice | null>>;
  setPendingAttempt: Dispatch<SetStateAction<PendingAttempt | null>>;
}) {
  return (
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
              <span className="font-mono font-bold text-foreground">{invoiceToVerify?.total != null ? formatCurrency(invoiceToVerify.total, invoiceToVerify.currency || 'INR') : '—'}</span>
            </div>
            {pendingAttempt && (
              <>
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Claim Amount:</span>
                  <span className="font-mono font-bold text-success">{formatCurrency(pendingAttempt.amount, invoiceToVerify?.currency || 'INR')}</span>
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
                {pendingAttempt.screenshot_url && /^https?:\/\//i.test(pendingAttempt.screenshot_url) && (
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">Screenshot:</span>
                    <a href={pendingAttempt.screenshot_url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline font-medium">View proof</a>
                  </div>
                )}
              </>
            )}
          </div>
          <p className="text-small text-muted-foreground leading-relaxed">
            Verifying this payment updates the invoice balance and revenue metrics. A payment covering the full total releases payment-gated project deliverables for the client.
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
  );
}

export function RejectPaymentDialog({
  invoiceToReject,
  rejectReason,
  setRejectReason,
  rejecting,
  confirmRejection,
  setInvoiceToReject,
}: {
  invoiceToReject: Invoice | null;
  rejectReason: string;
  setRejectReason: Dispatch<SetStateAction<string>>;
  rejecting: boolean;
  confirmRejection: () => void;
  setInvoiceToReject: Dispatch<SetStateAction<Invoice | null>>;
}) {
  return (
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
  );
}

export function DeleteInvoiceDialog({
  invoiceToDelete,
  deleting,
  confirmDeleteInvoice,
  setInvoiceToDelete,
}: {
  invoiceToDelete: InvoiceWithItems | null;
  deleting: boolean;
  confirmDeleteInvoice: () => void;
  setInvoiceToDelete: Dispatch<SetStateAction<InvoiceWithItems | null>>;
}) {
  return (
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
  );
}

export function VoidInvoiceDialog({
  invoiceToVoid,
  voiding,
  confirmVoidInvoice,
  setInvoiceToVoid,
}: {
  invoiceToVoid: Invoice | null;
  voiding: boolean;
  confirmVoidInvoice: () => void;
  setInvoiceToVoid: Dispatch<SetStateAction<Invoice | null>>;
}) {
  return (
      <Dialog
        open={!!invoiceToVoid}
        onClose={() => setInvoiceToVoid(null)}
        title="Void / Cancel Invoice"
        size="sm"
      >
        <div className="space-y-4 pt-1">
          <p className="text-small text-muted-foreground leading-relaxed">
            Void invoice <strong className="text-foreground font-mono">{invoiceToVoid?.invoice_number}</strong>? Cancelled invoices stay in your records for GST compliance and cannot be reopened or paid.
          </p>
          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button variant="ghost" size="sm" onClick={() => setInvoiceToVoid(null)} type="button">
              Cancel
            </Button>
            <Button variant="danger" size="sm" onClick={confirmVoidInvoice} loading={voiding}>
              Void Invoice
            </Button>
          </div>
        </div>
      </Dialog>
  );
}

export function EditInvoiceDialog({
  invoiceToEdit,
  setInvoiceToEdit,
  editDate,
  setEditDate,
  editDue,
  setEditDue,
  editItems,
  setEditItems,
  editNotes,
  setEditNotes,
  editSubmitting,
  saveEditedInvoice,
  onLoadVersions,
}: {
  invoiceToEdit: InvoiceWithItems | null;
  setInvoiceToEdit: Dispatch<SetStateAction<InvoiceWithItems | null>>;
  editDate: string;
  setEditDate: Dispatch<SetStateAction<string>>;
  editDue: string;
  setEditDue: Dispatch<SetStateAction<string>>;
  editItems: EditItem[];
  setEditItems: Dispatch<SetStateAction<EditItem[]>>;
  editNotes: string;
  setEditNotes: Dispatch<SetStateAction<string>>;
  editSubmitting: boolean;
  saveEditedInvoice: () => void;
  onLoadVersions?: (invoiceId: string) => Promise<InvoiceVersionDisplay[]>;
}) {
  const [versions, setVersions] = useState<InvoiceVersionDisplay[]>([]);
  const editingId = invoiceToEdit?.id;
  const editCurrency = invoiceToEdit?.currency || 'INR';
  useEffect(() => {
    if (!editingId || !onLoadVersions) { setVersions([]); return; }
    let cancelled = false;
    onLoadVersions(editingId)
      .then((rows) => { if (!cancelled) setVersions(rows); })
      .catch(() => { if (!cancelled) setVersions([]); });
    return () => { cancelled = true; };
  }, [editingId, onLoadVersions]);
  return (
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
                  <CurrencyInput label={idx === 0 ? `Rate (${editCurrency})` : ''} currency={editCurrency} value={line.rate} onChange={e => setEditItems(editItems.map((l, i) => i === idx ? { ...l, rate: e.target.value } : l))} />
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
                    <Input label={idx === 0 ? `Discount (${editCurrency})` : ''} type="number" min="0" value={line.discount_amount} onChange={e => setEditItems(editItems.map((l, i) => i === idx ? { ...l, discount_amount: e.target.value } : l))} />
                  </div>
                </div>
              </div>
            ))}
            <Button type="button" variant="outline" size="sm" onClick={() => setEditItems([...editItems, { id: crypto.randomUUID(), description: '', quantity: '1', rate: '0', gst_rate: '18', hsn_code: '', unit: 'NOS', cess_rate: '0', discount_amount: '0' }])} icon={<Plus className="h-3.5 w-3.5" />}>
              Add Line
            </Button>
          </div>

          <Textarea label="Notes" placeholder="Invoice notes / bank details" value={editNotes} onChange={e => setEditNotes(e.target.value)} />

          {versions.length > 0 && (
            <div className="space-y-1.5">
              <span className="block text-[11px] font-semibold text-muted-foreground">Saved snapshots</span>
              <ul className="space-y-1">
                {versions.map((v) => (
                  <li key={v.id} className="text-xs text-muted-foreground">
                    v{v.version} · {new Date(v.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    {v.invoice_data?.status && <> · {v.invoice_data.status}</>}
                    {v.invoice_data?.total != null && <> · {formatCurrency(Number(v.invoice_data.total), v.invoice_data.currency || editCurrency)}</>}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button variant="ghost" size="sm" onClick={() => setInvoiceToEdit(null)} type="button">Cancel</Button>
            <Button variant="primary" size="sm" onClick={saveEditedInvoice} loading={editSubmitting} disabled={!editDate || !editDue}>
              Save & Recalculate
            </Button>
          </div>
        </div>
      </Dialog>
  );
}

export function ProjectPickerDialog({
  showPicker,
  setShowPicker,
  projects,
  projectSearch,
  setProjectSearch,
  handlePickProject,
  onViewProjects,
}: {
  showPicker: boolean;
  setShowPicker: Dispatch<SetStateAction<boolean>>;
  projects: ProjectWithClient[];
  projectSearch: string;
  setProjectSearch: Dispatch<SetStateAction<string>>;
  handlePickProject: (id: string) => void;
  onViewProjects: () => void;
}) {
  return (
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
            <div className="flex flex-col gap-3 items-start">
              <p className="text-small text-muted-foreground m-0">No projects yet. Create a project first, then generate an invoice from it.</p>
              <Button variant="primary" size="sm" onClick={onViewProjects}>View Projects</Button>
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
  );
}
