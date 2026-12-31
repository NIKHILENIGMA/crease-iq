'use client';

import { Megaphone } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { RosterManager } from '@/components/teams/roster-manager';
import { Button, buttonVariants } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useTeamRosterQuery } from '@/hooks/use-teams';

function TeamRosterInner() {
  const params = useParams<{ teamId: string }>();
  const teamId = params?.teamId ?? '';
  const { data: roster } = useTeamRosterQuery(teamId);
  const [announcementOpen, setAnnouncementOpen] = useState(false);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <Link href="/teams" className="hover:text-primary hover:underline">
              Teams
            </Link>
            <span>/</span>
            <span className="text-foreground">Squad Roster</span>
          </div>
          <h1 className="mt-1 font-heading text-2xl font-bold tracking-tight md:text-3xl">
            Squad Roster &amp; Roles
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Manage active players, specialties, and scorer permissions.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {roster?.role === 'coach' ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setAnnouncementOpen(true)}
            >
              <Megaphone className="mr-1.5 h-3.5 w-3.5" />
              Announcement
            </Button>
          ) : null}
          {roster?.role === 'coach' ? (
            <Link href={`/teams/${teamId}/matches/new`} className={buttonVariants({ size: 'sm' })}>
              Create Match
            </Link>
          ) : null}
        </div>
      </div>

      <RosterManager
        teamId={teamId}
        messagingOpen={announcementOpen}
        onMessagingOpenChange={setAnnouncementOpen}
      />
    </>
  );
}

export default function TeamRosterPage() {
  return (
    <main className="mx-auto w-full max-w-7xl space-y-6 p-6 md:p-7">
      <Suspense fallback={<Skeleton className="h-64 rounded-xl" />}>
        <TeamRosterInner />
      </Suspense>
    </main>
  );
}
