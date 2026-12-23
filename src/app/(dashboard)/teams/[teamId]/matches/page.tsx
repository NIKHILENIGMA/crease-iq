'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Suspense } from 'react';
import { CreateMatchWizardDialog } from '@/components/matches/create-match-wizard-dialog';
import { MatchList } from '@/components/matches/match-list';
import { buttonVariants } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useTeamRosterQuery } from '@/hooks/use-teams';

function TeamMatchesInner() {
  const params = useParams<{ teamId: string }>();
  const teamId = params?.teamId ?? '';
  const { data: roster } = useTeamRosterQuery(teamId);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <Link href="/teams" className="hover:text-primary hover:underline">
              Teams
            </Link>
            <span>/</span>
            <span className="text-foreground">Matches</span>
          </div>
          <h1 className="mt-1 font-heading text-2xl font-bold tracking-tight md:text-3xl">
            Matches
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Schedule fixtures, launch live ball-by-ball scoring, and review scorecards.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href={`/teams/${teamId}/roster`}
            className={buttonVariants({ variant: 'outline', size: 'sm' })}
          >
            Roster
          </Link>
          {roster?.role === 'coach' ? <CreateMatchWizardDialog teamId={teamId} /> : null}
        </div>
      </div>

      <MatchList teamId={teamId} />
    </>
  );
}

export default function TeamMatchesPage() {
  return (
    <main className="mx-auto w-full max-w-7xl space-y-6 p-6 md:p-7">
      <Suspense fallback={<Skeleton className="h-64 rounded-xl" />}>
        <TeamMatchesInner />
      </Suspense>
    </main>
  );
}
