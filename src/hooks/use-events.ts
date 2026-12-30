'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createTeamEventRequest,
  deleteTeamEventRequest,
  fetchTeamEvents,
  updateTeamEventRequest,
} from '@/lib/api-client';
import type { CreateEventInput, UpdateEventInput } from '@/lib/validators/events';

export const eventKeys = {
  list: (teamId: string) => ['teams', teamId, 'events'] as const,
};

export function useTeamEvents(teamId: string) {
  return useQuery({
    queryKey: eventKeys.list(teamId),
    queryFn: () => fetchTeamEvents(teamId),
    enabled: Boolean(teamId),
  });
}

export function useCreateTeamEvent(teamId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateEventInput) => createTeamEventRequest(teamId, input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: eventKeys.list(teamId) });
    },
  });
}

export function useUpdateTeamEvent(teamId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ eventId, input }: { eventId: string; input: UpdateEventInput }) =>
      updateTeamEventRequest(teamId, eventId, input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: eventKeys.list(teamId) });
    },
  });
}

export function useDeleteTeamEvent(teamId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (eventId: string) => deleteTeamEventRequest(teamId, eventId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: eventKeys.list(teamId) });
    },
  });
}
