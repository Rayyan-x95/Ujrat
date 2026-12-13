import { supabase } from '@/shared/lib/supabaseClient';
import { fetchAllPages, getListPage } from '@/shared/utils/repository';

// The workspace backup's table/column list — the single source for both
// the export loop (SettingsTemplate) and the allow-list below. Never
// caller-supplied names. Explicit columns: portal token hashes are
// credentials, `ip_address` is third-party personal data, and `file_url`
// points at files that are not in this archive — none belong in a backup.
export const BACKUP_TABLES = [
  { key: 'clients', columns: 'id, workspace_id, name, company, email, phone, whatsapp, address, notes, status, state, gstin, pan, billing_address, currency, created_at, updated_at, deleted_at' },
  { key: 'projects', columns: 'id, workspace_id, client_id, name, description, budget, timeline_start, timeline_end, deliverables, notes, status, portal_token_expires_at, created_at, updated_at, deleted_at' },
  { key: 'invoices', columns: 'id, workspace_id, project_id, invoice_number, invoice_date, due_date, notes, gstin, subtotal, taxable_amount, discount_amount, discount_type, discount_scope, cess_amount, cgst, sgst, igst, total, tds_section, tds_rate, tds_amount, net_receivable, round_off, currency, exchange_rate, exchange_rate_date, inr_total, supply_type, tax_scheme, lut_number, lut_date, status, freelancer_gstin, client_gstin, freelancer_state, client_state, is_interstate, is_zero_rated, is_reverse_charge, outstanding_balance, prefix, year, serial_number, revision_number, created_at, updated_at, deleted_at' },
  { key: 'invoice_items', columns: 'id, workspace_id, invoice_id, description, quantity, rate, gst_rate, hsn_code, sac_code, unit, discount_amount, taxable_amount, cess_rate, cess_amount, cgst_amount, sgst_amount, igst_amount, line_total, amount' },
  { key: 'payments', columns: 'id, workspace_id, invoice_id, amount, payment_method, transaction_reference, payment_date, status, verifier_id, verified_at, notes, created_at, updated_at, deleted_at' },
  { key: 'payment_attempts', columns: 'id, payment_request_id, workspace_id, invoice_id, utr_number, amount, status, rejection_reason, screenshot_url, notes, attempted_at' },
  { key: 'contracts', columns: 'id, workspace_id, project_id, title, content, introduction, payment_schedule, terms, status, created_at, updated_at, deleted_at' },
  { key: 'contract_signatures', columns: 'id, workspace_id, contract_id, signature_name, signature_image, signature_type, signature_date, created_at' },
  { key: 'deliverables', columns: 'id, workspace_id, project_id, name, file_type, file_size, uploaded_at, downloaded_at, created_at, deleted_at' },
  { key: 'proposals', columns: 'id, workspace_id, project_id, introduction, scope, deliverables, timeline, pricing, terms, status, client_feedback, created_at, updated_at, deleted_at' },
  { key: 'project_briefs', columns: 'id, workspace_id, project_id, description, goals, deadline, budget, references, status, client_feedback, client_feedback_at, submitted_at, created_at, updated_at, deleted_at' },
] as const;

export type BackupTableName = (typeof BACKUP_TABLES)[number]['key'];

// A backup that cannot finish inside this bound fails loudly instead of
// stringifying an unbounded archive held in memory.
export const MAX_BACKUP_ROWS_PER_TABLE = 50_000;

export class SettingsRepository {
  static async fetchAllRows(table: BackupTableName, columns: string, workspaceId: string): Promise<Record<string, unknown>[]> {
    const result = await fetchAllPages<Record<string, unknown>>(page =>
      getListPage<Record<string, unknown>>(
        // Deterministic order: pages are fetched in parallel, so an unordered
        // query can repeat or skip rows between requests.
        (supabase as any).from(table).select(columns, { count: 'exact' }).eq('workspace_id', workspaceId).order('id'),
        { page, pageSize: 1000 },
      ),
      MAX_BACKUP_ROWS_PER_TABLE,
    );
    return result.data;
  }
}
