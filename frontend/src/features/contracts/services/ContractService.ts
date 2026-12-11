import { ContractRepository } from '../repositories/ContractRepository';
import { ProjectRepository } from '@/features/projects/repositories/ProjectRepository';
import { ContractSchema } from '@/shared/validation/schemas';
import type { Result, Contract, ContractStatus, ProjectStatus } from '@/shared/types';
import { LoggingService } from '@/features/auth/services/LoggingService';
import { ContractStateMachine, ProjectStateMachine } from '@/shared/utils/StateMachine';

export class ContractService {
  static async saveContract(
    workspaceId: string,
    profileId: string,
    projectId: string,
    contractId: string | undefined,
    content: string,
    status: 'draft' | 'sent',
    fields?: { payment_schedule?: string | undefined; terms?: string | undefined }
  ): Promise<Result<Contract>> {
    try {
      // Guard and existing-contract lookup are independent reads: overlap them.
      const projectPromise = ProjectRepository.getProjectGuard(workspaceId, projectId);
      const existingPromise = ContractRepository.getByProjectId(workspaceId, projectId);
      existingPromise.catch(() => { /* surfaced at the await below */ });
      const project = await projectPromise;
      if (!project) throw new Error('Unauthorized project workspace access');

      // The caller-supplied contractId is never trusted as the update
      // target: only this project's own contract (looked up below) may be
      // updated, so a foreign id cannot rewrite another project's contract.
      let resolvedContractId: string | undefined;
      let currentStatus: ContractStatus = 'draft';

      const existingContract = await existingPromise;
      if (existingContract) {
        if (contractId && contractId !== existingContract.id) {
          throw new Error('Contract does not belong to this project');
        }
        resolvedContractId = existingContract.id;
        currentStatus = existingContract.status as ContractStatus;
      }

      // Transition check ahead of persistence
      const transition = ContractStateMachine.transition(currentStatus, status as ContractStatus, {
        contractId: resolvedContractId || 'new-contract',
      });

      const validated = ContractSchema.parse({
        workspace_id: workspaceId,
        project_id: projectId,
        introduction: content,
        payment_schedule: fields?.payment_schedule ?? existingContract?.payment_schedule ?? '',
        terms: fields?.terms ?? existingContract?.terms ?? '',
        status,
      });

      let contract: Contract;
      if (resolvedContractId) {
        contract = await ContractRepository.update(workspaceId, resolvedContractId, {
          introduction: validated.introduction,
          status: validated.status,
          payment_schedule: validated.payment_schedule ?? null,
          terms: validated.terms ?? null,
        });
      } else {
        contract = await ContractRepository.create(workspaceId, {
          workspace_id: workspaceId,
          project_id: projectId,
          // title/content are NOT NULL with no DB fallback for title (the
          // sync trigger only mirrors introduction <-> content).
          title: validated.introduction || 'Contract',
          content: validated.introduction,
          introduction: validated.introduction,
          payment_schedule: validated.payment_schedule ?? null,
          terms: validated.terms ?? null,
          status: validated.status,
        });
      }

      void LoggingService.logActivity({
        workspaceId,
        profileId,
        projectId,
        action: transition.activityLog.action,
        details: { ...transition.activityLog.details, contractId: contract.id },
      });

      // The contract is already persisted at this point and the DB trigger
      // rejects a status the project is not in, so skip the move instead of
      // failing the whole call after the write.
      if (status === 'sent' && ProjectStateMachine.validate(project.status as ProjectStatus, 'approved')) {
        await ProjectRepository.update(workspaceId, projectId, { status: 'approved' });
      }

      return { success: true, data: contract };
    } catch (e) {
      return { success: false, error: e as Error };
    }
  }
}
