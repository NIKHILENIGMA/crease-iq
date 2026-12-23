'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Suspense } from 'react';
import { AnalyticsDashboard } from '@/components/analytics/analytics-dashboard';
import { buttonVariants } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

function TeamAnalyticsInner() {
  const params = useParams<{ teamId: string }>();
  const teamId = params?.teamId ?? '';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <Link href="/teams" className="hover:text-primary hover:underline">
              Teams
            </Link>
            <span>/</span>
            <span className="text-foreground">Analytics</span>
          </div>
          <h1 className="mt-1 font-heading text-2xl font-bold tracking-tight md:text-3xl">
            Cricket Analytics
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Batting, bowling, fielding, phase-wise splits, run-rate worm &amp; form trends.
          </p>
        </div>

        <Link
          href={`/teams/${teamId}/matches`}
          className={buttonVariants({ variant: 'outline', size: 'sm' })}
        >
          View Matches
        </Link>
      </div>

      <AnalyticsDashboard teamId={teamId} />
    </div>
  );
}

export default function TeamAnalyticsPage() {
  return (
    <main className="mx-auto w-full max-w-7xl p-6 md:p-7">
      <Suspense fallback={<Skeleton className="h-64 rounded-xl" />}>
        <TeamAnalyticsInner />
      </Suspense>
    </main>
  );
}
