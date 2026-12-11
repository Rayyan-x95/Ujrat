import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { BriefService } from '@/features/briefs';
import { unwrapResult } from '@/shared/utils/result';

export function useBrief(workspaceId: string, projectId: string, profileId: string) {
  const queryClient = useQueryClient();

  const briefQuery = useQuery({
    queryKey: ['brief', workspaceId, projectId],
    queryFn: async () => {
      const res = await BriefService.getBrief(workspaceId, projectId);
      return unwrapResult(res);
    },
    enabled: !!workspaceId && !!projectId,
  });

  const saveBrief = useMutation({
    mutationFn: async (data: {
      description: string;
      goals: string;
      deadline?: string;
      budget?: number;
      references?: string;
    }) => {
      const res = await BriefService.saveBrief(workspaceId, profileId, projectId, data);
      return unwrapResult(res);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['brief', workspaceId, projectId] });
      // Project details embed the brief and pass it into ProposalTab. Refresh
      // that parent query too, otherwise the just-saved brief stays absent
      // from the proposal import action for the rest of the cache lifetime.
      void queryClient.invalidateQueries({ queryKey: ['project', workspaceId, projectId] });
    },
  });

  return {
    brief: briefQuery.data,
    isLoading: briefQuery.isLoading,
    saveBrief: saveBrief.mutateAsync,
    isSaving: saveBrief.isPending,
  };
}
