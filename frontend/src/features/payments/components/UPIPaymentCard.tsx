import React, { useState, useMemo, useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Upload, Trash2, Paperclip } from 'lucide-react';
import { Button } from '@/shared/ui/Button';
import { Input } from '@/shared/ui/Input';
import { SUPPORTED_UPI_APPS } from '../constants/PaymentConstants';
import { PaymentService } from '../services/PaymentService';
import { PortalService } from '@/features/portal/services/PortalService';
import { formatCurrency } from '@/shared/utils/currency';

interface UPIPaymentCardProps {
  invoiceId: string;
  invoiceNumber: string;
  amount: number;
  currency?: string;
  payeeVpa: string;
  payeeName: string;
  portalToken: string;
  onPaymentSubmitted?: () => void;
  addToast?: (type: 'success' | 'info' | 'warning' | 'error', message: string, desc?: string) => void;
}

export const UPIPaymentCard: React.FC<UPIPaymentCardProps> = ({
  invoiceId,
  invoiceNumber,
  amount,
  currency = 'INR',
  payeeVpa,
  payeeName,
  portalToken,
  onPaymentSubmitted,
  addToast,
}) => {
  const [utrNumber, setUtrNumber] = useState('');
  const [proofFile, setProofFile] = useState<File | null>(null);
  const proofInputRef = useRef<HTMLInputElement>(null);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const { deepLinkUri, linkError } = useMemo(() => {
    try {
      const uri = PaymentService.generateUpiLink({
        vpa: payeeVpa,
        amountPaise: Math.round(amount * 100),
        note: `Invoice ${invoiceNumber}`,
        payeeName,
        reference: `INV-${invoiceNumber}`,
        currency,
      });
      return { deepLinkUri: uri, linkError: null as string | null };
    } catch (err: any) {
      return { deepLinkUri: '', linkError: (err?.message || 'Invalid payment link parameters.') as string | null };
    }
  }, [invoiceNumber, amount, currency, payeeVpa, payeeName]);

  const handleCopy = async (text: string, fieldName: string) => {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        setCopiedField(fieldName);
        setTimeout(() => setCopiedField(null), 2000);
        if (addToast) {
          addToast('info', 'Copied to Clipboard', `${fieldName} copied.`);
        }
      } else {
        if (addToast) addToast('warning', 'Clipboard Unavailable', 'Please copy manually.');
      }
    } catch (err: any) {
      if (addToast) addToast('error', 'Copy Failed', err.message || 'Clipboard permission denied.');
    }
  };

  const handleLaunchApp = (schemePrefix?: string) => {
    const targetLink = schemePrefix
      ? `${schemePrefix}${deepLinkUri.replace('upi://pay?', '')}`
      : deepLinkUri;
    window.location.href = targetLink;
  };

  const handleProofChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    if (file && !['image/jpeg', 'image/png', 'application/pdf'].includes(file.type)) {
      if (addToast) addToast('warning', 'Unsupported File', 'Payment proof must be a JPEG, PNG, or PDF.');
      e.target.value = '';
      return;
    }
    if (file && file.size > 10 * 1024 * 1024) {
      if (addToast) addToast('warning', 'File Too Large', 'Payment proof must be 10 MB or smaller.');
      e.target.value = '';
      return;
    }
    setProofFile(file);
  };

  const handleSubmitUtr = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const utrVal = PaymentService.validateUTR(utrNumber);
    if (!utrVal.isValid) {
      if (addToast) addToast('warning', 'Invalid UTR Number', utrVal.error);
      return;
    }

    try {
      setSubmitting(true);
      const res = await PortalService.submitPayment(portalToken, {
        invoiceId,
        amount,
        paymentMethod: 'UPI',
        transactionReference: utrNumber.trim(),
        proofFile,
        notes: notes.trim() || null,
      });
      if (res.success) {
        if (addToast) addToast('success', 'Payment Submitted', 'Transaction UTR submitted for verification.');
        if (onPaymentSubmitted) onPaymentSubmitted();
      } else {
        if (addToast) addToast('error', 'Submission Failed', res?.error?.message || 'Submission failed');
      }
    } catch (err: any) {
      if (addToast) addToast('error', 'Submission Failed', err?.message || 'Submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-card rounded-2xl p-5 sm:p-6 border border-border shadow-xs space-y-6">
      {/* Header */}
      <div className="flex flex-wrap justify-between items-center gap-3 border-b border-border-subtle pb-4">
        <div>
          <span className="font-mono text-[11px] font-medium text-primary">Direct UPI Payment · 0% Fee</span>
          <h3 className="font-display text-[17px] font-semibold text-foreground mt-0.5 m-0">Pay via Any UPI Application</h3>
        </div>
        <div className="text-right">
          <span className="text-[11px] font-medium text-muted-foreground block">Amount due</span>
          <span className="font-mono tabular-amount text-[22px] font-semibold text-foreground">{formatCurrency(amount, currency)}</span>
        </div>
      </div>

      {linkError ? (
        <div className="p-4 bg-destructive-subtle text-destructive border border-destructive/20 rounded-xl text-[13px] font-medium">
          {linkError}
        </div>
      ) : (
        <>
          {/* Mobile Primary Action Button */}
          <div className="block md:hidden space-y-3">
            <Button
              type="button"
              variant="primary"
              className="w-full py-3 font-semibold"
              onClick={() => handleLaunchApp()}
            >
              Pay Now via UPI App
            </Button>

            {/* Quick App Selectors */}
            <div className="grid grid-cols-3 gap-2">
              {SUPPORTED_UPI_APPS.slice(0, 6).map(app => (
                <button
                  key={app.id}
                  type="button"
                  onClick={() => handleLaunchApp(app.schemePrefix)}
                  className="min-h-10 px-2 py-2 text-[12px] font-medium rounded-lg border border-border bg-surface text-foreground hover:border-primary/40 hover:bg-surface-raised transition-colors text-center cursor-pointer"
                >
                  {app.name}
                </button>
              ))}
            </div>
          </div>

          {/* Desktop View: Interactive QR & Details Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
            {/* QR Code Frame (always crisp white background so camera scanners decode reliably in dark mode) */}
            <div className="flex flex-col items-center justify-center p-4 bg-surface/65 border border-border-subtle rounded-2xl space-y-2.5">
              <div className="h-44 w-44 bg-white p-2.5 rounded-xl shadow-xs border border-neutral-200 flex items-center justify-center">
                <QRCodeSVG value={deepLinkUri} size={156} className="h-full w-full object-contain" />
              </div>
              <span className="text-[11.5px] font-medium text-muted-foreground text-center">Scan with Google Pay, PhonePe, Paytm, or BHIM</span>
            </div>

            {/* Copy Details Table */}
            <div className="space-y-3 text-[12.5px]">
              <div className="p-3.5 bg-surface/65 rounded-xl space-y-1.5 border border-border-subtle">
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground font-medium">Payee UPI VPA</span>
                  <button
                    type="button"
                    onClick={() => handleCopy(payeeVpa, 'UPI VPA')}
                    className="text-primary hover:underline font-semibold cursor-pointer"
                  >
                    {copiedField === 'UPI VPA' ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <div className="font-mono font-semibold text-foreground text-[13.5px] truncate">{payeeVpa}</div>
              </div>

              <div className="p-3.5 bg-surface/65 rounded-xl space-y-2 border border-border-subtle">
                <div className="flex justify-between items-center gap-2">
                  <span className="text-muted-foreground font-medium">Payee Name</span>
                  <span className="font-semibold text-foreground truncate">{payeeName}</span>
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-border-subtle">
                  <span className="text-muted-foreground font-medium">Invoice Reference</span>
                  <button
                    type="button"
                    onClick={() => handleCopy(invoiceNumber, 'Invoice Ref')}
                    className="text-primary hover:underline font-semibold cursor-pointer"
                  >
                    {copiedField === 'Invoice Ref' ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <div className="font-mono text-foreground text-[13px]">{invoiceNumber}</div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Payment UTR Submission Form */}
      <form onSubmit={handleSubmitUtr} className="border-t border-border-subtle pt-5 space-y-4">
        <h4 className="font-display text-[13.5px] font-semibold text-foreground m-0">
          Step 2: Submit 12-Digit Bank UTR / Ref Number After Payment
        </h4>

        <div className="space-y-3">
          <Input
            label="12-Digit UPI Transaction Ref / UTR Number *"
            placeholder="e.g. 423156789012"
            value={utrNumber}
            onChange={e => setUtrNumber(e.target.value)}
            hint="Located in your UPI payment receipt (e.g. Google Pay / PhonePe / Paytm)"
          />

          <div className="flex flex-col gap-1.5">
            <span className="text-[12px] font-medium text-foreground">
              Payment Proof (Optional)
            </span>
            <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-dashed border-border bg-surface/50 px-3.5 py-2.5">
              <input
                ref={proofInputRef}
                type="file"
                accept="image/jpeg,image/png,application/pdf"
                className="sr-only"
                aria-label="Upload payment proof"
                onChange={handleProofChange}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                icon={<Upload className="h-3.5 w-3.5" />}
                onClick={() => proofInputRef.current?.click()}
              >
                {proofFile ? 'Replace Proof' : 'Upload Proof'}
              </Button>
              {proofFile ? (
                <>
                  <span className="inline-flex items-center gap-1.5 text-[12px] text-foreground min-w-0 truncate max-w-[220px]">
                    <Paperclip className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    <span className="truncate">{proofFile.name}</span>
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-destructive hover:bg-destructive/5 ml-auto"
                    icon={<Trash2 className="h-3.5 w-3.5" />}
                    onClick={() => {
                      setProofFile(null);
                      if (proofInputRef.current) proofInputRef.current.value = '';
                    }}
                  >
                    Remove
                  </Button>
                </>
              ) : (
                <span className="text-[11.5px] text-muted-foreground">
                  Screenshot or PDF receipt, up to 10 MB
                </span>
              )}
            </div>
          </div>

          <Input
            label="Additional Notes (Optional)"
            placeholder="Payment remarks or bank name..."
            value={notes}
            onChange={e => setNotes(e.target.value)}
            maxLength={1000}
          />
        </div>

        <div className="flex justify-end pt-2">
          <Button variant="primary" type="submit" loading={submitting}>
            Submit UTR for Verification
          </Button>
        </div>
      </form>
    </div>
  );
};
