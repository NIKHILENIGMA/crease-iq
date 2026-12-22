'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { LiveScoreboard } from '@/components/matches/live-scoreboard';
import { MatchScorecard } from '@/components/matches/match-scorecard';
import { buttonVariants } from '@/components/ui/button';
import { useLiveScoreboard } from '@/hooks/use-scoreboard';
import { TeamsQueryProvider } from '@/hooks/use-teams';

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
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
        <Link
          href={`/teams/${teamId}/matches`}
          className="text-xs font-medium text-primary hover:underline"
        >
          ← Back to matches
        </Link>
        {canScore ? (
          <Link
            href={`/teams/${teamId}/matches/${matchId}/score`}
            className={buttonVariants({ size: 'sm' })}
          >
            Score match
          </Link>
        ) : null}
      </div>

      <div role="tablist" aria-label="Match views" className="inline-flex rounded-lg bg-muted p-1">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'live'}
          onClick={() => setActiveTab('live')}
          className={`rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors ${
            activeTab === 'live'
              ? 'bg-background text-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          Live Scoreboard
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'scorecard'}
          onClick={() => setActiveTab('scorecard')}
          className={`rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors ${
            activeTab === 'scorecard'
              ? 'bg-background text-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          Scorecard
        </button>
      </div>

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
    <TeamsQueryProvider>
      <main className="mx-auto w-full max-w-3xl space-y-4 px-4 py-6">
        <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted" />}>
          <MatchDetailInner />
        </Suspense>
      </main>
    </TeamsQueryProvider>
  );
}
