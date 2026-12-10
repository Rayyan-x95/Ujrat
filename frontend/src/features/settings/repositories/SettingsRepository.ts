import { supabase } from '@/shared/lib/supabaseClient';
import { fetchAllPages, getListPage } from '@/shared/utils/repository';

// Tables the workspace backup is allowed to read — never caller-supplied names.
export type BackupTableName =
  | 'clients' | 'projects' | 'invoices' | 'payments' | 'invoice_items'
  | 'contracts' | 'contract_signatures' | 'deliverables' | 'proposals'
  | 'project_briefs' | 'payment_attempts';

// A backup that cannot finish inside this bound fails loudly instead of
// stringifying an unbounded archive held in memory.
export const MAX_BACKUP_ROWS_PER_TABLE = 50_000;

export class SettingsRepository {
  static async fetchAllRows(table: BackupTableName, columns: string, workspaceId: string): Promise<Record<string, unknown>[]> {
    const result = await fetchAllPages<Record<string, unknown>>(page =>
      getListPage<Record<string, unknown>>(
        (supabase as any).from(table).select(columns, { count: 'exact' }).eq('workspace_id', workspaceId),
        { page, pageSize: 1000 },
      ),
      MAX_BACKUP_ROWS_PER_TABLE,
    );
    return result.data;
  }
}
