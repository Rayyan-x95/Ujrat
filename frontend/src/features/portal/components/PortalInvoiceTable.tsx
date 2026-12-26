import React from 'react';
import { ChevronRight } from 'lucide-react';
import { InvoiceStatusBadge } from '@/shared/ui/Badge';
import { formatCurrency } from '@/shared/utils/currency';
import { formatIndianDate } from '@/shared/utils/date';
import { PaymentService } from '@/features/payments/services/PaymentService';
import type { Invoice } from '@/shared/types';

type FollowUpInvoice = Pick<Invoice, 'invoice_number' | 'total' | 'outstanding_balance'> & { status: string };

export const isFollowUpPayable = (status: string): boolean =>
  status === 'overdue' || status === 'partially_paid';

/** Follow-up `upi://pay` link for overdue/partially_paid invoices; null when VPA/amount missing (CTA hidden). */
export const buildFollowUpUpiLink = (
  invoice: FollowUpInvoice,
  payeeVpa?: string | null,
  payeeName?: string | null,
): string | null => {
  if (!isFollowUpPayable(invoice.status)) return null;
  const amount = Number(invoice.outstanding_balance ?? invoice.total);
  try {
    return PaymentService.generateUpiLink({
      vpa: (payeeVpa || '').trim(),
      amountPaise: Math.round(amount * 100),
      payeeName: (payeeName || 'Freelancer').trim(),
      reference: invoice.invoice_number,
      note: `Invoice ${invoice.invoice_number}`,
      currency: 'INR',
    });
  } catch {
    return null;
  }
};

interface PortalInvoiceTableProps {
  invoices: Invoice[];
  upiId: string | null | undefined;
  payeeName: string | null | undefined;
  selectedId: string | null | undefined;
  onSelect: (invoice: Invoice) => void;
}

/** Invoice rows: number, due date, status badge, amount + "Pay via UPI" follow-up CTA (overdue/partially_paid only). */
export const PortalInvoiceTable: React.FC<PortalInvoiceTableProps> = ({
  invoices,
  upiId,
  payeeName,
  selectedId,
  onSelect,
}) => (
  <div className="space-y-2">
    {invoices.map(inv => {
      const upiLink = buildFollowUpUpiLink(inv, upiId, payeeName);
      const currency = inv.currency || 'INR';
      const isPartial = inv.status === 'partially_paid' && inv.outstanding_balance != null;
      const isOverdue = inv.status === 'overdue';
      const firstSac =
        Array.isArray((inv as any).invoice_items) && (inv as any).invoice_items[0]
          ? String((inv as any).invoice_items[0].sac_code || (inv as any).invoice_items[0].hsn_code || '').trim()
          : '';
      return (
        <div
          key={inv.id}
          role="button"
          tabIndex={0}
          onClick={() => onSelect(inv)}
          aria-pressed={selectedId === inv.id}
          onKeyDown={event => {
            if (event.target !== event.currentTarget) return;
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              onSelect(inv);
            }
          }}
          className={`group flex w-full flex-wrap justify-between items-center gap-3 p-3.5 border rounded-xl cursor-pointer transition-colors ${
            selectedId === inv.id
              ? 'border-primary bg-primary-subtle/50 shadow-xs'
              : 'border-border bg-card hover:border-primary/30 hover:bg-surface/60'
          }`}
        >
          <div className="space-y-0.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-[13px] font-semibold text-primary font-mono m-0">{inv.invoice_number}</p>
              {firstSac && (
                <span className="rounded bg-surface px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground border border-border-subtle">
                  SAC {firstSac}
                </span>
              )}
            </div>
            <p className={`text-[11.5px] m-0 ${isOverdue ? 'text-destructive font-medium' : 'text-muted-foreground'}`}>
              Due date: {formatIndianDate(inv.due_date)}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            <div className="text-right">
              <span className="block text-[13.5px] font-semibold text-foreground font-mono tabular-amount">
                {formatCurrency(inv.total, currency)}
              </span>
              {isPartial && (
                <span className="block text-[10.5px] text-warning font-medium tabular-amount">
                  Due: {formatCurrency(inv.outstanding_balance ?? inv.total, currency)}
                </span>
              )}
            </div>
            <InvoiceStatusBadge status={inv.status} />
            {upiLink && (
              <a
                href={upiLink}
                onClick={e => e.stopPropagation()}
                className="text-[12px] font-semibold text-primary hover:underline whitespace-nowrap"
              >
                Pay via UPI
              </a>
            )}
            <ChevronRight
              className={`h-4 w-4 shrink-0 transition-transform ${
                selectedId === inv.id ? 'text-primary translate-x-0.5' : 'text-muted-foreground/50 group-hover:text-foreground group-hover:translate-x-0.5'
              }`}
              aria-hidden="true"
            />
          </div>
        </div>
      );
    })}
  </div>
);
