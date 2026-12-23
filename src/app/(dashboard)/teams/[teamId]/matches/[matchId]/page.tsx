'use client';

import { Activity } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { LiveScoreboard } from '@/components/matches/live-scoreboard';
import { MatchScorecard } from '@/components/matches/match-scorecard';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useLiveScoreboard } from '@/hooks/use-scoreboard';

type ActiveTab = 'live' | 'scorecard';

function MatchDetailInner() {
  const params = useParams<{ teamId: string; matchId: string }>();
  const teamId = params?.teamId ?? '';
  const matchId = params?.matchId ?? '';
  const [activeTab, setActiveTab] = useState<ActiveTab>('live');
  const { data: liveData } = useLiveScoreboard(matchId);

  const canScore =
    liveData?.match.status === 'live' && (liveData.role === 'coach' || liveData.role === 'scorer');

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <Link href="/teams" className="hover:text-primary hover:underline">
              Teams
            </Link>
            <span>/</span>
            <Link href={`/teams/${teamId}/matches`} className="hover:text-primary hover:underline">
              Matches
            </Link>
            <span>/</span>
            <span className="text-foreground">{liveData?.match.title ?? 'Match'}</span>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2.5">
            <h1 className="font-heading text-2xl font-bold tracking-tight md:text-3xl">
              {liveData?.match.title ?? 'Match Center'}
            </h1>
            {liveData?.match.status === 'live' ? (
              <Badge className="bg-primary/10 font-mono text-[10px] uppercase text-primary">
                ● LIVE · 4s Auto-Sync
              </Badge>
            ) : null}
          </div>
        </div>

        {canScore ? (
          <Link
            href={`/teams/${teamId}/matches/${matchId}/score`}
            className={buttonVariants({ size: 'sm', className: 'gap-1.5' })}
          >
            <Activity className="h-3.5 w-3.5" />
            <span>Score Live</span>
          </Link>
        ) : null}
      </div>

      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as ActiveTab)}>
        <TabsList>
          <TabsTrigger value="live">Live Scoreboard</TabsTrigger>
          <TabsTrigger value="scorecard">Full Scorecard</TabsTrigger>
        </TabsList>
      </Tabs>

      {activeTab === 'live' ? (
        <LiveScoreboard teamId={teamId} matchId={matchId} />
      ) : (
        <MatchScorecard matchId={matchId} enabled={activeTab === 'scorecard'} />
      )}
    </div>
  );
}

export default function MatchDetailPage() {
  return (
    <main className="mx-auto w-full max-w-7xl space-y-5 p-6 md:p-7">
      <Suspense fallback={<Skeleton className="h-64 rounded-xl" />}>
        <MatchDetailInner />
      </Suspense>
    </main>
  );
}
