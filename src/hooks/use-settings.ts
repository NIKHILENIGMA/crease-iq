'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchProfileSettings, updateProfileSettings } from '@/lib/api-client';
import type { ProfileSettingsDto, UpdateProfileSettingsInput } from '@/lib/validators/settings';

export const settingsKeys = {
  profile: ['settings', 'profile'] as const,
};

export function useProfileSettings() {
  return useQuery({
    queryKey: settingsKeys.profile,
    queryFn: fetchProfileSettings,
  });
}

export function useUpdateProfileSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateProfileSettingsInput) => updateProfileSettings(input),
    onSuccess: (updated: ProfileSettingsDto) => {
      queryClient.setQueryData(settingsKeys.profile, updated);
    },
  });
}
