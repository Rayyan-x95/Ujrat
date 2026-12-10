import { supabase } from '@/shared/lib/supabaseClient';
import { COLUMNS } from '@/shared/utils/columns';
import type { Proposal, ProposalWithSections, ProposalInsert, ProposalUpdate } from '@/shared/types';

export class ProposalRepository {
  static async getByProjectId(workspaceId: string, projectId: string): Promise<ProposalWithSections | null> {
    const { data: proposal, error: propError } = await supabase
      .from('proposals')
      .select(COLUMNS.proposals)
      .eq('project_id', projectId)
      .eq('workspace_id', workspaceId)
      .is('deleted_at', null)
      .single();

    if (propError) {
      if (propError.code === 'PGRST116') return null;
      throw new Error(propError.message);
    }
    if (!proposal) return null;

    const { data: sections, error: sectionsError } = await supabase
      .from('proposal_sections')
      .select(COLUMNS.proposalSections)
      .eq('proposal_id', proposal.id)
      .eq('workspace_id', workspaceId)
      .is('deleted_at', null)
      .order('sort_order', { ascending: true });
    if (sectionsError) throw new Error(sectionsError.message);

    return {
      ...proposal,
      proposal_sections: sections || [],
    };
  }

  static async getByProposalId(workspaceId: string, proposalId: string): Promise<ProposalWithSections | null> {
    const { data: proposal, error: propError } = await supabase
      .from('proposals')
      .select(COLUMNS.proposals)
      .eq('id', proposalId)
      .eq('workspace_id', workspaceId)
      .is('deleted_at', null)
      .single();

    if (propError) {
      if (propError.code === 'PGRST116') return null;
      throw new Error(propError.message);
    }
    if (!proposal) return null;

    const { data: sections, error: sectionsError } = await supabase
      .from('proposal_sections')
      .select(COLUMNS.proposalSections)
      .eq('proposal_id', proposal.id)
      .eq('workspace_id', workspaceId)
      .is('deleted_at', null)
      .order('sort_order', { ascending: true });
    if (sectionsError) throw new Error(sectionsError.message);

    return {
      ...proposal,
      proposal_sections: sections || [],
    };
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
