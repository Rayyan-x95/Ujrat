import { describe, it, expect, vi, beforeEach } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { InvoiceRepository } from '@/features/invoices/repositories/InvoiceRepository';

const { orderMock, fromMock } = vi.hoisted(() => ({
  orderMock: vi.fn(),
  fromMock: vi.fn(),
}));

vi.mock('@/shared/lib/supabaseClient', () => ({
  supabase: { from: fromMock },
}));

const ROOT = process.cwd();
const MIGRATIONS = existsSync(path.join(ROOT, 'backend/supabase/migrations'))
  ? path.join(ROOT, 'backend/supabase/migrations')
  : path.resolve(ROOT, '../backend/supabase/migrations');

describe('invoice version snapshots', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    fromMock.mockReturnValue({
      select: () => ({
        eq: () => ({
          eq: () => ({ order: orderMock }),
        }),
      }),
    });
  });

  it('flattens the stored nested invoice snapshot for display', async () => {
    orderMock.mockResolvedValue({
      data: [{
        id: 'ver-1',
        version: 1,
        created_at: '2026-12-27T10:00:00Z',
        invoice_data: {
          invoice: { status: 'sent', total: '1180.00', invoice_number: 'INV-1', currency: 'USD' },
          items: [{ id: 'item-1' }],
          archived_at: '2026-12-27T10:00:00Z',
        },
      }],
      error: null,
    });

    const versions = await InvoiceRepository.getVersions('ws-1', 'inv-1');

    expect(versions).toEqual([{
      id: 'ver-1',
      version: 1,
      created_at: '2026-12-27T10:00:00Z',
      invoice_data: { status: 'sent', total: 1180, invoice_number: 'INV-1', currency: 'USD' },
    }]);
  });

  it('keeps flat legacy snapshots and null payloads readable', async () => {
    orderMock.mockResolvedValue({
      data: [
        {
          id: 'ver-2',
          version: 2,
          created_at: '2026-12-27T11:00:00Z',
          invoice_data: { status: 'paid', total: 500, invoice_number: 'INV-2', currency: 'INR' },
        },
        { id: 'ver-3', version: 3, created_at: '2026-12-27T12:00:00Z', invoice_data: null },
      ],
      error: null,
    });

    const versions = await InvoiceRepository.getVersions('ws-1', 'inv-1');

    expect(versions[0]?.invoice_data).toEqual({ status: 'paid', total: 500, invoice_number: 'INV-2', currency: 'INR' });
    expect(versions[1]?.invoice_data).toBeNull();
  });
});

describe('20261227000005 — TDS balance backfill and snapshot versioning', () => {
  const sql = readFileSync(path.join(MIGRATIONS, '20261227000005_tds_balance_backfill_and_snapshot_version.sql'), 'utf8');

  it('backfills outstanding_balance to payable minus completed payments', () => {
    expect(sql).toContain('GREATEST(COALESCE(i.total, 0) - COALESCE(i.tds_amount, 0), 0)');
    expect(sql).toContain("WHERE p.status = 'completed' AND p.deleted_at IS NULL");
    expect(sql).toContain('SET outstanding_balance = e.balance');
  });

  it('renumbers existing snapshots monotonically per invoice', () => {
    expect(sql).toContain('ROW_NUMBER() OVER (PARTITION BY invoice_id ORDER BY created_at, id)');
    expect(sql).toContain('SET version = r.version');
  });

  it('archives the next version instead of revision_number', () => {
    expect(sql).toContain('SELECT MAX(version) FROM public.invoice_versions WHERE invoice_id = NEW.id');
    expect(sql).not.toContain('COALESCE(NEW.revision_number, 1)');
  });
});
