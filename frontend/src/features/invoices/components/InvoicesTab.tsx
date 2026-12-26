import React, { useState, useEffect } from 'react';
import { Card } from '@/shared/ui/Card';
import { Button } from '@/shared/ui/Button';
import { Input, CurrencyInput, Textarea, Select } from '@/shared/ui/Input';
import { SUPPORTED_CURRENCIES } from '../tax/TaxTypes';
import { Badge } from '@/shared/ui/Badge';
import { Receipt, PlusCircle, Eye, Copy, MessageSquareShare, Send, Pencil, Trash2 } from 'lucide-react';
import { COMMON_FREELANCE_SAC_CODES } from '../constants/sacCodes';
import { generateInvoiceWhatsAppUrl } from '@/shared/utils/whatsappShare';
import { formatCurrency } from '@/shared/utils/currency';
import type { InvoiceWithItems } from '@/shared/types';
import {
  DeleteInvoiceDialog,
  EditInvoiceDialog,
  type EditItem,
  type InvoiceVersionDisplay,
} from './InvoiceDialogs';

interface InvoicesTabProps {
  invoices: any[];
  projectStatus: string;
  projectBudget: number;
  defaultCurrency?: string;
  onGenerateInvoice: (
    invoiceNo: string,
    amount: number,
    note: string,
    currency?: string,
    exchangeRate?: number,
    sacCode?: string,
    gstRate?: number,
    description?: string,
  ) => Promise<void>;
  invoicePrefix?: string | null;
  invoiceNextNumber?: number | null;
  onShowInvoice: (invoiceId: string) => void;
  onConfirmPayment?: (invoiceId: string) => Promise<void>;
  onIssueInvoice?: (invoiceId: string) => Promise<void>;
  onEditInvoice?: (payload: {
    invoiceId: string;
    invoice_date: string;
    due_date: string;
    notes?: string | null;
    items: {
      description: string;
      quantity: number;
      rate: number;
      gst_rate: number;
      hsn_code?: string | null;
      sac_code?: string | null;
      unit?: string | null;
      cess_rate?: number | null;
      discount_amount?: number | null;
    }[];
  }) => Promise<void>;
  onDeleteInvoice?: (invoiceId: string) => Promise<void>;
  onLoadInvoiceDetails?: (invoiceId: string) => Promise<InvoiceWithItems | null>;
  onLoadInvoiceVersions?: (invoiceId: string) => Promise<InvoiceVersionDisplay[]>;
  /** Zero-auth client portal URL for this invoice's project (legacy static prop). */
  portalUrl?: string | undefined;
  /** Regenerate-to-reveal portal link (raw tokens are never persisted). */
  onGetPortalUrl?: () => Promise<string | undefined>;
}

export const InvoicesTab: React.FC<InvoicesTabProps> = ({
  invoices,
  projectStatus,
  projectBudget,
  defaultCurrency = 'INR',
  onGenerateInvoice,
  onShowInvoice,
  onConfirmPayment,
  onIssueInvoice,
  onEditInvoice,
  onDeleteInvoice,
  onLoadInvoiceDetails,
  onLoadInvoiceVersions,
  invoicePrefix,
  invoiceNextNumber,
  portalUrl,
  onGetPortalUrl,
}) => {
  const generateNewInvoiceNo = (existingInvoices: any[] = invoices) => {
    const year = new Date().getFullYear();
    const prefix = (invoicePrefix?.trim() || 'INV').toUpperCase().replace(/[^A-Z0-9]/g, '') || 'INV';
    const maxSerial = existingInvoices.reduce((max: number, i: any) => {
      const fromField = Number(i.serial_number) || 0;
      const parts = String(i.invoice_number || '').split('-');
      const fromNumber = parts.length >= 3 ? Number.parseInt(parts[2] || '', 10) || 0 : 0;
      return Math.max(max, fromField, fromNumber);
    }, 0);
    let seq = Math.max(maxSerial + 1, Number(invoiceNextNumber) || 0);
    let candidate = `${prefix}-${year}-${String(seq).padStart(3, '0')}`;
    while (existingInvoices.some(i => i.invoice_number === candidate)) {
      seq += 1;
      candidate = `${prefix}-${year}-${String(seq).padStart(3, '0')}`;
    }
    return candidate;
  };

  const getInvoiceSac = (inv: any): string => {
    const firstItem = Array.isArray(inv?.invoice_items) ? inv.invoice_items[0] : null;
    return String(firstItem?.sac_code || firstItem?.hsn_code || '').trim();
  };

  const getDefaultProjectSac = (list: any[] = invoices): string => {
    for (const inv of list) {
      const code = getInvoiceSac(inv);
      if (code) return code;
    }
    return COMMON_FREELANCE_SAC_CODES[0]?.code || '998314';
  };

  const [showGenInvoice, setShowGenInvoice] = useState(false);
  // Blank = auto-generate in InvoiceService (workspace-wide serial +
  // configured prefix/next number). Prefilling a project-scoped guess
  // collided with numbers from other projects and hard-errored.
  const [invoiceNo, setInvoiceNo] = useState('');
  const [invoiceNote, setInvoiceNote] = useState('');
  const [invoiceDescription, setInvoiceDescription] = useState('');
  const [invoiceSacCode, setInvoiceSacCode] = useState(() => getDefaultProjectSac(invoices));
  const [invoiceGstRate, setInvoiceGstRate] = useState('18');
  const [invoiceAmount, setInvoiceAmount] = useState('0');
  const [invoiceCurrency, setInvoiceCurrency] = useState('');
  const [exchangeRate, setExchangeRate] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [issuingId, setIssuingId] = useState<string | null>(null);
  const [invoiceToDelete, setInvoiceToDelete] = useState<InvoiceWithItems | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [invoiceToEdit, setInvoiceToEdit] = useState<InvoiceWithItems | null>(null);
  const [editDate, setEditDate] = useState('');
  const [editDue, setEditDue] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editItems, setEditItems] = useState<EditItem[]>([]);
  const [editSubmitting, setEditSubmitting] = useState(false);
  const activeCurrency = invoiceCurrency || defaultCurrency || 'INR';

  useEffect(() => {
    setInvoiceAmount(String(projectBudget || '0'));
  }, [projectBudget]);

  useEffect(() => {
    setInvoiceSacCode(getDefaultProjectSac(invoices));
    // Sync only when invoices list changes length/first item so typing isn't clobbered.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [invoices.length]);

  const canIssueInvoice = projectStatus !== 'lead' && projectStatus !== 'proposal';

  const handleCreate = async () => {
    try {
      setSubmitting(true);
      const amt = Number.parseFloat(invoiceAmount) || 0;
      const rate = exchangeRate.trim() === '' ? undefined : Number.parseFloat(exchangeRate);
      const sac = invoiceSacCode.trim() || '998314';
      const parsedGst = Number.parseFloat(invoiceGstRate);
      const gst = Number.isFinite(parsedGst) && parsedGst >= 0 ? parsedGst : 18;
      await onGenerateInvoice(
        invoiceNo,
        amt,
        invoiceNote,
        invoiceCurrency || undefined,
        rate,
        sac,
        gst,
        invoiceDescription.trim() || undefined,
      );
      setShowGenInvoice(false);
      setInvoiceNo('');
      setInvoiceDescription('');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDuplicate = (inv: any) => {
    const firstItem = Array.isArray(inv?.invoice_items) ? inv.invoice_items[0] : null;
    setInvoiceNo('');
    setInvoiceAmount(String(inv.total || projectBudget || '0'));
    setInvoiceNote(inv.notes || '');
    setInvoiceDescription(firstItem?.description || '');
    setInvoiceSacCode(getInvoiceSac(inv) || getDefaultProjectSac(invoices));
    setInvoiceGstRate(String(firstItem?.gst_rate ?? 18));
    setInvoiceCurrency(inv.currency || '');
    setExchangeRate(inv.exchange_rate != null && inv.currency && inv.currency !== 'INR' ? String(inv.exchange_rate) : '');
    setShowGenInvoice(true);
  };

  const startEditInvoice = async (inv: any) => {
    const detail = onLoadInvoiceDetails ? ((await onLoadInvoiceDetails(inv.id)) ?? inv) : inv;
    if (!detail) return;
    setInvoiceToEdit(detail as InvoiceWithItems);
    setEditDate(detail.invoice_date || '');
    setEditDue(detail.due_date || '');
    setEditNotes(detail.notes || '');
    setEditItems(
      (detail.invoice_items || []).map((item: any) => ({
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

  const saveEditedInvoice = async () => {
    if (!invoiceToEdit || !onEditInvoice || !editDate || !editDue) return;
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
    if (items.length === 0) return;
    try {
      setEditSubmitting(true);
      await onEditInvoice({
        invoiceId: invoiceToEdit.id,
        invoice_date: editDate,
        due_date: editDue,
        notes: editNotes || null,
        items,
      });
      setInvoiceToEdit(null);
    } finally {
      setEditSubmitting(false);
    }
  };

  const confirmDeleteInvoice = async () => {
    if (!invoiceToDelete || !onDeleteInvoice) return;
    try {
      setDeleting(true);
      await onDeleteInvoice(invoiceToDelete.id);
      setInvoiceToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  const handleWhatsAppShare = async (inv: any) => {
    const link = portalUrl ?? (await onGetPortalUrl?.());
    const url = generateInvoiceWhatsAppUrl({
      invoiceNumber: inv.invoice_number,
      total: inv.total,
      dueDate: inv.due_date,
      portalUrl: link,
    });
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleIssue = async (invoiceId: string) => {
    if (!onIssueInvoice) return;
    try {
      setIssuingId(invoiceId);
      await onIssueInvoice(invoiceId);
    } finally {
      setIssuingId(null);
    }
  };

  const handleConfirmPayment = async (invoiceId: string) => {
    if (!onConfirmPayment) return;
    try {
      setConfirmingId(invoiceId);
      await onConfirmPayment(invoiceId);
    } finally {
      setConfirmingId(null);
    }
  };

  return (
    <div className="space-y-4 animate-slide-up">
      <div className="flex justify-between items-center border-b border-border-subtle pb-3.5 select-none">
        <div>
          <h2 className="text-small font-bold text-foreground m-0 flex items-center gap-1.5">
            <Receipt className="h-4.5 w-4.5 text-primary" />
            <span>Milestone Invoices</span>
          </h2>
          <p className="text-[11px] text-muted-foreground m-0 mt-0.5">Generate compliant GST split receipts and track active payouts.</p>
        </div>
        <Button 
          variant="primary" 
          size="sm" 
          onClick={() => {
            setInvoiceNo('');
            setShowGenInvoice(true);
          }} 
          disabled={!canIssueInvoice}
          icon={<PlusCircle className="h-3.5 w-3.5" />}
        >
          Generate Invoice
        </Button>
      </div>

      {showGenInvoice && (
        <Card className="p-5.5 space-y-4 border-primary/20">
          <h3 className="text-xs font-bold text-foreground m-0">Invoice Specifications</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Invoice Number Reference" placeholder={`Auto-generate (next: ${generateNewInvoiceNo(invoices)})`} value={invoiceNo} onChange={e => setInvoiceNo(e.target.value)} />
            <CurrencyInput label={`Milestone Value (${activeCurrency})`} currency={activeCurrency} value={invoiceAmount} onChange={e => setInvoiceAmount(e.target.value)} />
            <Select label="Currency" value={invoiceCurrency} onChange={e => setInvoiceCurrency(e.target.value)} options={[{ value: '', label: `Default (${defaultCurrency})` }, ...SUPPORTED_CURRENCIES.map((c) => ({ value: c, label: c }))]} />
            {activeCurrency !== 'INR' && (
              <Input label="Exchange Rate (to INR)" type="number" step="any" min="0" placeholder="e.g. 83.5" value={exchangeRate} onChange={e => setExchangeRate(e.target.value)} required />
            )}
          </div>

          {/* SAC Code Selector (applied to the invoice line item HSN/SAC column) */}
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Input
                label="Service SAC / HSN Code"
                placeholder="e.g. 998314"
                value={invoiceSacCode}
                onChange={e => setInvoiceSacCode(e.target.value.replace(/[^A-Za-z0-9]/g, '').slice(0, 12))}
                hint="Defaults from this project's latest invoice"
              />
              <Input
                label="GST Rate (%)"
                type="number"
                min="0"
                max="28"
                step="0.5"
                value={invoiceGstRate}
                onChange={e => setInvoiceGstRate(e.target.value)}
              />
              <Input
                label="Line Item Description"
                placeholder="e.g. Project milestone"
                value={invoiceDescription}
                onChange={e => setInvoiceDescription(e.target.value)}
              />
            </div>

            <div>
              <p className="block text-[11px] font-semibold text-muted-foreground mb-1.5">
                Quick Select Project SAC Code (GST Compliance)
              </p>
              <div className="flex flex-wrap gap-1.5">
                {COMMON_FREELANCE_SAC_CODES.map(sac => {
                  const selected = invoiceSacCode.trim() === sac.code;
                  return (
                    <button
                      key={sac.code}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => {
                        setInvoiceSacCode(sac.code);
                        setInvoiceGstRate(String(sac.defaultGstRate));
                        setInvoiceDescription(prev => {
                          const trimmed = prev.trim();
                          const isPresetLabel = COMMON_FREELANCE_SAC_CODES.some(p => p.description === trimmed);
                          return !trimmed || isPresetLabel ? sac.description : prev;
                        });
                      }}
                      className={`text-[11px] px-2.5 py-1 rounded-md border transition-colors cursor-pointer text-left ${
                        selected
                          ? 'border-primary bg-primary-subtle text-primary font-semibold'
                          : 'border-border bg-surface hover:border-primary/40 hover:text-primary'
                      }`}
                    >
                      <span className="font-mono font-bold">{sac.code}</span> - {sac.category}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <Textarea label="Invoice Public Memo / Bank details" placeholder="E.g., Payment due within 30 days. Bank: HDFC Bank, A/C: 5010049281, IFSC: HDFC0000123" value={invoiceNote} onChange={e => setInvoiceNote(e.target.value)} />
          <div className="flex justify-end gap-2 border-t border-border pt-4 mt-2">
            <Button variant="ghost" size="sm" onClick={() => setShowGenInvoice(false)}>Cancel</Button>
            <Button variant="primary" size="sm" onClick={handleCreate} disabled={!canIssueInvoice} loading={submitting}>Compute & Create splits</Button>
          </div>
          {!canIssueInvoice && (
            <p className="text-xs text-warning m-0">Invoices can be issued after proposal approval.</p>
          )}
        </Card>
      )}

      {invoices.length === 0 ? (
        <div className="border border-dashed border-border rounded-lg p-8 text-center text-small text-muted-foreground bg-surface/10 select-none">
          No invoices generated yet for this project.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {invoices.map(inv => (
            <Card key={inv.id} className="p-5 flex flex-col justify-between hover:border-muted-foreground/20 transition">
              <div className="space-y-3">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-small font-bold m-0 font-mono text-primary">{inv.invoice_number}</p>
                    <span className="text-[10px] text-muted-foreground mt-0.5 block select-none">
                      Issued: {inv.invoice_date}
                      {getInvoiceSac(inv) ? ` · SAC ${getInvoiceSac(inv)}` : ''}
                    </span>
                  </div>
                  <Badge variant={inv.status === 'paid' ? 'success' : inv.status === 'pending_verification' ? 'warning' : 'primary'} size="sm">{inv.status}</Badge>
                </div>
                <div className="border-t border-border-subtle pt-3.5 flex justify-between items-baseline select-text gap-2">
                  <span className="text-[10px] font-bold text-muted-foreground select-none">
                    Total Value ({inv.currency || 'INR'})
                  </span>
                  <div className="text-right">
                    <span className="text-base font-bold text-foreground font-mono tabular-amount">
                      {inv.total != null ? formatCurrency(inv.total, inv.currency || 'INR') : '—'}
                    </span>
                    {inv.currency && inv.currency !== 'INR' && inv.inr_total != null && (
                      <span className="block text-[10px] text-muted-foreground font-mono tabular-amount">
                        ≈ {formatCurrency(Number(inv.inr_total), 'INR')}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 mt-4">
                {inv.status !== 'draft' && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void handleWhatsAppShare(inv)}
                    icon={<MessageSquareShare className="h-3 w-3 text-success" />}
                    title="Share invoice on WhatsApp"
                  >
                    WhatsApp
                  </Button>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleDuplicate(inv)}
                  icon={<Copy className="h-3 w-3" />}
                  title="Clone invoice specifications"
                >
                  Duplicate
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onShowInvoice(inv.id)}
                  className="grow text-xs font-semibold"
                  title="Open invoice in your workspace (does not notify client or mark as viewed)"
                  icon={<Eye className="h-3.5 w-3.5" />}
                >
                  {inv.status === 'draft' ? 'Preview' : 'View'}
                </Button>
                {inv.status === 'draft' && onEditInvoice && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void startEditInvoice(inv)}
                    icon={<Pencil className="h-3 w-3" />}
                    title="Edit draft invoice"
                  >
                    Edit
                  </Button>
                )}
                {inv.status === 'draft' && onDeleteInvoice && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setInvoiceToDelete(inv as InvoiceWithItems)}
                    className="text-destructive hover:border-destructive/40"
                    icon={<Trash2 className="h-3 w-3" />}
                    title="Delete draft invoice"
                  >
                    Delete
                  </Button>
                )}
                {inv.status === 'draft' && onIssueInvoice && (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => void handleIssue(inv.id)}
                    loading={issuingId === inv.id}
                    className="grow text-xs font-semibold"
                    title="Issue to client (makes it visible and payable in the portal)"
                    icon={<Send className="h-3.5 w-3.5" />}
                  >
                    Issue to Client
                  </Button>
                )}
                {inv.status === 'pending_verification' && onConfirmPayment && (
                  <Button 
                    variant="primary" 
                    size="sm" 
                    onClick={() => handleConfirmPayment(inv.id)} 
                    loading={confirmingId === inv.id}
                    className="grow text-xs font-semibold"
                  >
                    Confirm Payment
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      <DeleteInvoiceDialog
        invoiceToDelete={invoiceToDelete}
        deleting={deleting}
        confirmDeleteInvoice={() => void confirmDeleteInvoice()}
        setInvoiceToDelete={setInvoiceToDelete}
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
        {...(onLoadInvoiceVersions ? { onLoadVersions: onLoadInvoiceVersions } : {})}
      />
    </div>
  );
};
