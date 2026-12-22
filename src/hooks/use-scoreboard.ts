'use client';

import { useQuery } from '@tanstack/react-query';
import { fetchLiveScoreboard, fetchMatchScorecard } from '@/lib/api-client';

const LIVE_POLL_INTERVAL_MS = 4000;

export const scoreboardKeys = {
  live: (matchId: string) => ['matches', matchId, 'live'] as const,
  scorecard: (matchId: string) => ['matches', matchId, 'scorecard'] as const,
};

export function useLiveScoreboard(matchId: string) {
  return useQuery({
    queryKey: scoreboardKeys.live(matchId),
    queryFn: () => fetchLiveScoreboard(matchId),
    enabled: Boolean(matchId),
    refetchInterval: (query) =>
      query.state.data?.match.status === 'live' ? LIVE_POLL_INTERVAL_MS : false,
    refetchIntervalInBackground: false,
  });
}

export function useMatchScorecard(matchId: string, enabled = true) {
  return useQuery({
    queryKey: scoreboardKeys.scorecard(matchId),
    queryFn: () => fetchMatchScorecard(matchId),
    enabled: Boolean(matchId) && enabled,
    refetchInterval: (query) =>
      query.state.data?.match.status === 'live' ? LIVE_POLL_INTERVAL_MS : false,
    refetchIntervalInBackground: false,
  });
}
