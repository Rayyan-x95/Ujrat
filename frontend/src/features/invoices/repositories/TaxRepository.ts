/**
 * GSTR-1 aggregation reads — repository layer.
 * Moved out of the pure tax engine (tax/InvoiceCalculator.ts) so the
 * calculator knows nothing about tables; TaxReportsModal is the consumer.
 */
import { supabase } from '@/shared/lib/supabaseClient';
import { toPaise, fromPaise } from '@/shared/utils/currency';
import type { GSTR1Summary } from '../tax/TaxTypes';

function computeFinancialYearLabel(startDate: string): string {
  const startYear = Number.parseInt(startDate.substring(0, 4), 10);
  const startMonth = Number.parseInt(startDate.substring(5, 7), 10);
  // A malformed date must not silently label the export with a wrong FY.
  if (!Number.isFinite(startYear) || !Number.isFinite(startMonth) || startMonth < 1 || startMonth > 12) {
    throw new Error(`Invalid start date for GSTR-1 period: "${startDate}"`);
  }
  const fyStart = startMonth >= 4 ? startYear : startYear - 1;
  const fyEnd = (fyStart + 1).toString().slice(-2);
  return `FY ${fyStart}-${fyEnd}`;
}

export class TaxRepository {
  static async getGSTR1Summary(
    workspaceId: string,
    startDate: string,
    endDate: string
  ): Promise<GSTR1Summary> {
    const fyLabel = computeFinancialYearLabel(startDate);

    const pageSize = 1000;
    const fetchPage = (page: number) => (supabase.from('invoices') as any)
      .select('id, taxable_amount, subtotal, cgst, sgst, igst, cess_amount, tds_amount, supply_type, client_state, client_gstin', { count: 'exact' })
      .eq('workspace_id', workspaceId)
      .is('deleted_at', null)
      .gte('invoice_date', startDate)
      .lte('invoice_date', endDate)
      // Drafts were never issued and cancelled invoices are void; counting
      // them inflates the filed GSTR-1 numbers.
      .in('status', ['sent', 'viewed', 'pending_verification', 'partially_paid', 'paid', 'overdue'])
      .order('id', { ascending: true })
      .range(page * pageSize, page * pageSize + pageSize - 1);

    let totalOutwardPaise = 0;
    let totalTaxablePaise = 0;
    let totalCGSTPaise = 0;
    let totalSGSTPaise = 0;
    let totalIGSTPaise = 0;
    let totalCessPaise = 0;
    let totalTdsPaise = 0;
    let b2bCount = 0;
    let b2cCount = 0;
    let exportCount = 0;
    let nilCount = 0;

    // Aggregate page by page and discard rows: memory stays at one page
    // even for a quarter with very many invoices.
    const absorb = (rows: any[]) => {
    for (const inv of rows) {
      const taxable = toPaise(Number(inv.taxable_amount ?? inv.subtotal ?? 0));
      const cgst = toPaise(Number(inv.cgst ?? 0));
      const sgst = toPaise(Number(inv.sgst ?? 0));
      const igst = toPaise(Number(inv.igst ?? 0));
      const cess = toPaise(Number(inv.cess_amount ?? 0));
      const tds = toPaise(Number(inv.tds_amount ?? 0));
      const invoiceVal = taxable + cgst + sgst + igst + cess;

      totalOutwardPaise += invoiceVal;
      totalTaxablePaise += taxable;
      totalCGSTPaise += cgst;
      totalSGSTPaise += sgst;
      totalIGSTPaise += igst;
      totalCessPaise += cess;
      totalTdsPaise += tds;

      const hasGstin = Boolean(inv.client_gstin && inv.client_gstin.trim().length >= 15);
      // SEZ supplies without payment of IGST are zero-rated exports; SEZ with
      // tax is a normal B2B supply, so it falls through to the GSTIN bucket.
      const isExp = inv.supply_type?.includes('zero_rated') || inv.supply_type === 'export' || inv.supply_type === 'sez_without_tax';
      const isNil = inv.supply_type === 'nil_rated' || inv.supply_type === 'exempt';

      if (isExp) exportCount++;
      else if (isNil) nilCount++;
      else if (hasGstin) b2bCount++;
      else b2cCount++;
    }
    };

    const first = await fetchPage(0);
    if (first.error) {
      throw new Error(`Database error aggregating GSTR-1 summary: ${first.error.message}`);
    }
    absorb(first.data ?? []);

    if (first.count != null) {
      const totalPages = Math.ceil(first.count / pageSize);
      for (let start = 1; start < totalPages; start += 5) {
        const batch = await Promise.all(
          Array.from({ length: Math.min(5, totalPages - start) }, (_, i) => fetchPage(start + i))
        );
        for (const r of batch) {
          if (r.error) throw new Error(`Database error aggregating GSTR-1 summary: ${r.error.message}`);
          absorb(r.data ?? []);
        }
      }
    } else {
      let page = 1;
      let lastLen = (first.data ?? []).length;
      while (lastLen === pageSize) {
        const r = await fetchPage(page);
        if (r.error) throw new Error(`Database error aggregating GSTR-1 summary: ${r.error.message}`);
        absorb(r.data ?? []);
        lastLen = (r.data ?? []).length;
        page++;
      }
    }

    const totalTaxPaise = totalCGSTPaise + totalSGSTPaise + totalIGSTPaise + totalCessPaise;

    const outVal = fromPaise(totalOutwardPaise);
    const taxVal = fromPaise(totalTaxablePaise);
    const cgstVal = fromPaise(totalCGSTPaise);
    const sgstVal = fromPaise(totalSGSTPaise);
    const igstVal = fromPaise(totalIGSTPaise);
    const cessVal = fromPaise(totalCessPaise);
    const totalTaxVal = fromPaise(totalTaxPaise);

    return {
      period: fyLabel,
      totalOutwardSupplies: outVal,
      totalTaxableValue: taxVal,
      totalCGST: cgstVal,
      totalSGST: sgstVal,
      totalIGST: igstVal,
      totalCess: cessVal,
      totalTax: totalTaxVal,
      totalTdsAmount: fromPaise(totalTdsPaise),
      b2bInvoicesCount: b2bCount,
      b2cInvoicesCount: b2cCount,
      exportInvoicesCount: exportCount,
      nilExemptCount: nilCount,
    };
  }
}