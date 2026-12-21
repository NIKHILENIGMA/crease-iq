'use client';

import {
  QueryClient,
  QueryClientProvider,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { createElement, type ReactNode, useState } from 'react';
import { apiFetch } from '@/lib/api-client';
import type {
  CloudinarySignatureDto,
  CreatedInviteDto,
  CreateInviteInput,
  CreatePlayerInput,
  CreateTeamInput,
  LogoSignatureInput,
  PlayerProfileDto,
  TeamMemberDto,
  TeamRole,
  TeamSummaryDto,
} from '@/lib/validators/teams';

export const teamKeys = {
  all: ['teams'] as const,
  roster: (teamId: string) => ['teams', teamId, 'roster'] as const,
};

export function TeamsQueryProvider({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            retry: 1,
          },
        },
      }),
  );

  return createElement(QueryClientProvider, { client: queryClient }, children);
}

export function useTeamsQuery() {
  return useQuery({
    queryKey: teamKeys.all,
    queryFn: () => apiFetch<TeamSummaryDto[]>('/api/v1/teams'),
  });
}

export function useCreateTeamMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateTeamInput) =>
      apiFetch<TeamSummaryDto>('/api/v1/teams', {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: teamKeys.all });
    },
  });
}

export interface TeamRosterResponse {
  role: TeamRole;
  players: PlayerProfileDto[];
  members: TeamMemberDto[];
}

export function useTeamRosterQuery(teamId: string) {
  return useQuery({
    queryKey: teamKeys.roster(teamId),
    queryFn: () => apiFetch<TeamRosterResponse>(`/api/v1/teams/${teamId}/players`),
    enabled: Boolean(teamId),
  });
}

export function useCreatePlayerMutation(teamId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreatePlayerInput) =>
      apiFetch<PlayerProfileDto>(`/api/v1/teams/${teamId}/players`, {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: teamKeys.roster(teamId) });
    },
  });
}

export function useCreateInviteMutation(teamId: string) {
  return useMutation({
    mutationFn: (input: CreateInviteInput) =>
      apiFetch<CreatedInviteDto>(`/api/v1/teams/${teamId}/invites`, {
        method: 'POST',
        body: JSON.stringify(input),
      }),
  });
}

export function useAcceptInviteMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (token: string) =>
      apiFetch<{ teamId: string; role: TeamRole; claimedProfileId?: string }>(
        '/api/v1/invites/accept',
        {
          method: 'POST',
          body: JSON.stringify({ token }),
        },
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: teamKeys.all });
    },
  });
}

export function useUpdateMemberRoleMutation(teamId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ memberId, role }: { memberId: string; role: TeamRole }) =>
      apiFetch<TeamMemberDto>(`/api/v1/teams/${teamId}/members/${memberId}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role }),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: teamKeys.roster(teamId) });
    },
  });
}

export function useLogoSignatureMutation() {
  return useMutation({
    mutationFn: (input: LogoSignatureInput) =>
      apiFetch<CloudinarySignatureDto>('/api/v1/uploads/logo-signature', {
        method: 'POST',
        body: JSON.stringify(input),
      }),
  });
}
