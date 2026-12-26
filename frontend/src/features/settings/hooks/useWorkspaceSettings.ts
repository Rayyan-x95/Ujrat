import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { WorkspaceService } from '@/features/workspace';
import { AuthService } from '@/features/auth';
import type { WorkspaceSettings, Profile } from '@/shared/types';
import { WorkspaceSettingsSchema, ProfileSchema } from '@/shared/validation/schemas';
import { unwrapResult } from '@/shared/utils/result';

export function useWorkspaceSettings(workspaceId: string, profileId: string) {
  const queryClient = useQueryClient();

  const settingsQuery = useQuery({
    queryKey: ['workspaceSettings', workspaceId],
    queryFn: async () => {
      const res = await WorkspaceService.getSettings(workspaceId);
      return unwrapResult(res);
    },
    enabled: !!workspaceId,
    staleTime: 5 * 60_000,
    gcTime: 10 * 60_000,
  });

  const profileQuery = useQuery({
    queryKey: ['profile', profileId],
    queryFn: async () => {
      const res = await AuthService.getProfile(profileId);
      return unwrapResult(res);
    },
    enabled: !!profileId,
  });

  const updateSettingsMutation = useMutation({
    mutationFn: async (settingsData: Partial<WorkspaceSettings>) => {
      // Validate partial update with Zod without forcing defaults for omitted tabs
      WorkspaceSettingsSchema.partial().parse(settingsData);
      
      const res = await WorkspaceService.updateSettings(workspaceId, settingsData, profileId);
      return unwrapResult(res);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['workspaceSettings', workspaceId] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard', workspaceId, profileId] });
    },
  });

  const updateProfileMutation = useMutation({
    mutationFn: async (profileData: Partial<Profile>) => {
      // Validate with Zod as a partial update
      ProfileSchema.partial().parse(profileData);

      const res = await AuthService.updateProfile(profileId, profileData);
      return unwrapResult(res);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['profile', profileId] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard', workspaceId, profileId] });
    },
  });

  return {
    settings: settingsQuery.data || null,
    profile: profileQuery.data || null,
    isLoading: settingsQuery.isLoading || profileQuery.isLoading,
    updateSettings: updateSettingsMutation.mutateAsync,
    updateProfile: updateProfileMutation.mutateAsync,
  };
}
