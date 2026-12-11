import { ProposalRepository } from '../repositories/ProposalRepository';
import { ProjectRepository } from '@/features/projects/repositories/ProjectRepository';
import { ProposalSchema } from '@/shared/validation/schemas';
import type { Result, Proposal, ProposalStatus, ProposalInsert, ProjectStatus } from '@/shared/types';
import { LoggingService } from '@/features/auth/services/LoggingService';
import { ProposalStateMachine, ProjectStateMachine } from '@/shared/utils/StateMachine';

export class ProposalService {
  static async getProposal(workspaceId: string, projectId: string): Promise<Result<Proposal | null>> {
    try {
      const data = await ProposalRepository.getByProjectId(workspaceId, projectId);
      return { success: true, data };
    } catch (e) {
      return { success: false, error: e as Error };
    }
  }

  static async saveProposal(
    workspaceId: string,
    profileId: string,
    projectId: string,
    proposalId: string | undefined,
    proposalData: ProposalInsert,
    status: 'draft' | 'sent'
  ): Promise<Result<Proposal>> {
    try {
      // Guard and existing-proposal lookup are independent reads: overlap them.
      const projectPromise = ProjectRepository.getProjectGuard(workspaceId, projectId);
      const existingPromise = ProposalRepository.getByProjectId(workspaceId, projectId);
      existingPromise.catch(() => { /* surfaced at the await below */ });
      const project = await projectPromise;
      if (!project) throw new Error('Unauthorized project workspace access');

      // Once the workflow has moved past approval, re-sending the proposal
      // only breaks the client's approve action (the RPC now refuses it
      // because the project is no longer in 'proposal').
      if (status === 'sent' && ['approved', 'contract_signed', 'advance_paid', 'in_progress', 'delivered', 'invoice_sent', 'paid', 'completed'].includes(project.status)) {
        throw new Error('Proposal is locked once the project moves past the proposal stage');
      }

      const validated = ProposalSchema.parse({
        introduction: proposalData.introduction || '',
        scope: proposalData.scope || '',
        deliverables: proposalData.deliverables || [],
        timeline: proposalData.timeline || '',
        pricing: proposalData.pricing || 0,
        revision_policy: proposalData.revision_policy || '',
        terms: proposalData.terms || '',
        status,
      });

      const fullProposalData = {
        introduction: validated.introduction ?? null,
        scope: validated.scope ?? null,
        deliverables: validated.deliverables ?? [],
        timeline: validated.timeline ?? null,
        pricing: validated.pricing,
        revision_policy: validated.revision_policy ?? null,
        terms: validated.terms ?? null,
        status: validated.status,
        client_feedback: validated.client_feedback ?? null,
        workspace_id: workspaceId,
        project_id: projectId,
      };

      let resolvedProposalId = proposalId;
      let currentStatus: ProposalStatus = 'draft';

      const existingProposal = await existingPromise;
      if (existingProposal) {
        if (proposalId && proposalId !== existingProposal.id) {
          throw new Error('Proposal does not belong to this project');
        }
        resolvedProposalId = existingProposal.id;
        currentStatus = existingProposal.status as ProposalStatus;
      } else if (proposalId) {
        const currentProposal = await ProposalRepository.getByProposalId(workspaceId, proposalId);
        if (currentProposal) {
          if (currentProposal.project_id !== projectId) {
            throw new Error('Proposal does not belong to this project');
          }
          currentStatus = currentProposal.status as ProposalStatus;
        }
      }

      const transition = ProposalStateMachine.transition(currentStatus, status as ProposalStatus, {
        proposalId: resolvedProposalId || 'new'
      });

      let proposal;
      if (resolvedProposalId) {
        const { client_feedback: _cf, ...updatePayload } = fullProposalData;
        proposal = await ProposalRepository.update(workspaceId, resolvedProposalId, updatePayload);
      } else {
        proposal = await ProposalRepository.create(workspaceId, fullProposalData);
      }

      void LoggingService.logActivity({
        workspaceId,
        profileId,
        projectId,
        action: transition.activityLog.action,
        details: { ...transition.activityLog.details, proposalId: proposal.id },
      });

      // The proposal is already persisted at this point and the DB trigger
      // rejects a status the project is not in, so skip the move instead of
      // failing the whole call after the write.
      if (status === 'sent' && ProjectStateMachine.validate(project.status as ProjectStatus, 'proposal')) {
        await ProjectRepository.update(workspaceId, projectId, { status: 'proposal' });
      }

      return { success: true, data: proposal };
    } catch (e) {
      return { success: false, error: e as Error };
    }
  }
}
