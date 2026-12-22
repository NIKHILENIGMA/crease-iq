'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Suspense } from 'react';
import { MatchList } from '@/components/matches/match-list';
import { buttonVariants } from '@/components/ui/button';
import { TeamsQueryProvider, useTeamRosterQuery } from '@/hooks/use-teams';

function TeamMatchesInner() {
  const params = useParams<{ teamId: string }>();
  const teamId = params?.teamId ?? '';
  const { data: roster } = useTeamRosterQuery(teamId);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4">
        <div>
          <div className="flex items-center gap-3 text-xs font-medium text-primary">
            <Link href="/teams" className="hover:underline">
              ← Back to teams
            </Link>
            <Link href={`/teams/${teamId}/roster`} className="hover:underline">
              Roster
            </Link>
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">Matches</h1>
        </div>
        {roster?.role === 'coach' ? (
          <Link href={`/teams/${teamId}/matches/new`} className={buttonVariants()}>
            New match
          </Link>
        ) : null}
      </div>
      <MatchList teamId={teamId} />
    </>
  );
}

export default function TeamMatchesPage() {
  return (
    <TeamsQueryProvider>
      <main className="mx-auto w-full max-w-4xl space-y-6 px-4 py-6">
        <Suspense fallback={<div className="h-32 animate-pulse rounded-xl bg-muted" />}>
          <TeamMatchesInner />
        </Suspense>
      </main>
    </TeamsQueryProvider>
  );
}
