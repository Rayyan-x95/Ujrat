import { supabase } from '@/shared/lib/supabaseClient';
import { fetchAllPages, getListPage } from '@/shared/utils/repository';

export class SettingsRepository {
  static async fetchAllRows(table: string, columns: string, workspaceId: string): Promise<Record<string, unknown>[]> {
    const result = await fetchAllPages<Record<string, unknown>>(page =>
      getListPage<Record<string, unknown>>(
        (supabase as any).from(table).select(columns, { count: 'exact' }).eq('workspace_id', workspaceId),
        { page, pageSize: 1000 },
      )
    );
    return result.data;
  }
}
