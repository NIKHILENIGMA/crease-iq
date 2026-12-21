'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Suspense } from 'react';
import { RosterManager } from '@/components/teams/roster-manager';
import { TeamsQueryProvider } from '@/hooks/use-teams';

function TeamRosterInner() {
  const params = useParams<{ teamId: string }>();
  const teamId = params?.teamId ?? '';

  return <RosterManager teamId={teamId} />;
}

export default function TeamRosterPage() {
  return (
    <TeamsQueryProvider>
      <main className="mx-auto w-full max-w-4xl space-y-6 px-4 py-6">
        <div className="flex items-center justify-between border-b pb-4">
          <div>
            <Link href="/teams" className="text-xs font-medium text-primary hover:underline">
              ← Back to teams
            </Link>
            <h1 className="mt-1 text-2xl font-bold tracking-tight">Team Roster & Roles</h1>
          </div>
        </div>
        <Suspense fallback={<div className="h-32 animate-pulse rounded-xl bg-muted" />}>
          <TeamRosterInner />
        </Suspense>
      </main>
    </TeamsQueryProvider>
  );
}
