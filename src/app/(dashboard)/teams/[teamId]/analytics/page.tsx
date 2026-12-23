'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Suspense } from 'react';
import { AnalyticsDashboard } from '@/components/analytics/analytics-dashboard';
import { TeamsQueryProvider } from '@/hooks/use-teams';

function TeamAnalyticsInner() {
  const params = useParams<{ teamId: string }>();
  const teamId = params?.teamId ?? '';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Cricket Analytics</h1>
          <p className="text-xs text-muted-foreground">
            Batting, bowling, fielding, phase-wise splits, run-rate worm &amp; form trends
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs font-medium">
          <Link href="/teams" className="text-primary hover:underline">
            ← Teams
          </Link>
          <Link href={`/teams/${teamId}/matches`} className="text-primary hover:underline">
            Matches
          </Link>
        </div>
      </div>

      <AnalyticsDashboard teamId={teamId} />
    </div>
  );
}

export default function TeamAnalyticsPage() {
  return (
    <TeamsQueryProvider>
      <main className="mx-auto w-full max-w-5xl px-4 py-6">
        <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted" />}>
          <TeamAnalyticsInner />
        </Suspense>
      </main>
    </TeamsQueryProvider>
  );
}
