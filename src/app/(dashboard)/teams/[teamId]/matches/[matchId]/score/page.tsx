'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Suspense } from 'react';
import { LiveScorer } from '@/components/scorer/live-scorer';
import { TeamsQueryProvider } from '@/hooks/use-teams';

function ScoreMatchInner() {
  const params = useParams<{ teamId: string; matchId: string }>();
  const teamId = params?.teamId ?? '';
  const matchId = params?.matchId ?? '';

  return (
    <>
      <div className="flex items-center justify-between border-b pb-3">
        <Link
          href={`/teams/${teamId}/matches`}
          className="text-xs font-medium text-primary hover:underline"
        >
          ← Back to matches
        </Link>
      </div>
      <LiveScorer teamId={teamId} matchId={matchId} />
    </>
  );
}

export default function ScoreMatchPage() {
  return (
    <TeamsQueryProvider>
      <main className="mx-auto w-full max-w-2xl space-y-4 px-4 py-4">
        <Suspense fallback={<div className="h-48 animate-pulse rounded-xl bg-muted" />}>
          <ScoreMatchInner />
        </Suspense>
      </main>
    </TeamsQueryProvider>
  );
}
