import { supabase } from '@/shared/lib/supabaseClient';
import { softDeleteRecord } from '@/shared/utils/repository';
import { COLUMNS } from '@/shared/utils/columns';
import type { Deliverable, DeliverableInsert } from '@/shared/types';

export class DeliverableRepository {

  static async getByProjectId(workspaceId: string, projectId: string): Promise<Deliverable[]> {
    const { data, error } = await supabase
      .from('deliverables')
      .select(COLUMNS.deliverables)
      .eq('project_id', projectId)
      .eq('workspace_id', workspaceId)
      .is('deleted_at', null)
      .order('created_at', { ascending: false })
      // Non-critical list view; dashboards page through getAll. 500 is well past any real project.
      .limit(500);

    if (error) throw new Error(error.message);
    // Cast: select(COLUMNS.deliverables) is typed generically.
    return (data || []) as unknown as Deliverable[];
  }

  static async addDeliverable(workspaceId: string, deliverableData: DeliverableInsert): Promise<Deliverable> {
    const { data, error } = await supabase
      .from('deliverables')
      .insert({
        ...deliverableData,
        workspace_id: workspaceId,
      })
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data;
  }

  static async softDelete(workspaceId: string, id: string): Promise<void> {
    const { data } = await supabase
      .from('deliverables')
      .select('file_url')
      .eq('id', id)
      .eq('workspace_id', workspaceId)
      .maybeSingle();
    await softDeleteRecord('deliverables', workspaceId, id);
    const fileUrl = (data as { file_url?: string | null } | null)?.file_url;
    if (fileUrl && !/^https?:\/\//i.test(fileUrl)) {
      // Best effort: the row is already gone, so a failed cleanup only
      // leaves storage cost, not a dangling pointer.
      await supabase.storage.from('deliverables').remove([fileUrl]).catch(() => undefined);
    }
  }
}