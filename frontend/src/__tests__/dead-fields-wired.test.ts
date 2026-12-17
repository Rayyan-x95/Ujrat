import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ClientSchema, WorkspaceSettingsSchema } from '@/shared/validation/schemas';
import { InvoiceService } from '@/features/invoices/services/InvoiceService';
import { InvoiceRepository } from '@/features/invoices/repositories/InvoiceRepository';
import { ProjectRepository } from '@/features/projects/repositories/ProjectRepository';
import { ClientRepository } from '@/features/clients/repositories/ClientRepository';
import { WorkspaceService } from '@/features/workspace/services/WorkspaceService';
import { LoggingService } from '@/features/auth/services/LoggingService';
import { BACKUP_TABLES } from '@/features/settings/repositories/SettingsRepository';
import { StorageService } from '@/features/settings/services/StorageService';
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';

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
  invoice_number: '001',
  invoice_date: '2026-11-08',
  due_date: '2026-11-22',
  items: [{ description: 'Design', quantity: 1, rate: 1000, gst_rate: 18 }],
};

function mockSettings(extra: Record<string, unknown> = {}) {
  vi.spyOn(WorkspaceService, 'getSettings').mockResolvedValue({
    success: true,
    data: { is_gst_registered: true, state: 'KA', gstin: '29AAAAA1111A1Z1', tax_scheme: 'regular', ...extra },
  } as never);
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(ProjectRepository, 'getProjectGuard').mockResolvedValue({
    id: 'proj-1', client_id: 'cli-1', status: 'in_progress', name: 'Project',
  } as never);
  vi.spyOn(ClientRepository, 'getById').mockResolvedValue({
    id: 'cli-1', name: 'Acme', state: 'KA', gstin: null, currency: null,
  } as never);
  mockSettings();
  vi.spyOn(LoggingService, 'logActivity').mockResolvedValue(undefined as never);
  existingInvoice.mockResolvedValue({ data: null, error: null });
});

describe('client + settings schemas carry the formerly dead fields', () => {
  it('ClientSchema accepts pan/billing_address/currency and rejects a bad PAN', () => {
    const base = { name: 'Acme Client', email: 'a@acme.in' };
    expect(ClientSchema.parse({ ...base, pan: 'ABCDE1234F', billing_address: 'MG Road', currency: 'USD' }).pan).toBe('ABCDE1234F');
    expect(() => ClientSchema.parse({ ...base, pan: 'BADPAN' })).toThrow();
    expect(() => ClientSchema.parse({ ...base, currency: 'XXX' })).toThrow();
  });

  it('WorkspaceSettingsSchema accepts invoice prefix/next number', () => {
    const parsed = WorkspaceSettingsSchema.parse({ invoice_prefix: 'INVX', invoice_next_number: 50, preferred_currency: 'EUR' });
    expect(parsed.invoice_prefix).toBe('INVX');
    expect(parsed.invoice_next_number).toBe(50);
    expect(() => WorkspaceSettingsSchema.parse({ invoice_prefix: 'HAS-DASH-TOOLONG' })).toThrow();
  });
});

describe('logo/avatar upload + download stamp wiring', () => {
  it('StorageService.publicUrl passes absolute URLs through and rejects empty paths', () => {
    expect(StorageService.publicUrl('branding', 'https://x.supabase.co/storage/v1/object/public/branding/logo.png'))
      .toBe('https://x.supabase.co/storage/v1/object/public/branding/logo.png');
    expect(StorageService.publicUrl('avatars', null)).toBeUndefined();
    expect(StorageService.publicUrl('avatars', '')).toBeUndefined();
  });

  it('settings uploads logo to branding and avatar to avatars; signed-url stamps downloaded_at', () => {
    const root = process.cwd();
    const srcDir = existsSync(path.join(root, 'src/features/settings'))
      ? path.join(root, 'src')
      : path.join(root, '../frontend/src');
    const backendDir = existsSync(path.join(root, 'backend/supabase/functions'))
      ? path.join(root, 'backend/supabase/functions')
      : path.join(root, '../backend/supabase/functions');
    const settings = readFileSync(path.join(srcDir, 'features/settings/components/SettingsTemplate.tsx'), 'utf8');
    expect(settings).toContain("uploadFile(workspaceId, 'branding'");
    expect(settings).toContain("uploadFile(workspaceId, 'avatars'");
    const edge = readFileSync(path.join(backendDir, 'create-signed-url/index.ts'), 'utf8');
    expect(edge).toContain("update({ downloaded_at: new Date().toISOString() })");
  });
});

describe('InvoiceService numbering + currency defaults', () => {
  it('uses the workspace invoice prefix when the number has no prefix segment', async () => {
    mockSettings({ invoice_prefix: 'INVX' });
    const create = vi.spyOn(InvoiceRepository, 'create').mockResolvedValue({ id: 'inv-1' } as never);

    const res = await InvoiceService.createInvoice('ws-1', 'prof-1', 'proj-1', input);

    expect(res.success).toBe(true);
    expect(create.mock.calls[0]?.[1]).toMatchObject({ prefix: 'INVX' });
  });

  it('rejects a non-INR default currency without an exchange rate', async () => {
    mockSettings({ preferred_currency: 'USD' });
    const create = vi.spyOn(InvoiceRepository, 'create');

    const res = await InvoiceService.createInvoice('ws-1', 'prof-1', 'proj-1', input);

    expect(res.success).toBe(false);
    expect((res as { error: Error }).error.message).toMatch(/Exchange rate to INR is required for USD/);
    expect(create).not.toHaveBeenCalled();
  });

  it('blank invoice number auto-generates with workspace prefix + next-number floor', async () => {
    mockSettings({ invoice_prefix: 'INVX', invoice_next_number: 50 });
    existingInvoice.mockResolvedValue({ data: { serial_number: 7 }, error: null });
    const create = vi.spyOn(InvoiceRepository, 'create').mockResolvedValue({ id: 'inv-1' } as never);

    const res = await InvoiceService.createInvoice('ws-1', 'prof-1', 'proj-1', { ...input, invoice_number: '' });

    expect(res.success).toBe(true);
    expect(create.mock.calls[0]?.[1]).toMatchObject({ invoice_number: 'INVX-2026-050', serial_number: 50, prefix: 'INVX' });
  });

  it('backup table list is single-sourced and free of dead columns', () => {
    expect(BACKUP_TABLES.map((t) => t.key)).toEqual([
      'clients', 'projects', 'invoices', 'invoice_items', 'payments',
      'payment_attempts', 'contracts', 'contract_signatures', 'deliverables',
      'proposals', 'project_briefs',
    ]);
    const invoices = BACKUP_TABLES.find((t) => t.key === 'invoices');
    expect(invoices?.columns).not.toContain('pdf_url');
    const briefs = BACKUP_TABLES.find((t) => t.key === 'project_briefs');
    expect(briefs?.columns).not.toContain('attachments');
  });

  it('contract title derivation no longer stores the whole agreement body', () => {
    const root = process.cwd();
    const srcDir = existsSync(path.join(root, 'src/features/contracts'))
      ? path.join(root, 'src')
      : path.join(root, '../frontend/src');
    const src = readFileSync(path.join(srcDir, 'features/contracts/repositories/ContractRepository.ts'), 'utf8');
    expect(src).toContain('firstLine.slice(0, 80)');
    expect(src).not.toContain("cd.title || cd.introduction || 'Contract'");
  });

  it('invoice versions are surfaced in the edit dialog', () => {
    const root = process.cwd();
    const srcDir = existsSync(path.join(root, 'src/features/invoices'))
      ? path.join(root, 'src')
      : path.join(root, '../frontend/src');
    const repo = readFileSync(path.join(srcDir, 'features/invoices/repositories/InvoiceRepository.ts'), 'utf8');
    expect(repo).toContain("from('invoice_versions')");
    const dialogs = readFileSync(path.join(srcDir, 'features/invoices/components/InvoiceDialogs.tsx'), 'utf8');
    expect(dialogs).toContain('Saved snapshots');
  });

  it('proceeds when an exchange rate is supplied for a non-INR invoice', async () => {
    const create = vi.spyOn(InvoiceRepository, 'create').mockResolvedValue({ id: 'inv-1' } as never);

    const res = await InvoiceService.createInvoice('ws-1', 'prof-1', 'proj-1', {
      ...input,
      currency: 'USD',
      exchange_rate: 83.5,
    });

    expect(res.success).toBe(true);
    expect(create.mock.calls[0]?.[1]).toMatchObject({ currency: 'USD', exchange_rate: 83.5 });
  });
});
