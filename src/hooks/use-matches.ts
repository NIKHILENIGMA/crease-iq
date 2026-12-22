'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createTeamMatch, fetchTeamMatches, updateMatchStatusRequest } from '@/lib/api-client';
import type { CreateMatchInput, UpdateMatchStatusInput } from '@/lib/validators/matches';

export const matchKeys = {
  byTeam: (teamId: string) => ['teams', teamId, 'matches'] as const,
};

export function useTeamMatches(teamId: string) {
  return useQuery({
    queryKey: matchKeys.byTeam(teamId),
    queryFn: () => fetchTeamMatches(teamId),
    enabled: Boolean(teamId),
  });
}

export function useCreateMatch(teamId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateMatchInput) => createTeamMatch(teamId, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: matchKeys.byTeam(teamId) });
    },
  });
}

export function useUpdateMatchStatus(teamId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ matchId, status }: { matchId: string } & UpdateMatchStatusInput) =>
      updateMatchStatusRequest(matchId, { status }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: matchKeys.byTeam(teamId) });
    },
  });
}
