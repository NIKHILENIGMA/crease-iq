'use client';

import { useParams } from 'next/navigation';
import { Suspense } from 'react';
import { EventsBoard } from '@/components/events/events-board';
import { Skeleton } from '@/components/ui/skeleton';

function TeamEventsInner() {
  const params = useParams<{ teamId: string }>();
  const teamId = params?.teamId ?? '';
  return <EventsBoard teamId={teamId} />;
}

export default function TeamEventsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
          <Skeleton className="h-9 w-48" />
          <Skeleton className="h-32 w-full rounded-xl" />
        </div>
      }
    >
      <TeamEventsInner />
    </Suspense>
  );
}
