import { describe, it, expect, vi, beforeEach } from 'vitest';
import { InvoiceService } from '@/features/invoices/services/InvoiceService';
import { InvoiceRepository } from '@/features/invoices/repositories/InvoiceRepository';
import { ProjectRepository } from '@/features/projects/repositories/ProjectRepository';
import { ClientRepository } from '@/features/clients/repositories/ClientRepository';
import { WorkspaceService } from '@/features/workspace/services/WorkspaceService';
import { LoggingService } from '@/features/auth/services/LoggingService';

const { existingInvoice } = vi.hoisted(() => ({ existingInvoice: vi.fn() }));

vi.mock('@/shared/lib/supabaseClient', () => {
  const chain: Record<string, unknown> = {};
  chain.select = vi.fn(() => chain);
  chain.eq = vi.fn(() => chain);
  chain.order = vi.fn(() => chain);
  chain.limit = vi.fn(() => chain);
  chain.maybeSingle = () => existingInvoice();
  return { supabase: { from: vi.fn(() => chain) } };
});

const input = {
  invoice_number: 'INV-2026-007',
  invoice_date: '2026-11-08',
  due_date: '2026-11-22',
  items: [{ description: 'Design', quantity: 1, rate: 1000, gst_rate: 18 }],
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(ProjectRepository, 'getProjectGuard').mockResolvedValue({
    id: 'proj-1',
    client_id: 'cli-1',
    status: 'in_progress',
    name: 'Project',
  } as never);
  vi.spyOn(ClientRepository, 'getById').mockResolvedValue({
    id: 'cli-1',
    name: 'Acme',
    state: 'KA',
    gstin: null,
  } as never);
  vi.spyOn(WorkspaceService, 'getSettings').mockResolvedValue({
    success: true,
    data: { is_gst_registered: true, state: 'KA', gstin: '29AAAAA1111A1Z1', tax_scheme: 'regular' },
  } as never);
  vi.spyOn(LoggingService, 'logActivity').mockResolvedValue(undefined as never);
});

describe('InvoiceService.createInvoice invoice numbering', () => {
  it('rejects a duplicate user-entered number instead of silently renumbering', async () => {
    existingInvoice.mockResolvedValue({ data: { id: 'other-invoice' }, error: null });
    const create = vi.spyOn(InvoiceRepository, 'create');

    const res = await InvoiceService.createInvoice('ws-1', 'prof-1', 'proj-1', input);

    expect(res.success).toBe(false);
    expect((res as { error: Error }).error.message).toMatch(/INV-2026-007 is already used/);
    expect(create).not.toHaveBeenCalled();
  });

  it('surfaces the friendly duplicate message when a user-entered number collides at the DB (e.g. soft-deleted row the pre-check cannot see)', async () => {
    existingInvoice.mockResolvedValue({ data: null, error: null });
    vi.spyOn(InvoiceRepository, 'create').mockRejectedValue(
      new Error('duplicate key value violates unique constraint "invoices_workspace_id_invoice_number_key" (23505)'),
    );

    const res = await InvoiceService.createInvoice('ws-1', 'prof-1', 'proj-1', input);

    expect(res.success).toBe(false);
    if (!res.success) expect(res.error.message).toMatch(/INV-2026-007 is already used in this workspace/);
  });

  it('auto-numbers consecutive invoices 001, 002 from the latest serial', async () => {
    const autoInput = { ...input, invoice_number: '' };
    const create = vi.spyOn(InvoiceRepository, 'create').mockResolvedValue({ id: 'inv-1' } as never);

    // First invoice of the series: no existing rows → serial 1.
    existingInvoice.mockResolvedValue({ data: null, error: null });
    let res = await InvoiceService.createInvoice('ws-1', 'prof-1', 'proj-1', autoInput);
    expect(res.success).toBe(true);
    expect(create.mock.calls[0]![1]).toMatchObject({ invoice_number: 'INV-2026-001', serial_number: 1 });

    // Second invoice: latest serial is 1 → next is 2.
    create.mockClear();
    existingInvoice.mockResolvedValue({ data: { serial_number: 1 }, error: null });
    res = await InvoiceService.createInvoice('ws-1', 'prof-1', 'proj-1', autoInput);
    expect(res.success).toBe(true);
    expect(create.mock.calls[0]![1]).toMatchObject({ invoice_number: 'INV-2026-002', serial_number: 2 });
  });

  it('never auto-numbers below the workspace invoice_next_number floor', async () => {
    vi.spyOn(WorkspaceService, 'getSettings').mockResolvedValue({
      success: true,
      data: { is_gst_registered: true, state: 'KA', gstin: '29AAAAA1111A1Z1', tax_scheme: 'regular', invoice_next_number: 5 },
    } as never);
    const create = vi.spyOn(InvoiceRepository, 'create').mockResolvedValue({ id: 'inv-1' } as never);
    // Latest serial is 1, but the workspace floor says 5 → series resumes at 5.
    existingInvoice.mockResolvedValue({ data: { serial_number: 1 }, error: null });

    const res = await InvoiceService.createInvoice('ws-1', 'prof-1', 'proj-1', { ...input, invoice_number: '' });

    expect(res.success).toBe(true);
    expect(create.mock.calls[0]![1]).toMatchObject({ invoice_number: 'INV-2026-005', serial_number: 5 });
  });
});
