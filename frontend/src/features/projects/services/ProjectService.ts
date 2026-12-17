import { ProjectRepository } from '../repositories/ProjectRepository';
import { ClientRepository } from '@/features/clients/repositories/ClientRepository';
import { ProjectSchema } from '@/shared/validation/schemas';
import { LoggingService } from '@/features/auth/services/LoggingService';
import { ProjectStateMachine } from '@/shared/utils/StateMachine';
import type {
  Project,
  ProjectWithClient,
  Result,
  QueryOptions,
  PaginatedResult,
  ProjectStatus,
  ProjectInsert,
} from '@/shared/types';

export class ProjectService {
  static async listProjects(
    workspaceId: string,
    options: QueryOptions = {}
  ): Promise<Result<PaginatedResult<ProjectWithClient>>> {
    try {
      const data = await ProjectRepository.getAll(workspaceId, options);
      return { success: true, data };
    } catch (e) {
      return { success: false, error: e as Error };
    }
  }

  static async getProjectDetails(workspaceId: string, id: string): Promise<Result<ProjectWithClient | null>> {
    try {
      const data = await ProjectRepository.getById(workspaceId, id);
      return { success: true, data };
    } catch (e) {
      return { success: false, error: e as Error };
    }
  }

  static async getPortalViewStats(
    workspaceId: string,
    id: string,
  ): Promise<Result<{ count: number; lastViewedAt: string | null }>> {
    try {
      const data = await ProjectRepository.getPortalViewStats(workspaceId, id);
      return { success: true, data };
    } catch (e) {
      return { success: false, error: e as Error };
    }
  }

  /**
   * Regenerate-to-reveal: tokens are hashed at rest, so the raw value can
   * never be read back. Each call issues a fresh link and rotates the old one
   * into a 30-day grace window (the token before that stops working).
   */
  static async getProjectPortalToken(workspaceId: string, projectId: string, profileId?: string): Promise<Result<string | null>> {
    try {
      // Tokens are hashed at rest, so revealing one means rotating it.
      // shortcut: only the immediately previous link survives (30-day grace);
      // a second reveal retires the originally shared link. Per-link tokens
      // would fix this properly - see the grace migration note.
      const res = await this.regeneratePortalToken(workspaceId, projectId, false, profileId);
      if (res.success === false) throw res.error;
      return { success: true, data: res.data || null };
    } catch (e) {
      return { success: false, error: e as Error };
    }
  }

  static async regeneratePortalToken(workspaceId: string, projectId: string, revokePrevious = false, profileId?: string): Promise<Result<string>> {
    try {
      const project = await ProjectRepository.regeneratePortalToken(workspaceId, projectId, { revokePrevious });
      if (!project.portal_token) throw new Error('Could not generate a unique portal token');
      if (profileId) {
        void LoggingService.logActivity({
          workspaceId,
          profileId,
          projectId,
          action: 'Portal Link Regenerated',
          details: { revokePrevious },
        });
      }
      return { success: true, data: project.portal_token };
    } catch (e) {
      return { success: false, error: e as Error };
    }
  }

  static async addProject(
    workspaceId: string,
    profileId: string,
    projectData: Omit<Project, 'id' | 'workspace_id' | 'portal_token' | 'portal_token_hash' | 'deliverables' | 'created_at' | 'updated_at' | 'deleted_at'>
  ): Promise<Result<Project>> {
    try {
      const validated = ProjectSchema.parse(projectData);

      const client = await ClientRepository.getById(workspaceId, validated.client_id);
      if (!client) {
        throw new Error('Unauthorized: Client does not belong to your workspace');
      }

      const project = await ProjectRepository.create(workspaceId, validated as ProjectInsert);

      void LoggingService.logActivity({
        workspaceId,
        profileId,
        projectId: project.id,
        action: 'Project Created',
        details: { name: project.name },
      });

      return { success: true, data: project };
    } catch (e) {
      return { success: false, error: e as Error };
    }
  }

  static async editProject(
    workspaceId: string,
    profileId: string,
    id: string,
    projectData: Partial<Project>
  ): Promise<Result<Project>> {
    try {
      const current = await ProjectRepository.getProjectGuard(workspaceId, id);
      if (!current) {
        throw new Error('Project not found');
      }
      // Changing the linked client requires the same ownership check as create.
      if (projectData.client_id && projectData.client_id !== current.client_id) {
        const client = await ClientRepository.getById(workspaceId, projectData.client_id);
        if (!client) {
          throw new Error('Unauthorized: Client does not belong to your workspace');
        }
      }

      const project = await ProjectRepository.update(workspaceId, id, projectData);

      void LoggingService.logActivity({
        workspaceId,
        profileId,
        projectId: id,
        action: 'Project Updated',
        details: { name: project.name },
      });

      return { success: true, data: project };
    } catch (e) {
      return { success: false, error: e as Error };
    }
  }

  static async removeProject(
    workspaceId: string,
    profileId: string,
    id: string
  ): Promise<Result<void>> {
    try {
      await ProjectRepository.softDelete(workspaceId, id);

      void LoggingService.logActivity({
        workspaceId,
        profileId,
        projectId: id,
        action: 'Project Deleted',
        details: {},
      });

      return { success: true, data: undefined };
    } catch (e) {
      return { success: false, error: e as Error };
    }
  }

  static async updateProjectStatus(
    workspaceId: string,
    profileId: string,
    id: string,
    status: Project['status']
  ): Promise<Result<Project>> {
    try {
      const currentProject = await ProjectRepository.getProjectGuard(workspaceId, id);
      if (!currentProject) {
        throw new Error('Project not found');
      }

      const currentStatus = currentProject.status;
      const transition = currentStatus !== status
        ? ProjectStateMachine.transition(currentStatus as ProjectStatus, status as ProjectStatus, {
            projectName: currentProject.name,
          })
        : null;

      const project = await ProjectRepository.update(workspaceId, id, { status });

      // Log only after the write succeeds — a DB-rejected transition must
      // not leave a false entry in the audit trail.
      if (transition) {
        void LoggingService.logActivity({
          workspaceId,
          profileId,
          projectId: id,
          action: transition.activityLog.action,
          details: transition.activityLog.details,
        });
      }
      return { success: true, data: project };
    } catch (e) {
      return { success: false, error: e as Error };
    }
  }

}