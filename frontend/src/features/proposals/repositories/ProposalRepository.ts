import { supabase } from '@/shared/lib/supabaseClient';
import { COLUMNS } from '@/shared/utils/columns';
import type { Proposal, ProposalInsert, ProposalUpdate } from '@/shared/types';

export class ProposalRepository {
  private static async getOne(
    column: 'project_id' | 'id',
    value: string,
    workspaceId: string,
  ): Promise<Proposal | null> {
    const { data, error } = await supabase
      .from('proposals')
      .select(COLUMNS.proposals)
      .eq(column, value)
      .eq('workspace_id', workspaceId)
      .is('deleted_at', null)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null;
      throw new Error(error.message);
    }
    return data as unknown as Proposal | null;
  }

  static async getByProjectId(workspaceId: string, projectId: string): Promise<Proposal | null> {
    return ProposalRepository.getOne('project_id', projectId, workspaceId);
  }

  static async getByProposalId(workspaceId: string, proposalId: string): Promise<Proposal | null> {
    return ProposalRepository.getOne('id', proposalId, workspaceId);
  }

  static async create(workspaceId: string, proposalData: ProposalInsert): Promise<Proposal> {
    const { data, error } = await supabase
      .from('proposals')
      .insert({
        ...proposalData,
        workspace_id: workspaceId,
      })
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data;
  }

  static async update(workspaceId: string, id: string, proposalData: ProposalUpdate): Promise<Proposal> {
    const { data, error } = await supabase
      .from('proposals')
      .update(proposalData)
      .eq('id', id)
      .eq('workspace_id', workspaceId)
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data;
  }
}
