'use client';

import Link from 'next/link';
import { useState } from 'react';
import { PlayerFormChart } from '@/components/analytics/player-form-chart';
import { RunRateWormChart } from '@/components/analytics/run-rate-worm-chart';
import { Button, buttonVariants } from '@/components/ui/button';
import { useAnalyticsOverview, useAnalyticsTrends } from '@/hooks/use-analytics';

export function AnalyticsDashboard({ teamId }: { teamId: string }) {
  const [playerId, setPlayerId] = useState<string>('');
  const [matchId, setMatchId] = useState<string>('');
  const [from, setFrom] = useState<string>('');
  const [to, setTo] = useState<string>('');
  const [lastN, setLastN] = useState<number>(5);

  const overviewQuery = {
    ...(playerId ? { playerId } : {}),
    ...(matchId ? { matchId } : {}),
    ...(from ? { from } : {}),
    ...(to ? { to } : {}),
  };

  const trendsQuery = {
    ...(playerId ? { playerId } : {}),
    ...(matchId ? { matchId } : {}),
    lastN,
  };

  const overview = useAnalyticsOverview(teamId, overviewQuery);
  const trends = useAnalyticsTrends(teamId, trendsQuery);

  if (overview.isLoading || trends.isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-20 animate-pulse rounded-xl bg-muted" />
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="h-32 animate-pulse rounded-xl bg-muted" />
          <div className="h-32 animate-pulse rounded-xl bg-muted" />
          <div className="h-32 animate-pulse rounded-xl bg-muted" />
        </div>
        <div className="h-72 animate-pulse rounded-xl bg-muted" />
      </div>
    );
  }

  if (overview.isError || !overview.data) {
    return (
      <div
        role="alert"
        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive"
      >
        <span>
          {overview.error instanceof Error
            ? overview.error.message
            : 'Unable to load analytics overview.'}
        </span>
        <Button size="sm" variant="outline" onClick={() => void overview.refetch()}>
          Retry
        </Button>
      </div>
    );
  }

  const data = overview.data;

  if (data.availableMatches.length === 0) {
    return (
      <div className="rounded-xl border border-dashed p-8 text-center">
        <p className="font-medium">No match data yet</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Start and score a match to unlock batting, bowling, fielding, phase, and trend analytics.
        </p>
        <Link
          href={`/teams/${teamId}/matches`}
          className={buttonVariants({ size: 'sm', className: 'mt-4' })}
        >
          Go to Matches
        </Link>
      </div>
    );
  }

  const hasFilters = Boolean(playerId || matchId || from || to || lastN !== 5);

  return (
    <div className="space-y-5">
      {data.isFilteredForPlayer ? (
        <div className="rounded-lg border border-primary/30 bg-primary/5 px-3.5 py-2.5 text-xs text-foreground">
          <span className="font-semibold">Personal Analytics Mode:</span> Showing your individual
          batting, bowling, fielding, and form trends plus the team-level run-rate worm.
        </div>
      ) : null}

      <section className="rounded-xl border bg-card p-4 shadow-sm">
        <div className="flex flex-wrap items-end gap-3">
          {data.role === 'coach' ? (
            <label className="flex min-w-[180px] flex-1 flex-col gap-1 text-xs font-medium">
              Player
              <select
                value={playerId}
                onChange={(e) => setPlayerId(e.target.value)}
                className="h-9 rounded-md border bg-background px-2.5 text-sm"
              >
                <option value="">All Team Players</option>
                {data.availablePlayers.map((p) => (
                  <option key={p.playerProfileId} value={p.playerProfileId}>
                    {p.displayName}
                  </option>
                ))}
              </select>
            </label>
          ) : null}

          <label className="flex min-w-[180px] flex-1 flex-col gap-1 text-xs font-medium">
            Match
            <select
              value={matchId}
              onChange={(e) => setMatchId(e.target.value)}
              className="h-9 rounded-md border bg-background px-2.5 text-sm"
            >
              <option value="">All Matches ({data.availableMatches.length})</option>
              {data.availableMatches.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.matchDate} · {m.title}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-xs font-medium">
            From
            <input
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="h-9 rounded-md border bg-background px-2.5 text-sm"
            />
          </label>

          <label className="flex flex-col gap-1 text-xs font-medium">
            To
            <input
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="h-9 rounded-md border bg-background px-2.5 text-sm"
            />
          </label>

          <label className="flex flex-col gap-1 text-xs font-medium">
            Form Window
            <select
              value={lastN}
              onChange={(e) => setLastN(Number(e.target.value))}
              className="h-9 rounded-md border bg-background px-2.5 text-sm"
            >
              <option value={3}>Last 3</option>
              <option value={5}>Last 5</option>
              <option value={10}>Last 10</option>
            </select>
          </label>

          {hasFilters ? (
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setPlayerId('');
                setMatchId('');
                setFrom('');
                setTo('');
                setLastN(5);
              }}
            >
              Reset
            </Button>
          ) : null}
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <div className="rounded-xl border bg-card p-4 shadow-sm">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Batting ({data.matchCount} {data.matchCount === 1 ? 'match' : 'matches'})
          </h2>
          <p className="mt-2 text-2xl font-bold tabular-nums">
            {data.batting.runs}{' '}
            <span className="text-sm font-normal text-muted-foreground">runs</span>
          </p>
          <dl className="mt-3 grid grid-cols-2 gap-y-1.5 text-xs">
            <dt className="text-muted-foreground">Innings (NO)</dt>
            <dd className="text-right font-medium tabular-nums">
              {data.batting.innings} ({data.batting.notOuts})
            </dd>
            <dt className="text-muted-foreground">Average / SR</dt>
            <dd className="text-right font-medium tabular-nums">
              {data.batting.average} / {data.batting.strikeRate}
            </dd>
            <dt className="text-muted-foreground">4s / 6s</dt>
            <dd className="text-right font-medium tabular-nums">
              {data.batting.fours} / {data.batting.sixes}
            </dd>
            <dt className="text-muted-foreground">Boundary % / Dot %</dt>
            <dd className="text-right font-medium tabular-nums">
              {data.batting.boundaryPct}% / {data.batting.dotBallPct}%
            </dd>
          </dl>
        </div>

        <div className="rounded-xl border bg-card p-4 shadow-sm">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Bowling
          </h2>
          <p className="mt-2 text-2xl font-bold tabular-nums">
            {data.bowling.wickets}{' '}
            <span className="text-sm font-normal text-muted-foreground">wickets</span>
          </p>
          <dl className="mt-3 grid grid-cols-2 gap-y-1.5 text-xs">
            <dt className="text-muted-foreground">Overs</dt>
            <dd className="text-right font-medium tabular-nums">{data.bowling.overs}</dd>
            <dt className="text-muted-foreground">Runs Conceded</dt>
            <dd className="text-right font-medium tabular-nums">{data.bowling.runsConceded}</dd>
            <dt className="text-muted-foreground">Economy / Dot %</dt>
            <dd className="text-right font-medium tabular-nums">
              {data.bowling.economy} / {data.bowling.dotBallPct}%
            </dd>
            <dt className="text-muted-foreground">Extras (Wd / NB)</dt>
            <dd className="text-right font-medium tabular-nums">
              {data.bowling.extras.wides} / {data.bowling.extras.noBalls}
            </dd>
          </dl>
        </div>

        <div className="rounded-xl border bg-card p-4 shadow-sm">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Fielding & Dismissals
          </h2>
          <dl className="mt-3 grid grid-cols-2 gap-y-1.5 text-xs">
            <dt className="text-muted-foreground">Catches</dt>
            <dd className="text-right font-semibold tabular-nums">{data.fielding.catches}</dd>
            <dt className="text-muted-foreground">Run Outs</dt>
            <dd className="text-right font-semibold tabular-nums">{data.fielding.runOuts}</dd>
            <dt className="text-muted-foreground">Stumpings</dt>
            <dd className="text-right font-semibold tabular-nums">{data.fielding.stumpings}</dd>
          </dl>
          <p className="mt-3 border-t pt-2 text-[11px] text-muted-foreground">
            Dismissals: C {data.batting.dismissals.caught} · B {data.batting.dismissals.bowled} ·
            LBW {data.batting.dismissals.lbw} · RO {data.batting.dismissals.runOut} · St{' '}
            {data.batting.dismissals.stumped} · HW {data.batting.dismissals.hitWicket}
          </p>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border bg-card p-4 shadow-sm">
          <h2 className="mb-3 text-sm font-semibold">Batting by Phase</h2>
          {data.batting.byPhase.length === 0 ? (
            <p className="text-xs text-muted-foreground">No batting phase data yet.</p>
          ) : (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b text-muted-foreground">
                  <th className="py-1.5 font-medium">Phase</th>
                  <th className="py-1.5 text-right font-medium">Runs</th>
                  <th className="py-1.5 text-right font-medium">Balls</th>
                  <th className="py-1.5 text-right font-medium">SR</th>
                </tr>
              </thead>
              <tbody>
                {data.batting.byPhase.map((phase) => (
                  <tr key={phase.phaseName} className="border-b last:border-b-0">
                    <td className="py-1.5 font-medium">{phase.phaseName}</td>
                    <td className="py-1.5 text-right tabular-nums">{phase.runs}</td>
                    <td className="py-1.5 text-right tabular-nums">{phase.balls}</td>
                    <td className="py-1.5 text-right font-semibold tabular-nums">
                      {phase.strikeRate}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="rounded-xl border bg-card p-4 shadow-sm">
          <h2 className="mb-3 text-sm font-semibold">Bowling by Phase</h2>
          {data.bowling.byPhase.length === 0 ? (
            <p className="text-xs text-muted-foreground">No bowling phase data yet.</p>
          ) : (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b text-muted-foreground">
                  <th className="py-1.5 font-medium">Phase</th>
                  <th className="py-1.5 text-right font-medium">Overs</th>
                  <th className="py-1.5 text-right font-medium">Runs</th>
                  <th className="py-1.5 text-right font-medium">Wkts</th>
                  <th className="py-1.5 text-right font-medium">Econ</th>
                </tr>
              </thead>
              <tbody>
                {data.bowling.byPhase.map((phase) => (
                  <tr key={phase.phaseName} className="border-b last:border-b-0">
                    <td className="py-1.5 font-medium">{phase.phaseName}</td>
                    <td className="py-1.5 text-right tabular-nums">{phase.overs}</td>
                    <td className="py-1.5 text-right tabular-nums">{phase.runs}</td>
                    <td className="py-1.5 text-right tabular-nums">{phase.wickets}</td>
                    <td className="py-1.5 text-right font-semibold tabular-nums">
                      {phase.economy}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border bg-card p-4 shadow-sm">
          <h2 className="mb-3 text-sm font-semibold">Over-by-Over Run-Rate Worm</h2>
          <RunRateWormChart data={trends.data?.runRateWorm ?? []} />
        </div>

        <div className="rounded-xl border bg-card p-4 shadow-sm">
          <h2 className="mb-3 text-sm font-semibold">Last {lastN} Matches Form</h2>
          <PlayerFormChart data={trends.data?.playerForm ?? []} />
        </div>
      </section>
    </div>
  );
}
