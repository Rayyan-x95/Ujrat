import { supabase } from '@/shared/lib/supabaseClient';
import { COLUMNS } from '@/shared/utils/columns';
import type { Contract, ContractInsert, ContractUpdate, ContractWithSignature } from '@/shared/types';

export class ContractRepository {

  static async getByProjectId(workspaceId: string, projectId: string): Promise<ContractWithSignature | null> {
    const { data: contract, error } = await supabase
      .from('contracts')
      .select(COLUMNS.contracts)
      .eq('project_id', projectId)
      .eq('workspace_id', workspaceId)
      .is('deleted_at', null)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null;
      throw new Error(error.message);
    }
    if (!contract) return null;

    const { data: signature, error: signatureError } = await supabase
      .from('contract_signatures')
      .select(COLUMNS.contractSignatures)
      .eq('contract_id', contract.id)
      .eq('workspace_id', workspaceId)
      .maybeSingle();
    if (signatureError) throw new Error(signatureError.message);

    return {
      ...contract,
      contract_signatures: signature || null,
    } as unknown as ContractWithSignature;
  }

  static async create(workspaceId: string, contractData: ContractInsert): Promise<Contract> {
    // `title` and `content` are NOT NULL in the DB schema.
    // The sync_contracts_introduction_and_content trigger keeps introduction ↔ content in sync,
    // but `title` has no trigger fallback — we must always supply it explicitly.
  const cd = contractData as any;
    const firstLine = String(cd.introduction || cd.content || '').split('\n').find((l: string) => l.trim())?.trim() || '';
    const derivedTitle = (typeof cd.title === 'string' && cd.title.trim()) || firstLine.slice(0, 80) || 'Contract';
    const payload = {
      workspace_id: workspaceId,
      project_id: contractData.project_id,
      title: derivedTitle,
      content: cd.introduction || cd.content || derivedTitle,
      introduction: cd.introduction || null,
      payment_schedule: contractData.payment_schedule || null,
      terms: contractData.terms || null,
      status: contractData.status || 'draft',
    };

    const { data, error } = await supabase.from('contracts')
      .insert(payload)
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data;
  }

  static async update(workspaceId: string, id: string, contractData: ContractUpdate): Promise<Contract> {
    const updatePayload: ContractUpdate = {};
    if (contractData.status !== undefined) updatePayload.status = contractData.status;
    if (contractData.introduction !== undefined) updatePayload.introduction = contractData.introduction;
    if (contractData.payment_schedule !== undefined) updatePayload.payment_schedule = contractData.payment_schedule;
    if (contractData.terms !== undefined) updatePayload.terms = contractData.terms;

    if (Object.keys(updatePayload).length === 0) {
      throw new Error('Contract update requires at least one mutable field');
    }

    const { data, error } = await supabase
      .from('contracts')
      .update(updatePayload)
      .eq('id', id)
      .eq('workspace_id', workspaceId)
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data;
  }
}
