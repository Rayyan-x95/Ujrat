import { describe, it, expect, vi, beforeEach } from 'vitest';
import { InvoiceService } from '@/features/invoices/services/InvoiceService';
import { InvoiceRepository } from '@/features/invoices/repositories/InvoiceRepository';

vi.mock('@/features/invoices/repositories/InvoiceRepository', () => ({
  InvoiceRepository: {
    getById: vi.fn(),
    update: vi.fn(),
  },
}));

vi.mock('@/features/auth/services/LoggingService', () => ({
  LoggingService: {
    logActivity: vi.fn().mockResolvedValue({ success: true }),
  },
}));

const WS = 'ws-1';
const PROFILE = 'profile-1';
const INV = 'inv-1';

describe('InvoiceService money guards', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('updateInvoiceStatus(paid) rejects and never writes — settlement requires verified payment', async () => {
    const res = await InvoiceService.updateInvoiceStatus(WS, PROFILE, INV, 'paid');
    expect(res.success).toBe(false);
    if (!res.success) expect(res.error.message).toContain('cannot settle invoices');
    expect(InvoiceRepository.update).not.toHaveBeenCalled();
  });

  it('refuses to void an invoice with a payment under verification', async () => {
    vi.mocked(InvoiceRepository.getById).mockResolvedValue({
      id: INV,
      status: 'pending_verification',
      total: 11800,
      invoice_number: 'INV-001',
      invoice_items: [{ id: 'item-1' }],
    } as never);
    const res = await InvoiceService.updateInvoiceStatus(WS, PROFILE, INV, 'cancelled');
    expect(res.success).toBe(false);
    if (!res.success) expect(res.error.message).toContain('Reject the pending payment first');
    expect(InvoiceRepository.update).not.toHaveBeenCalled();
  });

  it('refuses to issue a draft with no line items', async () => {
    vi.mocked(InvoiceRepository.getById).mockResolvedValue({
      id: INV,
      status: 'draft',
      total: 11800,
      invoice_number: 'INV-001',
      invoice_items: [],
    } as never);
    const res = await InvoiceService.updateInvoiceStatus(WS, PROFILE, INV, 'sent');
    expect(res.success).toBe(false);
    if (!res.success) expect(res.error.message).toContain('no line items');
    expect(InvoiceRepository.update).not.toHaveBeenCalled();
  });

  it('refuses to issue a draft with a non-positive total', async () => {
    vi.mocked(InvoiceRepository.getById).mockResolvedValue({
      id: INV,
      status: 'draft',
      total: 0,
      invoice_number: 'INV-001',
      invoice_items: [{ id: 'item-1' }],
    } as never);
    const res = await InvoiceService.updateInvoiceStatus(WS, PROFILE, INV, 'sent');
    expect(res.success).toBe(false);
    if (!res.success) expect(res.error.message).toContain('non-positive total');
    expect(InvoiceRepository.update).not.toHaveBeenCalled();
  });
});
