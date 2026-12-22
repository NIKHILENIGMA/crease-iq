'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Suspense } from 'react';
import { MatchSetupForm } from '@/components/matches/match-setup-form';
import { TeamsQueryProvider } from '@/hooks/use-teams';

function NewMatchInner() {
  const params = useParams<{ teamId: string }>();
  const teamId = params?.teamId ?? '';

  return (
    <>
      <div className="border-b pb-4">
        <Link
          href={`/teams/${teamId}/matches`}
          className="text-xs font-medium text-primary hover:underline"
        >
          ← Back to matches
        </Link>
        <h1 className="mt-1 text-2xl font-bold tracking-tight">New Match Setup</h1>
      </div>
      <MatchSetupForm teamId={teamId} />
    </>
  );
}

export default function NewMatchPage() {
  return (
    <TeamsQueryProvider>
      <main className="mx-auto w-full max-w-4xl space-y-6 px-4 py-6">
        <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted" />}>
          <NewMatchInner />
        </Suspense>
      </main>
    </TeamsQueryProvider>
  );
}
