import { DeliverableRepository } from '../repositories/DeliverableRepository';
import { ProjectRepository } from '@/features/projects/repositories/ProjectRepository';
import type { Result, Deliverable } from '@/shared/types';
import { LoggingService } from '@/features/auth/services/LoggingService';

export class DeliverableService {
  static async getDeliverables(workspaceId: string, projectId: string): Promise<Result<Deliverable[]>> {
    try {
      const data = await DeliverableRepository.getByProjectId(workspaceId, projectId);
      return { success: true, data };
    } catch (e) {
      return { success: false, error: e as Error };
    }
  }

  static async addDeliverable(
    workspaceId: string,
    profileId: string,
    projectId: string,
    deliverableData: {
      name: string;
      file_url: string;
      file_type: string;
      file_size: number;
    }
  ): Promise<Result<Deliverable>> {
    try {
      const project = await ProjectRepository.getProjectGuard(workspaceId, projectId);
      if (!project) throw new Error('Unauthorized project workspace access');
      if (project.status === 'archived' || project.status === 'completed') {
        throw new Error('Deliverables are locked for archived or completed projects');
      }

      const deliverable = await DeliverableRepository.addDeliverable(workspaceId, {
        workspace_id: workspaceId,
        project_id: projectId,
        name: deliverableData.name,
        file_url: deliverableData.file_url,
        file_type: deliverableData.file_type,
        file_size: deliverableData.file_size,
        uploaded_at: new Date().toISOString(),
        downloaded_at: null,
      });

      void LoggingService.logActivity({
        workspaceId,
        profileId,
        projectId,
        action: 'Deliverable Uploaded',
        details: { deliverableId: deliverable.id, name: deliverableData.name },
      });

      return { success: true, data: deliverable };
    } catch (e) {
      return { success: false, error: e as Error };
    }
  }

  static async addDeliverableLink(
    workspaceId: string,
    profileId: string,
    projectId: string,
    name: string,
    linkUrl: string
  ): Promise<Result<Deliverable>> {
    try {
      const project = await ProjectRepository.getProjectGuard(workspaceId, projectId);
      if (!project) throw new Error('Unauthorized project workspace access');
      if (project.status === 'archived' || project.status === 'completed') {
        throw new Error('Deliverables are locked for archived or completed projects');
      }

      if (!linkUrl || typeof linkUrl !== 'string') {
        throw new Error('Link URL is required');
      }
      let parsedUrl: URL;
      try {
        parsedUrl = new URL(linkUrl.trim());
      } catch {
        throw new Error('Invalid URL format');
      }
      if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
        throw new Error('Only HTTP and HTTPS links are allowed');
      }
      const validatedUrl = parsedUrl.toString();

      const deliverable = await DeliverableRepository.addDeliverable(workspaceId, {
        workspace_id: workspaceId,
        project_id: projectId,
        name,
        file_url: validatedUrl,
        file_type: 'link',
        file_size: 0,
        uploaded_at: new Date().toISOString(),
        downloaded_at: null,
      });

      void LoggingService.logActivity({
        workspaceId,
        profileId,
        projectId,
        action: 'Deliverable Link Added',
        details: { deliverableId: deliverable.id, name, linkUrl: validatedUrl },
      });

      return { success: true, data: deliverable };
    } catch (e) {
      return { success: false, error: e as Error };
    }
  }

  static async removeDeliverable(
    workspaceId: string,
    profileId: string,
    id: string
  ): Promise<Result<void>> {
    try {
      await DeliverableRepository.softDelete(workspaceId, id);

      void LoggingService.logActivity({
        workspaceId,
        profileId,
        action: 'Deliverable Removed',
        details: { deliverableId: id },
      });

      return { success: true, data: undefined };
    } catch (e) {
      return { success: false, error: e as Error };
    }
  }
}
