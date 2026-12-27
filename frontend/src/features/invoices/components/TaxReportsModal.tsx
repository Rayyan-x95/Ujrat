import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { lockBodyScroll } from '@/shared/lib/scrollLock';
import { Button } from '@/shared/ui/Button';
import { TaxRepository } from '../repositories/TaxRepository';
import type { GSTR1Summary } from '../tax/TaxTypes';
import { formatINR } from '@/shared/utils/currency';

interface TaxReportsModalProps {
  isOpen: boolean;
  onClose: () => void;
  workspaceId: string;
}

function getCurrentFyStartYear(): number {
  const now = new Date();
  const yr = now.getFullYear();
  const mo = now.getMonth() + 1;
  return mo >= 4 ? yr : yr - 1;
}

export const TaxReportsModal: React.FC<TaxReportsModalProps> = ({
  isOpen,
  onClose,
  workspaceId,
}) => {
  const currentFyStartYear = getCurrentFyStartYear();
  const [activeReport, setActiveReport] = useState<'gstr1' | 'gstr3b' | 'tds' | 'exports'>('gstr1');
  const [quarter, setQuarter] = useState<string>('Q1');
  const [year, setYear] = useState<string>(String(currentFyStartYear));
  const [summary, setSummary] = useState<GSTR1Summary | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const fyOptions = [currentFyStartYear, currentFyStartYear - 1, currentFyStartYear - 2].map(startYear => {
    const endYear2Digit = (startYear + 1).toString().slice(-2);
    return {
      value: String(startYear),
      label: `FY ${startYear}-${endYear2Digit}`,
    };
  });

  const dialogRef = React.useRef<HTMLDivElement>(null);
  const previousFocusRef = React.useRef<HTMLElement | null>(null);
  const onCloseRef = React.useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return;

    const unlock = lockBodyScroll();
    previousFocusRef.current = document.activeElement as HTMLElement | null;

    if (dialogRef.current) {
      dialogRef.current.focus();
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      const openModals = document.querySelectorAll('[role="dialog"][aria-modal="true"]');
      if (openModals.length && openModals[openModals.length - 1] !== dialogRef.current) {
        return;
      }

      if (e.key === 'Escape') {
        onCloseRef.current();
        return;
      }

      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        const focusableList = Array.from(focusables).filter(
          el => !el.hasAttribute('disabled') && el.getAttribute('aria-hidden') !== 'true'
        );
        if (focusableList.length === 0) return;

        const firstEl = focusableList[0]!;
        const lastEl = focusableList[focusableList.length - 1]!;

        if (e.shiftKey) {
          if (document.activeElement === firstEl || document.activeElement === dialogRef.current) {
            e.preventDefault();
            lastEl.focus();
          }
        } else {
          if (document.activeElement === lastEl) {
            e.preventDefault();
            firstEl.focus();
          }
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      unlock();
      window.removeEventListener('keydown', handleKeyDown);
      if (previousFocusRef.current && typeof previousFocusRef.current.focus === 'function') {
        previousFocusRef.current.focus();
      }
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    setLoading(true);
    setLoadError(null);

    let startDate = `${year}-04-01`;
    let endDate = `${year}-06-30`;
    if (quarter === 'Q2') {
      startDate = `${year}-07-01`;
      endDate = `${year}-09-30`;
    } else if (quarter === 'Q3') {
      startDate = `${year}-10-01`;
      endDate = `${year}-12-31`;
    } else if (quarter === 'Q4') {
      startDate = `${Number(year) + 1}-01-01`;
      endDate = `${Number(year) + 1}-03-31`;
    }

    TaxRepository.getGSTR1Summary(workspaceId, startDate, endDate)
      .then(res => {
        if (isMounted) {
          setSummary(res);
          setLoading(false);
        }
      })
      .catch(err => {
        if (isMounted) {
          setSummary(null);
          setLoadError(err?.message || 'Failed to load GSTR-1 summary.');
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen, workspaceId, quarter, year]);

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-[3px] animate-fade-in" style={{ backgroundColor: 'hsl(var(--overlay) / 0.62)' }}>
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label="GST and Tax Compliance Reports"
        className="relative z-10 bg-card rounded-2xl max-w-3xl w-full p-5 sm:p-6 shadow-dialog border border-border space-y-5 outline-none focus-visible:ring-2 focus-visible:ring-ring animate-scale-in max-h-[88dvh] overflow-y-auto"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex justify-between items-start gap-4 border-b border-border-subtle pb-4">
          <div>
            <h2 className="font-display text-[18px] font-semibold text-foreground m-0">GST & Tax Compliance Reports</h2>
            <p className="text-[12.5px] text-muted-foreground mt-0.5 m-0">Automated GSTR-1, GSTR-3B, TDS, and Export Summaries</p>
          </div>
          <Button type="button" variant="ghost" size="sm" onClick={onClose} aria-label="Close report">Close</Button>
        </div>

        {/* Report Selector Tabs & Filter */}
        <div className="flex flex-wrap justify-between items-center gap-3 bg-surface border border-border-subtle p-2 rounded-xl">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'gstr1', label: 'GSTR-1 Outward' },
                { id: 'gstr3b', label: 'GSTR-3B Summary' },
                { id: 'tds', label: 'TDS (194J/194C)' },
                { id: 'exports', label: 'LUT Exports' },
              ] as const
            ).map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveReport(tab.id)}
                className={`px-3 py-1.5 text-[12px] font-medium rounded-lg transition-colors cursor-pointer ${
                  activeReport === tab.id
                    ? 'bg-primary text-primary-foreground shadow-xs font-semibold'
                    : 'text-muted-foreground hover:text-foreground hover:bg-card/70'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <select
              aria-label="Select Fiscal Quarter"
              value={quarter}
              onChange={(e: any) => setQuarter(e.target.value)}
              className="h-8 text-[12px] bg-card border border-input rounded-lg px-2.5 text-foreground focus:outline-none focus:ring-2 focus:ring-ring/20 focus:border-ring cursor-pointer"
            >
              <option value="Q1">Q1 (Apr - Jun)</option>
              <option value="Q2">Q2 (Jul - Sep)</option>
              <option value="Q3">Q3 (Oct - Dec)</option>
              <option value="Q4">Q4 (Jan - Mar)</option>
            </select>

            <select
              aria-label="Select Financial Year"
              value={year}
              onChange={(e: any) => setYear(e.target.value)}
              className="h-8 text-[12px] bg-card border border-input rounded-lg px-2.5 text-foreground focus:outline-none focus:ring-2 focus:ring-ring/20 focus:border-ring cursor-pointer"
            >
              {fyOptions.map(opt => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Report Details */}
        {loading ? (
          <div className="p-12 text-center text-[13px] text-muted-foreground">Generating compliance summary...</div>
        ) : loadError ? (
          <div className="p-5 bg-destructive-subtle text-destructive border border-destructive/20 rounded-xl text-[13px] space-y-1.5">
            <p className="font-semibold m-0">Failed to load report data</p>
            <p className="m-0">{loadError}</p>
          </div>
        ) : (
          <div className="space-y-4">
            {activeReport === 'gstr1' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div className="p-4 bg-surface/65 rounded-xl border border-border-subtle">
                    <span className="text-[11px] font-medium text-muted-foreground">B2B Invoices</span>
                    <div className="font-mono tabular-amount text-[22px] font-semibold text-foreground mt-1">{summary?.b2bInvoicesCount || 0}</div>
                  </div>
                  <div className="p-4 bg-surface/65 rounded-xl border border-border-subtle">
                    <span className="text-[11px] font-medium text-muted-foreground">B2C Invoices</span>
                    <div className="font-mono tabular-amount text-[22px] font-semibold text-foreground mt-1">{summary?.b2cInvoicesCount || 0}</div>
                  </div>
                  <div className="p-4 bg-surface/65 rounded-xl border border-border-subtle">
                    <span className="text-[11px] font-medium text-muted-foreground">Export Invoices</span>
                    <div className="font-mono tabular-amount text-[22px] font-semibold text-foreground mt-1">{summary?.exportInvoicesCount || 0}</div>
                  </div>
                </div>

                <div className="border border-border-subtle bg-surface/40 rounded-xl p-4 space-y-2 text-[13px]">
                  <div className="flex justify-between py-1.5 border-b border-border-subtle font-medium text-foreground">
                    <span>Taxable Value</span>
                    <span className="font-mono tabular-amount">{formatINR(summary?.totalTaxableValue || 0)}</span>
                  </div>
                  <div className="flex justify-between py-1 text-muted-foreground">
                    <span>Central Tax (CGST)</span>
                    <span className="font-mono tabular-amount">{formatINR(summary?.totalCGST || 0)}</span>
                  </div>
                  <div className="flex justify-between py-1 text-muted-foreground">
                    <span>State Tax (SGST)</span>
                    <span className="font-mono tabular-amount">{formatINR(summary?.totalSGST || 0)}</span>
                  </div>
                  <div className="flex justify-between py-1 text-muted-foreground">
                    <span>Integrated Tax (IGST)</span>
                    <span className="font-mono tabular-amount">{formatINR(summary?.totalIGST || 0)}</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-border font-semibold text-primary text-[14px]">
                    <span>Total Tax Liability</span>
                    <span className="font-mono tabular-amount">{formatINR(summary?.totalTax || 0)}</span>
                  </div>
                </div>
              </div>
            )}

            {activeReport === 'gstr3b' && (
              <div className="p-5 border border-border-subtle bg-surface/45 rounded-xl space-y-3 text-[13px]">
                <h3 className="font-display font-semibold text-foreground text-[13px] m-0">3.1 Outward Taxable Supplies Summary</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  <div>
                    <span className="text-muted-foreground block text-[11.5px]">Total Outward Taxable</span>
                    <span className="font-mono tabular-amount font-semibold text-[18px] text-foreground mt-0.5 block">{formatINR(summary?.totalTaxableValue || 0)}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[11.5px]">Total GST Payable</span>
                    <span className="font-mono tabular-amount font-semibold text-[18px] text-primary mt-0.5 block">{formatINR(summary?.totalTax || 0)}</span>
                  </div>
                </div>
              </div>
            )}

            {activeReport === 'tds' && (
              <div className="p-5 border border-dashed border-border bg-surface/40 rounded-xl text-[13px] text-muted-foreground space-y-2 leading-relaxed">
                <p className="m-0">
                  TDS recorded on issued invoices in this period: <span className="font-mono tabular-amount font-semibold text-foreground">{formatINR(summary?.totalTdsAmount || 0)}</span>
                </p>
                <p className="m-0">
                  Amounts are the section/rate recorded on each invoice (194J/194C basis). Form 16A certificates are issued by the deductor (your client) — reconcile them against these totals; Ujrat does not issue certificates.
                </p>
              </div>
            )}

            {activeReport === 'exports' && (
              <div className="p-5 border border-border-subtle bg-surface/45 rounded-xl space-y-2 text-[13px]">
                <span className="font-display font-semibold text-foreground block">Export Under LUT Summary</span>
                <p className="text-muted-foreground m-0">Zero-Rated export turnover under Section 16 of IGST Act: <span className="font-mono tabular-amount font-semibold text-foreground">{summary?.exportInvoicesCount || 0} Invoices</span></p>
              </div>
            )}
          </div>
        )}

        {/* Footer */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-border-subtle">
          <p className="text-[11px] text-muted-foreground m-0 leading-relaxed">
            Reference summary from issued workspace invoices only. Reconcile with your books and consult a Chartered Accountant before filing GSTR-1, GSTR-3B, or TDS returns.
          </p>
          <Button type="button" variant="outline" size="sm" onClick={onClose} className="shrink-0">Close Report</Button>
        </div>
      </div>
      <button type="button" tabIndex={-1} aria-label="Dismiss tax reports backdrop" className="absolute inset-0 h-full w-full cursor-default" onClick={onClose} />
    </div>,
    document.body,
  );
};
