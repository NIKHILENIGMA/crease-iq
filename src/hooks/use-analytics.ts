'use client';

import { useQuery } from '@tanstack/react-query';
import { fetchAnalyticsOverview, fetchAnalyticsTrends } from '@/lib/api-client';
import type { AnalyticsOverviewQuery, AnalyticsTrendsQuery } from '@/lib/validators/analytics';

export const analyticsKeys = {
  overview: (teamId: string, query: AnalyticsOverviewQuery) =>
    ['teams', teamId, 'analytics', 'overview', query] as const,
  trends: (teamId: string, query: Partial<AnalyticsTrendsQuery>) =>
    ['teams', teamId, 'analytics', 'trends', query] as const,
};

export function useAnalyticsOverview(teamId: string, query: AnalyticsOverviewQuery = {}) {
  return useQuery({
    queryKey: analyticsKeys.overview(teamId, query),
    queryFn: () => fetchAnalyticsOverview(teamId, query),
    enabled: Boolean(teamId),
  });
}

export function useAnalyticsTrends(teamId: string, query: Partial<AnalyticsTrendsQuery> = {}) {
  return useQuery({
    queryKey: analyticsKeys.trends(teamId, query),
    queryFn: () => fetchAnalyticsTrends(teamId, query),
    enabled: Boolean(teamId),
  });
}
