'use client';

import Link from 'next/link';
import { Button, buttonVariants } from '@/components/ui/button';
import { useLiveScoreboard } from '@/hooks/use-scoreboard';
import type { InningsSide, MatchStatus, MatchType } from '@/lib/validators/matches';
import type { RecentBallOutcomeDto } from '@/lib/validators/scoreboard';

const STATUS_STYLES: Record<MatchStatus, string> = {
  scheduled: 'bg-muted text-muted-foreground',
  live: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  completed: 'bg-primary/15 text-primary',
  abandoned: 'bg-destructive/15 text-destructive',
};

function getSideLabel(
  side: InningsSide,
  matchType: MatchType,
  opponentName: string | null,
): string {
  if (matchType === 'external') {
    return side === 'home' ? 'Home' : (opponentName ?? 'Opponent');
  }
  return side === 'squad_a' ? 'Squad A' : 'Squad B';
}

function getBallBadgeClass(ball: RecentBallOutcomeDto): string {
  if (ball.isWicket) {
    return 'bg-destructive text-destructive-foreground';
  }
  if (ball.label === '4' || ball.label === '6') {
    return 'bg-emerald-600 text-white';
  }
  if (ball.extraType !== 'none') {
    return 'bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-500/40';
  }
  return 'bg-muted text-foreground';
}

export function LiveScoreboard({ teamId, matchId }: { teamId: string; matchId: string }) {
  const { data, isLoading, isError, error, refetch } = useLiveScoreboard(matchId);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-32 animate-pulse rounded-xl bg-muted" />
        <div className="h-24 animate-pulse rounded-xl bg-muted" />
        <div className="h-28 animate-pulse rounded-xl bg-muted" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div
        role="alert"
        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive"
      >
        <span>{error instanceof Error ? error.message : 'Unable to load live scoreboard.'}</span>
        <Button size="sm" variant="outline" onClick={() => void refetch()}>
          Retry
        </Button>
      </div>
    );
  }

  const { match, role, innings, resultSummary, recentBalls, striker, nonStriker, bowler } = data;

  if (match.status === 'scheduled') {
    return (
      <div className="rounded-xl border border-dashed p-8 text-center">
        <p className="text-base font-semibold">{match.title}</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {match.matchDate} · {match.oversLimit} overs ·{' '}
          {match.matchType === 'external'
            ? `vs ${match.opponentName ?? 'Opponent'}`
            : 'Intra-Squad Practice'}
        </p>
        <p className="mt-4 font-medium">Match hasn&apos;t started yet</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Live scores and overs will appear here automatically once play begins.
        </p>
        {role === 'coach' ? (
          <Link
            href={`/teams/${teamId}/matches`}
            className={buttonVariants({ size: 'sm', className: 'mt-4' })}
          >
            Go to Matches to Start
          </Link>
        ) : null}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <section className="rounded-xl border bg-card p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-bold">{match.title}</h1>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${STATUS_STYLES[match.status]}`}
              >
                {match.status === 'live' ? (
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                ) : null}
                {match.status}
              </span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {match.matchDate} · {match.oversLimit} overs ·{' '}
              {match.matchType === 'external'
                ? `vs ${match.opponentName ?? 'Opponent'}`
                : 'Intra-Squad Practice'}
            </p>
          </div>
          {match.status === 'live' ? (
            <span className="text-xs text-muted-foreground">Auto-updating every 4s</span>
          ) : null}
        </div>

        {resultSummary ? (
          <div className="mt-3 rounded-lg bg-primary/10 px-3 py-2 text-sm font-semibold text-primary">
            {resultSummary}
          </div>
        ) : null}

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {innings.map((inn) => {
            const isActive = data.activeInningsNumber === inn.inningsNumber && !inn.isCompleted;
            return (
              <div
                key={inn.id}
                className={`rounded-lg border p-3 ${
                  isActive ? 'border-primary/50 bg-primary/5' : 'bg-muted/30'
                }`}
              >
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>
                    Innings {inn.inningsNumber} ·{' '}
                    {getSideLabel(inn.battingSide, match.matchType, match.opponentName)}
                  </span>
                  <span>{inn.isCompleted ? 'Completed' : 'In Progress'}</span>
                </div>
                <div className="mt-1 flex items-baseline justify-between">
                  <span className="text-2xl font-bold tabular-nums">
                    {inn.totalRuns}/{inn.totalWickets}
                  </span>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    ({inn.overs} / {match.oversLimit} ov · RR {inn.runRate})
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {data.targetRuns !== null && match.status === 'live' ? (
          <div className="mt-3 rounded-lg bg-muted/50 px-3 py-2 text-xs font-medium">
            Target: <span className="font-bold">{data.targetRuns}</span>
            {data.requiredRuns !== null && data.ballsRemaining !== null ? (
              <>
                {' '}
                · Need <span className="font-bold">{data.requiredRuns}</span> runs from{' '}
                <span className="font-bold">{data.ballsRemaining}</span> balls
                {data.requiredRunRate ? ` (RRR ${data.requiredRunRate})` : ''}
              </>
            ) : null}
          </div>
        ) : null}
      </section>

      {recentBalls.length > 0 ? (
        <section className="rounded-xl border bg-card p-4 shadow-sm">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Recent Deliveries
          </h2>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {recentBalls.map((ball) => (
              <span
                key={ball.sequenceNumber}
                title={`Over ${ball.overNumber}.${ball.ballInOver}`}
                className={`inline-flex h-8 min-w-8 items-center justify-center rounded-full px-2 text-xs font-semibold tabular-nums ${getBallBadgeClass(ball)}`}
              >
                {ball.label}
              </span>
            ))}
          </div>
        </section>
      ) : null}

      {role !== 'player' && (striker || nonStriker || bowler) ? (
        <section className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border bg-card p-4 shadow-sm">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              At the Crease
            </h2>
            <div className="mt-2 space-y-2 text-sm">
              {[striker, nonStriker].map((batter) =>
                batter ? (
                  <div key={batter.squadId} className="flex items-center justify-between">
                    <span className="font-medium">
                      {batter.displayName}
                      {batter.isStriker ? ' *' : ''}
                    </span>
                    <span className="tabular-nums text-muted-foreground">
                      <span className="font-semibold text-foreground">{batter.runs}</span> (
                      {batter.ballsFaced}) · {batter.fours}×4 · {batter.sixes}×6
                    </span>
                  </div>
                ) : null,
              )}
            </div>
          </div>

          {bowler ? (
            <div className="rounded-xl border bg-card p-4 shadow-sm">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Current Bowler
              </h2>
              <div className="mt-2 flex items-center justify-between text-sm">
                <span className="font-medium">{bowler.displayName}</span>
                <span className="tabular-nums text-muted-foreground">
                  {bowler.overs}-{bowler.maidens}-{bowler.runsConceded}-{bowler.wickets}
                </span>
              </div>
            </div>
          ) : null}
        </section>
      ) : null}

      {role === 'player' ? (
        <p className="rounded-lg border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
          Live team scoreboard — individual teammate stats are kept private. Open the Scorecard tab
          to view your personal performance lines.
        </p>
      ) : null}
    </div>
  );
}
