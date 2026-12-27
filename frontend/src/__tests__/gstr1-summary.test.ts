import { describe, it, expect, vi, beforeEach } from 'vitest';
import { TaxRepository } from '@/features/invoices/repositories/TaxRepository';

// Chain stub for the Supabase query builder: records .in() and .range() and
// resolves the canned rows at the end of the chain.
const stub = vi.hoisted(() => {
  const state: { rows: any[]; error: any; inArgs: unknown[]; calls: string[] } = {
    rows: [],
    error: null,
    inArgs: [],
    calls: [],
  };
  const chain: any = {
    select() { state.calls.push('select'); return chain; },
    eq() { return chain; },
    is() { return chain; },
    gte() { return chain; },
    lte() { return chain; },
    in(column: string, values: unknown) { state.inArgs.push([column, values]); return chain; },
    order() { return chain; },
    range() { return Promise.resolve({ data: state.rows, error: state.error }); },
  };
  return { state, supabase: { from: () => chain } };
});

vi.mock('@/shared/lib/supabaseClient', () => ({ supabase: stub.supabase }));

describe('TaxRepository.getGSTR1Summary', () => {
  beforeEach(() => {
    stub.state.rows = [];
    stub.state.error = null;
    stub.state.inArgs = [];
  });

  it('excludes draft and cancelled invoices from the filed totals', async () => {
    await TaxRepository.getGSTR1Summary('ws-1', '2026-04-01', '2027-03-31');
    expect(stub.state.inArgs).toContainEqual([
      'status',
      ['sent', 'viewed', 'pending_verification', 'partially_paid', 'paid', 'overdue'],
    ]);
  });

  it('rejects a malformed period start instead of labelling the export with a wrong FY', async () => {
    await expect(TaxRepository.getGSTR1Summary('ws-1', 'not-a-date', '2027-03-31'))
      .rejects.toThrow('Invalid start date for GSTR-1 period');
  });

  it('buckets SEZ without tax as zero-rated export and SEZ with tax as B2B', async () => {
    stub.state.rows = [
      { id: '1', taxable_amount: 1000, supply_type: 'sez_without_tax', client_gstin: null },
      { id: '2', taxable_amount: 1000, supply_type: 'sez_with_tax', client_gstin: '29BBBBB2222B1Z2' },
    ];
    const summary = await TaxRepository.getGSTR1Summary('ws-1', '2026-04-01', '2027-03-31');
    expect(summary.exportInvoicesCount).toBe(1);
    expect(summary.b2bInvoicesCount).toBe(1);
    expect(summary.b2cInvoicesCount).toBe(0);
  });
});
