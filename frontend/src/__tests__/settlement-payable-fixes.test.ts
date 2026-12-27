// @vitest-environment jsdom
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { InvoiceService } from '@/features/invoices/services/InvoiceService';
import { InvoiceRepository } from '@/features/invoices/repositories/InvoiceRepository';
import { ProjectRepository } from '@/features/projects/repositories/ProjectRepository';
import { ClientRepository } from '@/features/clients/repositories/ClientRepository';
import { WorkspaceService } from '@/features/workspace/services/WorkspaceService';
import { LoggingService } from '@/features/auth/services/LoggingService';

const ROOT = process.cwd();
const MIGRATIONS = existsSync(path.join(ROOT, 'backend/supabase/migrations'))
  ? path.join(ROOT, 'backend/supabase/migrations')
  : path.resolve(ROOT, '../backend/supabase/migrations');
const read = (file: string) => readFileSync(path.join(MIGRATIONS, file), 'utf8');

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

interface CreatePayload {
  tds_amount: number;
  net_receivable: number;
  total: number;
  outstanding_balance: number;
}

/**
 * Pins for the 2026-12-27 audit fixes. The repo's convention for
 * backend-bound invariants: assert the authoritative SQL/source here,
 * behaviour-test the frontend half where a harness exists.
 */
describe('20261227000001 — portal brief feedback writes only real columns', () => {
  const sql = read('20261227000001_fix_portal_brief_feedback.sql');

  it('no longer writes client_feedback_at (column exists only on project_briefs)', () => {
    // The write form is what broke; the header comment may name the column.
    expect(sql).not.toContain('client_feedback_at =');
    expect(sql).not.toMatch(/SET\s+client_feedback_at/);
  });

  it('still stores the notes on the proposal and moves it to revision_requested', () => {
    expect(sql).toContain('UPDATE public.proposals');
    expect(sql).toContain('client_feedback = feedback_val');
    expect(sql).toContain("status = 'revision_requested'");
  });

  it('stays token-gated with the expiry predicate', () => {
    expect(sql).toContain('portal_token_hash = encode(sha256(token_val::bytea)');
    expect(sql).toContain('portal_token_is_live');
  });
});

describe('20261227000002 — TDS invoices settle against the payable, not the gross total', () => {
  const sql = read('20261227000002_tds_settlement_payable.sql');

  it('defines the payable as total less TDS, clamped at zero', () => {
    expect(sql).toContain('GREATEST(COALESCE(v_invoice.total, 0) - COALESCE(v_invoice.tds_amount, 0), 0)');
  });

  it('coverage checks in verify_payment_transactional key off the payable', () => {
    expect(sql).toContain('IF v_completed_sum < v_payable THEN');
    expect(sql).not.toMatch(/IF v_completed_sum < v_invoice\.total THEN/);
  });

  it('balance recomputation and paid-status use the payable', () => {
    expect(sql).toContain('v_new_balance := GREATEST(0, v_payable - v_completed_sum);');
    expect(sql).toContain('WHEN v_completed_sum >= v_payable THEN');
  });

  it('the immutability balance guard accepts payable-minus-completed', () => {
    expect(sql).toContain('GREATEST(GREATEST(NEW.total - COALESCE(NEW.tds_amount, 0), 0) - v_completed_sum, 0)');
  });

  it('the draft-leave and mark-paid transition guards use the payable', () => {
    expect(sql).toContain('v_payable := GREATEST(COALESCE(NEW.total, 0) - COALESCE(NEW.tds_amount, 0), 0);');
    expect(sql).toContain('IF NEW.outstanding_balance IS DISTINCT FROM GREATEST(v_payable - v_completed_sum, 0) THEN');
    expect(sql).toContain('IF v_completed_sum < v_payable THEN');
  });

  it('keeps the RPC grants unchanged (same signature)', () => {
    expect(sql).toContain('REVOKE EXECUTE ON FUNCTION public.verify_payment_transactional(uuid, uuid, uuid, boolean, text, uuid) FROM PUBLIC, anon;');
    expect(sql).toContain('GRANT EXECUTE ON FUNCTION public.verify_payment_transactional(uuid, uuid, uuid, boolean, text, uuid) TO authenticated, service_role;');
  });
});

describe('20261227000003 — dead DB surface dropped', () => {
  const sql = read('20261227000003_drop_dead_db_surface.sql');

  it('drops the zero-caller tables and function', () => {
    expect(sql).toContain('DROP TABLE IF EXISTS public.proposal_sections CASCADE;');
    expect(sql).toContain('DROP TABLE IF EXISTS public.tds_certificates CASCADE;');
    expect(sql).toContain('DROP FUNCTION IF EXISTS public.html_escape(text);');
  });

  it('soft_delete_record no longer names the dropped table', () => {
    expect(sql).toContain('CREATE OR REPLACE FUNCTION public.soft_delete_record');
    expect(sql).not.toContain("p_table = 'proposal_sections'");
    // The surviving branches are untouched.
    expect(sql).toContain("p_table = 'projects'");
    expect(sql).toContain("p_table = 'workspaces'");
  });
});

describe('20261227000004 — dashboard unpaid count is INR-only like the money figures', () => {
  const sql = read('20261227000004_dashboard_count_currency_filter.sql');

  it("filters unpaid_invoice_count by currency = 'INR'", () => {
    expect(sql).toMatch(/'unpaid_invoice_count', \(\s*SELECT COUNT\(\*\) FROM inv\s*WHERE currency = 'INR' AND status NOT IN \('paid', 'cancelled', 'draft'\)/);
  });
});

describe('frontend stores the payable as outstanding_balance', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    existingInvoice.mockResolvedValue({ data: null, error: null });
    vi.spyOn(ProjectRepository, 'getProjectGuard').mockResolvedValue({
      id: 'proj-1', client_id: 'cli-1', status: 'in_progress', name: 'Project',
    } as never);
    vi.spyOn(ClientRepository, 'getById').mockResolvedValue({
      id: 'cli-1', name: 'Acme', state: 'KA', gstin: null,
    } as never);
    vi.spyOn(LoggingService, 'logActivity').mockResolvedValue(undefined as never);
  });

  it('a TDS invoice stores outstanding_balance = net_receivable, not the gross total', async () => {
    vi.spyOn(WorkspaceService, 'getSettings').mockResolvedValue({
      success: true,
      data: {
        is_gst_registered: true, state: 'KA', gstin: '29AAAAA1111A1Z1',
        tax_scheme: 'regular', default_tds_section: '194J',
      },
    } as never);
    const create = vi.spyOn(InvoiceRepository, 'create').mockResolvedValue({ id: 'inv-1' } as never);

    const res = await InvoiceService.createInvoice('ws-1', 'prof-1', 'proj-1', {
      invoice_number: '',
      invoice_date: '2026-12-27',
      due_date: '2027-01-26',
      items: [{ description: 'Design', quantity: 1, rate: 100000, gst_rate: 18 }],
    });

    expect(res.success).toBe(true);
    const payload = create.mock.calls[0]![1] as unknown as CreatePayload;
    expect(payload.tds_amount).toBeGreaterThan(0);
    expect(payload.net_receivable).toBeLessThan(payload.total);
    // The payable — not the gross total — is what settlement and the portal key off.
    expect(payload.outstanding_balance).toBe(payload.net_receivable);
  });

  it('a non-TDS invoice is unchanged: outstanding_balance equals the grand total', async () => {
    vi.spyOn(WorkspaceService, 'getSettings').mockResolvedValue({
      success: true,
      data: { is_gst_registered: true, state: 'KA', gstin: '29AAAAA1111A1Z1', tax_scheme: 'regular' },
    } as never);
    const create = vi.spyOn(InvoiceRepository, 'create').mockResolvedValue({ id: 'inv-2' } as never);

    const res = await InvoiceService.createInvoice('ws-1', 'prof-1', 'proj-1', {
      invoice_number: '',
      invoice_date: '2026-12-27',
      due_date: '2027-01-26',
      items: [{ description: 'Design', quantity: 1, rate: 100000, gst_rate: 18 }],
    });

    expect(res.success).toBe(true);
    const payload = create.mock.calls[0]![1] as unknown as CreatePayload;
    expect(payload.tds_amount).toBe(0);
    expect(payload.outstanding_balance).toBe(payload.total);
  });
});