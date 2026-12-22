'use client';

import { Button } from '@/components/ui/button';
import { useMatchScorecard } from '@/hooks/use-scoreboard';
import type { InningsSide, MatchType } from '@/lib/validators/matches';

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

export function MatchScorecard({ matchId, enabled }: { matchId: string; enabled: boolean }) {
  const { data, isLoading, isError, error, refetch } = useMatchScorecard(matchId, enabled);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-44 animate-pulse rounded-xl bg-muted" />
        <div className="h-44 animate-pulse rounded-xl bg-muted" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div
        role="alert"
        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive"
      >
        <span>{error instanceof Error ? error.message : 'Unable to load scorecard.'}</span>
        <Button size="sm" variant="outline" onClick={() => void refetch()}>
          Retry
        </Button>
      </div>
    );
  }

  if (data.match.status === 'scheduled' || data.innings.length === 0) {
    return (
      <div className="rounded-xl border border-dashed p-8 text-center">
        <p className="font-medium">Scorecard not available yet</p>
        <p className="mt-1 text-sm text-muted-foreground">
          The innings scorecard will populate once the match starts and deliveries are recorded.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {data.isFilteredForPlayer ? (
        <div className="rounded-lg border border-primary/30 bg-primary/5 px-3.5 py-2.5 text-xs text-foreground">
          <span className="font-semibold">Privacy Mode:</span> Showing team totals and your own
          personal batting, bowling, and fielding lines only.
        </div>
      ) : null}

      {data.resultSummary ? (
        <div className="rounded-lg bg-primary/10 px-3.5 py-2 text-sm font-semibold text-primary">
          {data.resultSummary}
        </div>
      ) : null}

      {data.innings.map((inn) => (
        <section key={inn.id} className="space-y-4 rounded-xl border bg-card p-4 shadow-sm sm:p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b pb-3">
            <div>
              <h2 className="text-base font-bold">
                Innings {inn.inningsNumber} ·{' '}
                {getSideLabel(inn.battingSide, data.match.matchType, data.match.opponentName)}
              </h2>
              <p className="text-xs text-muted-foreground">
                Extras: {inn.extras.total} (wd {inn.extras.wides}, nb {inn.extras.noBalls}, b{' '}
                {inn.extras.byes}, lb {inn.extras.legByes})
              </p>
            </div>
            <div className="text-right tabular-nums">
              <span className="text-xl font-bold">
                {inn.totalRuns}/{inn.totalWickets}
              </span>
              <span className="ml-2 text-xs text-muted-foreground">
                ({inn.overs} ov · RR {inn.runRate})
              </span>
            </div>
          </div>

          <div>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Batting
            </h3>
            {inn.battingLines.length === 0 ? (
              <p className="rounded-md bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
                {data.isFilteredForPlayer
                  ? 'No batting stats recorded for you in this innings.'
                  : 'No batting deliveries recorded yet.'}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b text-muted-foreground">
                      <th className="py-2 pr-3 font-medium">Batter</th>
                      <th className="py-2 pr-3 font-medium">Dismissal</th>
                      <th className="py-2 px-2 text-right font-medium">R</th>
                      <th className="py-2 px-2 text-right font-medium">B</th>
                      <th className="py-2 px-2 text-right font-medium">4s</th>
                      <th className="py-2 px-2 text-right font-medium">6s</th>
                      <th className="py-2 pl-2 text-right font-medium">SR</th>
                    </tr>
                  </thead>
                  <tbody>
                    {inn.battingLines.map((line) => (
                      <tr key={line.squadId} className="border-b last:border-b-0">
                        <td className="py-2 pr-3 font-medium">{line.displayName}</td>
                        <td className="py-2 pr-3 text-muted-foreground">{line.dismissalText}</td>
                        <td className="py-2 px-2 text-right font-semibold tabular-nums">
                          {line.runs}
                        </td>
                        <td className="py-2 px-2 text-right tabular-nums">{line.ballsFaced}</td>
                        <td className="py-2 px-2 text-right tabular-nums">{line.fours}</td>
                        <td className="py-2 px-2 text-right tabular-nums">{line.sixes}</td>
                        <td className="py-2 pl-2 text-right tabular-nums">{line.strikeRate}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Bowling
            </h3>
            {inn.bowlingLines.length === 0 ? (
              <p className="rounded-md bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
                {data.isFilteredForPlayer
                  ? 'No bowling stats recorded for you in this innings.'
                  : 'No bowling deliveries recorded yet.'}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b text-muted-foreground">
                      <th className="py-2 pr-3 font-medium">Bowler</th>
                      <th className="py-2 px-2 text-right font-medium">O</th>
                      <th className="py-2 px-2 text-right font-medium">M</th>
                      <th className="py-2 px-2 text-right font-medium">R</th>
                      <th className="py-2 px-2 text-right font-medium">W</th>
                      <th className="py-2 px-2 text-right font-medium">Econ</th>
                      <th className="py-2 px-2 text-right font-medium">Wd</th>
                      <th className="py-2 pl-2 text-right font-medium">NB</th>
                    </tr>
                  </thead>
                  <tbody>
                    {inn.bowlingLines.map((line) => (
                      <tr key={line.squadId} className="border-b last:border-b-0">
                        <td className="py-2 pr-3 font-medium">{line.displayName}</td>
                        <td className="py-2 px-2 text-right tabular-nums">{line.overs}</td>
                        <td className="py-2 px-2 text-right tabular-nums">{line.maidens}</td>
                        <td className="py-2 px-2 text-right tabular-nums">{line.runsConceded}</td>
                        <td className="py-2 px-2 text-right font-semibold tabular-nums">
                          {line.wickets}
                        </td>
                        <td className="py-2 px-2 text-right tabular-nums">{line.economy}</td>
                        <td className="py-2 px-2 text-right tabular-nums">{line.wides}</td>
                        <td className="py-2 pl-2 text-right tabular-nums">{line.noBalls}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {inn.fieldingLines.length > 0 ? (
            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Fielding
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b text-muted-foreground">
                      <th className="py-2 pr-3 font-medium">Fielder</th>
                      <th className="py-2 px-2 text-right font-medium">Catches</th>
                      <th className="py-2 px-2 text-right font-medium">Run Outs</th>
                      <th className="py-2 pl-2 text-right font-medium">Stumpings</th>
                    </tr>
                  </thead>
                  <tbody>
                    {inn.fieldingLines.map((line) => (
                      <tr key={line.squadId} className="border-b last:border-b-0">
                        <td className="py-2 pr-3 font-medium">{line.displayName}</td>
                        <td className="py-2 px-2 text-right tabular-nums">{line.catches}</td>
                        <td className="py-2 px-2 text-right tabular-nums">{line.runOuts}</td>
                        <td className="py-2 pl-2 text-right tabular-nums">{line.stumpings}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : null}
        </section>
      ))}
    </div>
  );
}
