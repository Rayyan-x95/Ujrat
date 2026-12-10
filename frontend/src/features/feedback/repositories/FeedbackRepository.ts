import { supabase } from '@/shared/lib/supabaseClient';
import { COLUMNS } from '@/shared/utils/columns';
import type { UserFeedback, UserFeedbackInsert } from '@/shared/types';

export class FeedbackRepository {
  static async listByUser(
    workspaceId: string,
    profileId: string
  ): Promise<UserFeedback[]> {
    if (!workspaceId || !profileId) return [];

    const { data, error } = await supabase
      .from('user_feedback')
      .select(COLUMNS.userFeedback)
      .eq('workspace_id', workspaceId)
      .eq('profile_id', profileId)
      .is('deleted_at', null)
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) throw new Error(error.message);
    return (data || []) as UserFeedback[];
  }

  static async create(payload: UserFeedbackInsert): Promise<UserFeedback> {
    const { data, error } = await supabase
      .from('user_feedback')
      .insert(payload)
      .select(COLUMNS.userFeedback)
      .single();

    if (error) throw new Error(error.message);
    return data as UserFeedback;
  }
}
