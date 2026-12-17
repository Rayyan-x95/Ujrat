import { supabase } from '@/shared/lib/supabaseClient';
import { COLUMNS } from '@/shared/utils/columns';
import type { ProjectBrief, ProjectBriefInsert } from '@/shared/types';

export class BriefRepository {
  static async getByProjectId(workspaceId: string, projectId: string): Promise<ProjectBrief | null> {
    const { data, error } = await supabase
      .from('project_briefs')
      .select(COLUMNS.projectBriefs)
      .eq('project_id', projectId)
      .eq('workspace_id', workspaceId)
      .is('deleted_at', null)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null;
      throw new Error(error.message);
    }
    // Cast: select(COLUMNS.projectBriefs) is typed generically.
    return data as unknown as ProjectBrief | null;
  }

  static async createOrUpdate(
    workspaceId: string,
    projectId: string,
    briefData: Omit<ProjectBriefInsert, 'workspace_id' | 'project_id'>
  ): Promise<ProjectBrief> {
    // The upsert conflicts on project_id alone — verify the project really
    // belongs to this workspace first, or a known project UUID could
    // overwrite another tenant's brief.
    const { data: project, error: projectError } = await supabase
      .from('projects')
      .select('id')
      .eq('id', projectId)
      .eq('workspace_id', workspaceId)
      .is('deleted_at', null)
      .maybeSingle();
    if (projectError || !project) {
      throw new Error('Project not found in workspace');
    }

    const { data, error } = await supabase
      .from('project_briefs')
      .upsert({
        ...briefData,
        workspace_id: workspaceId,
        project_id: projectId,
        updated_at: new Date().toISOString(),
      } as ProjectBriefInsert, { onConflict: 'project_id' })
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data;
  }
}
