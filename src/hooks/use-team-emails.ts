'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchTeamEmailLogs, sendTeamEmail } from '@/lib/api-client';
import type { SendTeamEmailInput } from '@/lib/validators/emails';

export const teamEmailKeys = {
  logs: (teamId: string) => ['teams', teamId, 'emails'] as const,
};

export function useTeamEmailLogs(teamId: string, enabled = true) {
  return useQuery({
    queryKey: teamEmailKeys.logs(teamId),
    queryFn: () => fetchTeamEmailLogs(teamId),
    enabled: Boolean(teamId) && enabled,
  });
}

export function useSendTeamEmail(teamId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: SendTeamEmailInput) => sendTeamEmail(teamId, input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: teamEmailKeys.logs(teamId) });
    },
  });
}
