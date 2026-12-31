'use client';

import { useParams } from 'next/navigation';
import { Suspense } from 'react';
import { TeamSettingsShell } from '@/components/teams/team-settings-shell';
import { Skeleton } from '@/components/ui/skeleton';

function TeamSettingsInner() {
  const params = useParams<{ teamId: string }>();
  const teamId = params?.teamId ?? '';
  return <TeamSettingsShell teamId={teamId} />;
}

export default function TeamSettingsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
          <Skeleton className="h-9 w-56" />
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
      }
    >
      <TeamSettingsInner />
    </Suspense>
  );
}
