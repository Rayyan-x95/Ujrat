import { FeedbackRepository } from '../repositories/FeedbackRepository';
import { FeedbackSchema } from '@/shared/validation/schemas';
import { LoggingService } from '@/features/auth/services/LoggingService';
import type { FeedbackCategory, Result, UserFeedback } from '@/shared/types';

export interface SubmitFeedbackInput {
  rating: number;
  category: FeedbackCategory;
  message: string;
  prompt_week?: 1 | 2 | null;
  page_context?: string | null;
}

export class FeedbackService {
  static async listFeedback(
    workspaceId: string,
    profileId: string
  ): Promise<Result<UserFeedback[]>> {
    try {
      const rows = await FeedbackRepository.listByUser(workspaceId, profileId);
      return { success: true, data: rows };
    } catch (e: unknown) {
      return { success: false, error: e instanceof Error ? e : new Error('Could not load feedback') };
    }
  }

  static async submitFeedback(
    workspaceId: string,
    profileId: string,
    input: SubmitFeedbackInput
  ): Promise<Result<UserFeedback>> {
    try {
      if (!workspaceId || !profileId) {
        return { success: false, error: new Error('Workspace session is not ready yet.') };
      }

      const parsed = FeedbackSchema.safeParse(input);
      if (!parsed.success) {
        const msg = parsed.error.issues[0]?.message || 'Invalid feedback submission';
        return { success: false, error: new Error(msg) };
      }

      const created = await FeedbackRepository.create({
        workspace_id: workspaceId,
        profile_id: profileId,
        rating: parsed.data.rating,
        category: parsed.data.category,
        message: parsed.data.message.trim(),
        prompt_week: parsed.data.prompt_week ?? null,
        page_context: parsed.data.page_context ?? null,
      });

      void LoggingService.logActivity({
        workspaceId,
        profileId,
        action: 'Feedback Submitted',
        details: {
          category: parsed.data.category,
          rating: parsed.data.rating,
          prompt_week: parsed.data.prompt_week ?? null,
        },
      });

      return { success: true, data: created };
    } catch (e: unknown) {
      return { success: false, error: e instanceof Error ? e : new Error('Failed to submit feedback') };
    }
  }
}
