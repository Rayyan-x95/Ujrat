import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { FeedbackService, type SubmitFeedbackInput } from '../services/FeedbackService';
import { unwrapResult } from '@/shared/utils/result';

export function useFeedback(workspaceId: string, profileId: string) {
  const queryClient = useQueryClient();

  const feedbackQuery = useQuery({
    queryKey: ['feedback', workspaceId, profileId],
    queryFn: async () => {
      const res = await FeedbackService.listFeedback(workspaceId, profileId);
      return unwrapResult(res);
    },
    enabled: !!workspaceId && !!profileId,
  });

  const submitMutation = useMutation({
    mutationFn: async (input: SubmitFeedbackInput) => {
      const res = await FeedbackService.submitFeedback(workspaceId, profileId, input);
      return unwrapResult(res);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['feedback', workspaceId, profileId] });
    },
  });

  return {
    feedbackList: feedbackQuery.data ?? [],
    isLoading: feedbackQuery.isLoading,
    isError: feedbackQuery.isError,
    error: feedbackQuery.error,
    refetch: feedbackQuery.refetch,
    submitFeedback: submitMutation.mutateAsync,
    isSubmitting: submitMutation.isPending,
  };
}
