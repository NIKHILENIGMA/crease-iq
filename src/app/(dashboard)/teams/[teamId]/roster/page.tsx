'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Suspense } from 'react';
import { RosterManager } from '@/components/teams/roster-manager';
import { buttonVariants } from '@/components/ui/button';
import { TeamsQueryProvider, useTeamRosterQuery } from '@/hooks/use-teams';

function TeamRosterInner() {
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
            <Link href={`/teams/${teamId}/matches`} className="hover:underline">
              Matches
            </Link>
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">Team Roster & Roles</h1>
        </div>
        {roster?.role === 'coach' ? (
          <Link href={`/teams/${teamId}/matches/new`} className={buttonVariants({ size: 'sm' })}>
            Create match
          </Link>
        ) : null}
      </div>
      <RosterManager teamId={teamId} />
    </>
  );
}

export default function TeamRosterPage() {
  return (
    <TeamsQueryProvider>
      <main className="mx-auto w-full max-w-4xl space-y-6 px-4 py-6">
        <Suspense fallback={<div className="h-32 animate-pulse rounded-xl bg-muted" />}>
          <TeamRosterInner />
        </Suspense>
      </main>
    </TeamsQueryProvider>
  );
}
