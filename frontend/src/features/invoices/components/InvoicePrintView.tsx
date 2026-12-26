import React, { useEffect, useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import type { PortalData } from '@/features/portal/services/PortalService';
import { PortalService } from '@/features/portal/services/PortalService';
import { Spinner } from '@/shared/ui/Feedback';
import { Button } from '@/shared/ui/Button';
import { QRCodeSVG } from 'qrcode.react';
import { TDS_SECTIONS } from '@/features/invoices/tax/TaxTypes';
import { PaymentService } from '@/features/payments/services/PaymentService';
import { formatCurrency, numberToIndianRupeeWords } from '@/shared/utils/currency';
import { formatIndianDate } from '@/shared/utils/date';
import { StorageService } from '@/features/settings/services/StorageService';

export interface TaxInvoiceSheetProps {
  invoice: any;
  projectName: string;
  client?: {
    name?: string | null;
    company?: string | null;
    billing_address?: string | null;
    address?: string | null;
    phone?: string | null;
    state?: string | null;
    pan?: string | null;
  } | null;
  settings?: {
    company_name?: string | null;
    address?: string | null;
    phone?: string | null;
    state?: string | null;
    logo_url?: string | null;
    upi_id?: string | null;
    bank_name?: string | null;
    bank_account_no?: string | null;
    bank_ifsc?: string | null;
  } | null;
  className?: string;
}

export const TaxInvoiceSheet: React.FC<TaxInvoiceSheetProps> = ({
  invoice,
  projectName,
  client,
  settings,
  className = '',
}) => {
  // Party/payment details come from the invoice snapshot taken at issue
  // time (fill_invoice_snapshot trigger). Live settings/client rows are
  // only a fallback for rows created before snapshots existed.
  const snap = invoice as any;
  const hasSnapshot = snap.freelancer_name != null || snap.client_name != null;
  const supplierName = hasSnapshot ? (snap.freelancer_name || 'Freelancer / Studio') : (settings?.company_name || 'Freelancer / Studio');
  const supplierAddress = hasSnapshot ? snap.freelancer_address : settings?.address;
  const supplierPhone = hasSnapshot ? snap.freelancer_phone : settings?.phone;
  const supplierState = invoice.freelancer_state || settings?.state;
  const billName = hasSnapshot ? snap.client_name : client?.name;
  const billCompany = hasSnapshot ? snap.client_company : client?.company;
  const billAddress = hasSnapshot ? snap.client_address : (client?.billing_address || client?.address);
  const billPhone = hasSnapshot ? snap.client_phone : client?.phone;
  const supplierLogo = StorageService.publicUrl('branding', settings?.logo_url);
  const billState = invoice.client_state || client?.state;
  const snapUpiId = hasSnapshot ? snap.upi_id : settings?.upi_id;
  const snapBankName = hasSnapshot ? snap.bank_name : settings?.bank_name;
  const snapBankAccount = hasSnapshot ? snap.bank_account_no : settings?.bank_account_no;
  const snapBankIfsc = hasSnapshot ? snap.bank_ifsc : settings?.bank_ifsc;

  // Every printed figure comes from the stored invoice columns. Recomputing
  // here would rewrite an issued invoice from today's client/settings rows -
  // a client that registered later, or a line discount, silently changed the
  // printed amounts.
  const lineItems = ((invoice.invoice_items || []) as any[]).map((item) => ({
    description: item.description,
    hsn_code: item.hsn_code,
    sac_code: item.sac_code ?? null,
    unit: item.unit || 'NOS',
    quantity: Number(item.quantity || 0),
    rate: Number(item.rate || 0),
    gst_rate: Number(item.gst_rate || 0),
    taxable_amount: Number(item.taxable_amount || 0),
    line_total: Number(item.line_total ?? item.amount ?? 0),
  }));

  const supplyType = (invoice.supply_type as any) || 'taxable';
  const placeOfSupply = supplyType.startsWith('zero_rated')
    ? 'export'
    : supplyType.startsWith('sez')
      ? 'sez'
      : invoice.is_interstate ? 'inter_state' : 'intra_state';

  const declarations: string[] = [];
  if (invoice.tax_scheme === 'composition') {
    declarations.push('COMPOSITION TAXABLE PERSON, NOT ELIGIBLE TO COLLECT TAX ON SUPPLIES.');
  }
  if (invoice.is_reverse_charge) {
    declarations.push('TAX ON THIS INVOICE IS PAYABLE ON REVERSE CHARGE BASIS BY THE RECIPIENT OF SUPPLY.');
  }
  if (supplyType === 'zero_rated_lut') {
    declarations.push(`SUPPLY MEANT FOR EXPORT UNDER BOND OR LETTER OF UNDERTAKING (LUT NO: ${invoice.lut_number}) WITHOUT PAYMENT OF INTEGRATED TAX.`);
  } else if (supplyType === 'zero_rated_non_lut') {
    declarations.push('SUPPLY MEANT FOR EXPORT ON PAYMENT OF INTEGRATED TAX.');
  } else if (supplyType === 'sez_without_tax') {
    declarations.push(`SUPPLY TO SEZ DEVELOPER/UNIT UNDER BOND/LUT (NO: ${invoice.lut_number}) WITHOUT PAYMENT OF INTEGRATED TAX.`);
  } else if (supplyType === 'sez_with_tax') {
    declarations.push('SUPPLY TO SEZ DEVELOPER/UNIT ON PAYMENT OF INTEGRATED TAX.');
  }

  // Issued amounts from the stored columns, never recomputed.
  const currency = (invoice.currency as any) || 'INR';
  const subtotal = Number(invoice.subtotal ?? 0);
  const discountAmount = Number(invoice.discount_amount ?? 0);
  const discountScope = (invoice.discount_scope as any) || 'before_tax';
  const taxableAmount = Number(invoice.taxable_amount ?? 0);
  const cgst = Number(invoice.cgst ?? 0);
  const sgst = Number(invoice.sgst ?? 0);
  const igst = Number(invoice.igst ?? 0);
  const cess = Number(invoice.cess_amount ?? 0);
  const roundOff = Number(invoice.round_off ?? 0);
  const grandTotal = Number(invoice.total ?? 0);
  const tdsSection = invoice.tds_section;
  const tdsRate = Number(invoice.tds_rate ?? 0);
  const tdsAmount = Number(invoice.tds_amount ?? 0);
  const netReceivable = Number(invoice.net_receivable ?? grandTotal);
  const exchangeRate = Number(invoice.exchange_rate ?? 1);
  const inrTotal = Number(invoice.inr_total ?? 0);
  const upiAmount = Number(invoice.outstanding_balance ?? invoice.total ?? grandTotal);

  const upiId = snapUpiId || '';
  const merchantName = supplierName || 'Freelancer';
  // Reuse the validated NPCI builder (VPA/amount checks + real currency).
  const upiUrl = useMemo(() => {
    try {
      return PaymentService.generateUpiLink({
        vpa: upiId,
        amountPaise: Math.round(upiAmount * 100),
        payeeName: merchantName,
        // Two links generated in the same second must not collide, so the
        // transaction reference carries a UUID suffix.
        reference: `INV-${invoice.invoice_number}-${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`,
        note: `Invoice ${invoice.invoice_number}`,
        currency: 'INR',
      });
    } catch {
      return '';
    }
  }, [upiId, upiAmount, merchantName, invoice.invoice_number]);

  return (
    <div className={`w-full max-w-[210mm] mx-auto bg-white px-6 py-7 sm:px-[14mm] sm:py-[12mm] rounded-lg border border-neutral-200/70 shadow-sm print:border-0 print:rounded-none print:shadow-none print:p-0 print:w-full print:max-w-none print:min-h-0 text-[12px] print:text-[10.5px] leading-[1.45] print:leading-[1.35] text-neutral-800 font-sans ${className}`}>
        {/* Header Section */}
        <div className="grid grid-cols-2 gap-6 mb-5 pb-4 print:mb-3.5 print:pb-3 border-b border-neutral-200 break-inside-avoid">
          <div className="min-w-0">
            {supplierLogo && <img src={supplierLogo} alt="" className="h-9 print:h-8 w-auto mb-1.5" />}
            <h2 className="text-[17px] print:text-[15px] font-bold text-neutral-900 mb-0.5 leading-tight">{supplierName}</h2>
            {supplierAddress && <p className="text-neutral-600 whitespace-pre-line">{supplierAddress}</p>}
            {supplierPhone && <p className="text-neutral-500 mt-0.5">Phone: {supplierPhone}</p>}
            {(invoice.freelancer_gstin) && (
              <p className="text-neutral-700 font-semibold mt-1">
                GSTIN: <span className="font-mono">{invoice.freelancer_gstin}</span>
              </p>
            )}
            {supplierState && <p className="text-neutral-500">State: {supplierState}</p>}
          </div>
          <div className="text-right">
            <h1 className="text-[19px] print:text-[17px] font-bold text-neutral-900 mb-2 print:mb-1.5 leading-tight">Tax invoice</h1>
            <div className="grid grid-cols-[auto_auto] gap-x-3 gap-y-0.5 text-neutral-600 justify-end">
              <span className="font-medium text-neutral-500">Invoice No:</span>
              <span className="font-mono font-semibold text-neutral-900 whitespace-nowrap">{invoice.invoice_number}</span>

              <span className="font-medium text-neutral-500">Invoice Date:</span>
              <span className="text-neutral-900 whitespace-nowrap">{formatIndianDate(invoice.invoice_date)}</span>

              <span className="font-medium text-neutral-500">Due Date:</span>
              <span className="text-neutral-900 whitespace-nowrap">{formatIndianDate(invoice.due_date)}</span>

              {placeOfSupply && (
                <>
                  <span className="font-medium text-neutral-500">Place of Supply:</span>
                  <span className="text-neutral-900 uppercase font-semibold whitespace-nowrap">{placeOfSupply.replace(/_/g, ' ')}</span>
                </>
              )}

              <span className="font-medium text-neutral-500">Status:</span>
              <span className="uppercase font-bold text-primary whitespace-nowrap">{invoice.status}</span>
            </div>
          </div>
        </div>

        {/* Bill To & Project Reference */}
        <div className="grid grid-cols-2 gap-6 mb-5 pb-4 print:mb-3.5 print:pb-3 border-b border-neutral-100 break-inside-avoid">
          <div className="min-w-0">
            <h2 className="text-neutral-400 font-bold text-[10.5px] uppercase tracking-wide mb-1.5">Bill to</h2>
            <div className="text-neutral-900 font-bold leading-snug">{billName}</div>
            {billCompany && <div className="text-neutral-700">{billCompany}</div>}
            {billAddress && <p className="text-neutral-500 mt-0.5 max-w-xs whitespace-pre-wrap">{billAddress}</p>}
            {billPhone && <div className="text-neutral-500 mt-0.5">Phone: {billPhone}</div>}
            {(invoice.client_gstin) && (
              <div className="text-neutral-700 font-semibold mt-1">
                GSTIN: <span className="font-mono">{invoice.client_gstin}</span>
              </div>
            )}
            {!hasSnapshot && client?.pan && (
              <div className="text-neutral-700 mt-0.5">
                PAN: <span className="font-mono">{client.pan}</span>
              </div>
            )}
            {billState && <div className="text-neutral-500">State: {billState}</div>}
          </div>
          <div className="text-right">
            <h2 className="text-neutral-400 font-bold text-[10.5px] uppercase tracking-wide mb-1.5">Project reference</h2>
            <div className="text-neutral-900 font-semibold">{projectName}</div>
            <div className="text-neutral-500 mt-0.5">Currency: {currency}</div>
          </div>
        </div>

        {/* Item Table */}
        <div className="mb-5 print:mb-4 overflow-x-auto print:overflow-visible">
          <table className="w-full table-fixed text-left border-collapse text-[11px] print:text-[9.5px]">
            <colgroup>
              <col className="w-[33%]" />
              <col className="w-[10%]" />
              <col className="w-[10%]" />
              <col className="w-[13%]" />
              <col className="w-[7.5%]" />
              <col className="w-[13%]" />
              <col className="w-[13.5%]" />
            </colgroup>
            <thead>
              <tr className="border-y border-neutral-200 bg-neutral-50/90 text-neutral-500 text-[10px] print:text-[9px] font-bold uppercase tracking-wide">
                <th className="py-2 pl-2 pr-3">Description</th>
                <th className="py-2 px-1.5 text-center whitespace-nowrap">HSN/SAC</th>
                <th className="py-2 px-2 text-right whitespace-nowrap">Qty</th>
                <th className="py-2 px-2 text-right whitespace-nowrap">Rate</th>
                <th className="py-2 px-1.5 text-right whitespace-nowrap">GST %</th>
                <th className="py-2 px-2 text-right whitespace-nowrap">Taxable</th>
                <th className="py-2 pl-2 pr-2 text-right whitespace-nowrap">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 border-b border-neutral-200">
              {lineItems.map((item, idx) => (
                <tr key={idx} className="text-neutral-900 align-top break-inside-avoid">
                  <td className="py-2.5 print:py-1.5 pl-2 pr-3 font-medium break-words leading-snug">{item.description}</td>
                  <td className="py-2.5 print:py-1.5 px-1.5 text-center font-mono whitespace-nowrap text-neutral-600">{item.sac_code || item.hsn_code || '9983'}</td>
                  <td className="py-2.5 print:py-1.5 px-2 text-right whitespace-nowrap tabular-nums">{item.quantity} {item.unit}</td>
                  <td className="py-2.5 print:py-1.5 px-2 text-right whitespace-nowrap tabular-nums">{formatCurrency(item.rate, currency)}</td>
                  <td className="py-2.5 print:py-1.5 px-1.5 text-right whitespace-nowrap tabular-nums">{item.gst_rate}%</td>
                  <td className="py-2.5 print:py-1.5 px-2 text-right whitespace-nowrap tabular-nums">{formatCurrency(item.taxable_amount, currency)}</td>
                  <td className="py-2.5 print:py-1.5 pl-2 pr-2 text-right whitespace-nowrap tabular-nums font-semibold">{formatCurrency(item.line_total, currency)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Financial Breakdown & Banking Details */}
        <div className="grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-6 print:gap-5 items-start mb-5 print:mb-3.5 break-inside-avoid">
          {/* UPI and Banking Details */}
          <div className="border border-neutral-200 rounded-lg p-3.5 print:p-3 bg-neutral-50/50 flex items-center gap-3.5 print:gap-3">
            {/* Payable UPI QR only while the invoice can actually settle —
                a cancelled/paid invoice's QR invites money nowhere. */}
            {upiUrl && upiId && ['sent', 'viewed', 'partially_paid', 'overdue'].includes(invoice.status) && (
              <div className="shrink-0 flex flex-col items-center gap-1">
                <div className="h-24 w-24 print:h-20 print:w-20 bg-white border border-neutral-200 p-1 rounded-md flex items-center justify-center">
                  <QRCodeSVG value={upiUrl} size={88} className="h-full w-full object-contain" />
                </div>
                <span className="text-[9.5px] print:text-[8.5px] text-neutral-500 font-bold whitespace-nowrap">Scan &amp; Pay via UPI</span>
              </div>
            )}
            <div className="min-w-0 flex-1 space-y-1.5 text-neutral-600">
              <h3 className="text-[10.5px] print:text-[9.5px] font-bold uppercase tracking-wide text-neutral-700 m-0">Banking details</h3>
              {(snapBankName || upiId) && (
                <div className="grid grid-cols-[auto_1fr] gap-x-2.5 gap-y-0.5 text-[10.5px] print:text-[9.5px]">
                  {snapBankName && (
                    <>
                      <span className="text-neutral-400">Bank:</span>
                      <span className="font-medium text-neutral-900">{snapBankName}</span>
                    </>
                  )}
                  {snapBankAccount && (
                    <>
                      <span className="text-neutral-400 whitespace-nowrap">A/C No:</span>
                      <span className="font-mono font-medium text-neutral-900 whitespace-nowrap">{snapBankAccount}</span>
                    </>
                  )}
                  {snapBankIfsc && (
                    <>
                      <span className="text-neutral-400">IFSC:</span>
                      <span className="font-mono font-medium text-neutral-900 whitespace-nowrap">{snapBankIfsc}</span>
                    </>
                  )}
                  {upiId && (
                    <>
                      <span className="text-neutral-400 whitespace-nowrap">UPI ID:</span>
                      <span className="font-mono font-medium text-neutral-900 break-all">{upiId}</span>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Math Calculations */}
          <div className="space-y-1.5 print:space-y-1 pr-2 text-[11.5px] print:text-[10px] text-neutral-600">
            <div className="flex justify-between gap-4">
              <span className="text-neutral-500">Subtotal:</span>
              <span className="font-semibold text-neutral-900 tabular-nums whitespace-nowrap">{formatCurrency(subtotal, currency)}</span>
            </div>

            {discountAmount > 0 && (
              <div className="flex justify-between gap-4 text-emerald-600">
                <span>Discount ({discountScope === 'before_tax' ? 'Pre-Tax' : 'Post-Tax'}):</span>
                <span className="tabular-nums whitespace-nowrap">-{formatCurrency(discountAmount, currency)}</span>
              </div>
            )}

            <div className="flex justify-between gap-4 text-neutral-700 font-medium">
              <span>Taxable Value:</span>
              <span className="tabular-nums whitespace-nowrap">{formatCurrency(taxableAmount, currency)}</span>
            </div>

            {cgst > 0 && (
              <div className="flex justify-between gap-4 text-neutral-500">
                <span>CGST:</span>
                <span className="font-semibold text-neutral-900 tabular-nums whitespace-nowrap">{formatCurrency(cgst, currency)}</span>
              </div>
            )}
            {sgst > 0 && (
              <div className="flex justify-between gap-4 text-neutral-500">
                <span>SGST:</span>
                <span className="font-semibold text-neutral-900 tabular-nums whitespace-nowrap">{formatCurrency(sgst, currency)}</span>
              </div>
            )}
            {igst > 0 && (
              <div className="flex justify-between gap-4 text-neutral-500">
                <span>IGST:</span>
                <span className="font-semibold text-neutral-900 tabular-nums whitespace-nowrap">{formatCurrency(igst, currency)}</span>
              </div>
            )}
            {cess > 0 && (
              <div className="flex justify-between gap-4 text-neutral-500">
                <span>CESS:</span>
                <span className="font-semibold text-neutral-900 tabular-nums whitespace-nowrap">{formatCurrency(cess, currency)}</span>
              </div>
            )}

            {roundOff !== 0 && (
              <div className="flex justify-between gap-4 text-neutral-500 text-[10.5px]">
                <span>Round Off:</span>
                <span className="font-mono whitespace-nowrap">{roundOff > 0 ? '+' : ''}{roundOff.toFixed(2)}</span>
              </div>
            )}

            <div className="flex justify-between gap-4 border-t border-neutral-200 pt-2 print:pt-1.5 font-bold text-neutral-900 text-[13.5px] print:text-[12px]">
              <span>Grand Total:</span>
              <span className="tabular-nums whitespace-nowrap">{formatCurrency(grandTotal, currency)}</span>
            </div>

            {tdsAmount > 0 && (
              <div className="flex justify-between gap-4 text-amber-700 text-[10.5px] print:text-[9.5px] pt-0.5">
                <span>TDS (if applicable) ({TDS_SECTIONS[tdsSection || '']?.name || tdsSection} @ {tdsRate}%):</span>
                <span className="font-mono whitespace-nowrap">-{formatCurrency(tdsAmount, currency)}</span>
              </div>
            )}

            {tdsAmount > 0 && (
              <div className="flex justify-between gap-4 border-t border-neutral-200 pt-1.5 font-extrabold text-emerald-700 text-[13px] print:text-[11.5px]">
                <span>Net Receivable:</span>
                <span className="tabular-nums whitespace-nowrap">{formatCurrency(netReceivable, currency)}</span>
              </div>
            )}

            <div className="text-[10.5px] print:text-[9px] text-neutral-500 pt-1 text-right italic">
              Amount in words: {currency === 'INR' ? numberToIndianRupeeWords(netReceivable || grandTotal) : `${currency} ${(netReceivable || grandTotal).toFixed(2)} Only`}
            </div>

            {currency !== 'INR' && (
              <div className="text-[10px] print:text-[9px] text-neutral-400 font-mono text-right">
                Exchange Rate: 1 {currency} = {exchangeRate} INR (INR Total: {formatCurrency(inrTotal, 'INR')})
              </div>
            )}
          </div>
        </div>

        {/* Statutory Declarations Section */}
        {declarations.length > 0 && (
          <div className="border border-neutral-200 rounded-lg p-2.5 bg-neutral-50 text-[9.5px] print:text-[8.5px] text-neutral-700 mb-4 print:mb-3 space-y-0.5 break-inside-avoid">
            <span className="font-bold text-neutral-900 block mb-0.5">Statutory declarations:</span>
            {declarations.map((decl, i) => (
              <p key={i} className="font-mono m-0">• {decl}</p>
            ))}
          </div>
        )}

        {/* Footer Notes & Terms */}
        <div className="border-t border-neutral-200 pt-4 mt-4 print:pt-2.5 print:mt-2.5 text-[10px] print:text-[8.5px] text-neutral-500 space-y-1.5 break-inside-avoid">
          {invoice.notes && (
            <div>
              <span className="font-bold text-neutral-700 block mb-0.5">Notes / Terms:</span>
              <p className="whitespace-pre-line m-0">{invoice.notes}</p>
            </div>
          )}
          <div className="text-center pt-2 print:pt-1.5 text-neutral-400 leading-snug">
            Thank you for your business. This is a computer-generated tax invoice; physical signature is not required under Rule 46 of CGST Rules, 2017 &amp; the Information Technology Act, 2000.
          </div>
          <div className="text-center text-neutral-400">
            Powered by Ujrat — free for freelancers (ujrat.ninety5.in)
          </div>
        </div>
    </div>
  );
};

// Client-only zero-auth portal print route. Freelancers use FreelancerInvoiceView
// (/invoices/:invoiceId) so previewing an invoice never rotates portal tokens or
// marks a sent invoice as viewed.
export const InvoicePrintView: React.FC = () => {
  const { portalToken, invoiceId } = useParams<{ portalToken: string; invoiceId: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<PortalData | null>(null);

  useEffect(() => {
    if (!portalToken) return;
    let cancelled = false;
    PortalService.getPortalData(portalToken)
      .then(res => {
        if (cancelled) return;
        if (res.success) {
          setData(res.data);
        } else {
          setError(res.error.message || 'Failed to load invoice details');
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) setError(error instanceof Error ? error.message : 'Failed to load invoice details');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [portalToken]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center">
        <Spinner size="lg" />
        <p className="text-xs text-muted-foreground mt-4">Loading Invoice for print...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 text-center">
        <p className="text-destructive font-bold">Error loading invoice</p>
        <p className="text-xs text-muted-foreground mt-2">{error || 'Invoice not found'}</p>
        <Button variant="outline" className="mt-4" onClick={() => void navigate(-1)}>Go Back</Button>
      </div>
    );
  }

  const invoice = data.invoices.find(inv => inv.id === invoiceId);
  if (!invoice) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 text-center">
        <p className="text-destructive font-bold">Invoice Not Found</p>
        <p className="text-xs text-muted-foreground mt-2">The requested invoice could not be located in this project.</p>
        <Button variant="outline" className="mt-4" onClick={() => void navigate(-1)}>Go Back</Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background py-6 px-4 print:bg-white print:p-0 print:min-h-0">
      {/* Client Portal Print Action Bar */}
      <div className="max-w-[210mm] mx-auto mb-5 flex flex-wrap justify-between items-center gap-3 print:hidden bg-card px-4 py-3 rounded-xl border border-border shadow-xs">
        <Button variant="outline" size="sm" onClick={() => (portalToken ? void navigate(`/portal/${portalToken}`) : void navigate(-1))}>
          ← Back to Portal
        </Button>
        <span className="text-[11px] font-medium text-muted-foreground">
          Client Portal Copy
        </span>
        <Button variant="primary" size="sm" onClick={() => window.print()}>
          Print / Save PDF
        </Button>
      </div>

      <TaxInvoiceSheet
        invoice={invoice}
        projectName={data.project.name}
        client={data.client}
        settings={data.settings}
      />
    </div>
  );
};
