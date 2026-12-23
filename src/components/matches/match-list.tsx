'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Button, buttonVariants } from '@/components/ui/button';
import { useTeamMatches, useUpdateMatchStatus } from '@/hooks/use-matches';
import { useTeamRosterQuery } from '@/hooks/use-teams';
import { ApiClientError } from '@/lib/api-client';
import type { MatchStatus } from '@/lib/validators/matches';

const STATUS_STYLES: Record<MatchStatus, string> = {
  scheduled: 'bg-muted text-muted-foreground',
  live: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  completed: 'bg-primary/15 text-primary',
  abandoned: 'bg-destructive/15 text-destructive',
};

function formatOvers(legalBalls: number): string {
  const overs = Math.floor(legalBalls / 6);
  const balls = legalBalls % 6;
  return `${overs}.${balls}`;
}

export function MatchList({ teamId }: { teamId: string }) {
  const { data: matches, isLoading, isError, error } = useTeamMatches(teamId);
  const { data: roster } = useTeamRosterQuery(teamId);
  const updateStatus = useUpdateMatchStatus(teamId);
  const [actionError, setActionError] = useState<string | null>(null);

  const isCoach = roster?.role === 'coach';
  const canScore = roster?.role === 'coach' || roster?.role === 'scorer';

  async function handleStatusChange(matchId: string, status: 'live' | 'completed' | 'abandoned') {
    setActionError(null);
    try {
      await updateStatus.mutateAsync({ matchId, status });
    } catch (err) {
      setActionError(err instanceof ApiClientError ? err.message : 'Unable to update match status');
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-3">
        <div className="h-28 animate-pulse rounded-xl bg-muted" />
        <div className="h-28 animate-pulse rounded-xl bg-muted" />
      </div>
    );
  }

  if (isError) {
    return (
      <div
        role="alert"
        className="rounded-md border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
      >
        {error instanceof Error ? error.message : 'Unable to load matches.'}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Link
          href={`/teams/${teamId}/analytics`}
          className={buttonVariants({ size: 'sm', variant: 'outline' })}
        >
          Team Analytics
        </Link>
      </div>
      {actionError ? (
        <div
          role="alert"
          className="rounded-md border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {actionError}
        </div>
      ) : null}

      {!matches || matches.length === 0 ? (
        <div className="rounded-xl border border-dashed p-8 text-center">
          <p className="font-medium">No matches scheduled yet</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {isCoach
              ? 'Create your first match to configure overs, custom phases, and playing squads.'
              : 'Matches created by your coach will appear here.'}
          </p>
          {isCoach ? (
            <Link
              href={`/teams/${teamId}/matches/new`}
              className={buttonVariants({ className: 'mt-4' })}
            >
              Create match
            </Link>
          ) : null}
        </div>
      ) : (
        <div className="space-y-3">
          {matches.map((match) => (
            <article key={match.id} className="rounded-xl border bg-card p-4 shadow-sm sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-semibold">{match.title}</h2>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${STATUS_STYLES[match.status]}`}
                    >
                      {match.status}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {match.matchDate} · {match.oversLimit} overs ·{' '}
                    {match.matchType === 'external'
                      ? `vs ${match.opponentName ?? 'Opponent'}`
                      : 'Intra-Squad Practice'}{' '}
                    · {match.squadCount} players
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Phases:{' '}
                    {match.phases.map((p) => `${p.name} (${p.startOver}–${p.endOver})`).join(', ')}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Link
                    href={`/teams/${teamId}/matches/${match.id}`}
                    className={buttonVariants({ size: 'sm', variant: 'outline' })}
                  >
                    View match
                  </Link>
                  {canScore && match.status === 'live' ? (
                    <Link
                      href={`/teams/${teamId}/matches/${match.id}/score`}
                      className={buttonVariants({ size: 'sm' })}
                    >
                      Score match
                    </Link>
                  ) : null}
                  {isCoach ? (
                    <>
                      {match.status === 'scheduled' ? (
                        <Button
                          size="sm"
                          disabled={updateStatus.isPending}
                          onClick={() => handleStatusChange(match.id, 'live')}
                        >
                          Start match
                        </Button>
                      ) : null}
                      {match.status === 'live' ? (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={updateStatus.isPending}
                            onClick={() => handleStatusChange(match.id, 'completed')}
                          >
                            Complete
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            disabled={updateStatus.isPending}
                            onClick={() => handleStatusChange(match.id, 'abandoned')}
                          >
                            Abandon
                          </Button>
                        </>
                      ) : null}
                    </>
                  ) : null}
                </div>
              </div>

              {match.innings.length > 0 ? (
                <div className="mt-3 grid gap-2 border-t pt-3 sm:grid-cols-2">
                  {match.innings.map((inn) => (
                    <div
                      key={inn.id}
                      className="flex items-center justify-between rounded-md bg-muted/50 px-3 py-1.5 text-xs"
                    >
                      <span className="font-medium capitalize">
                        Innings {inn.inningsNumber} ({inn.battingSide.replace('_', ' ')})
                      </span>
                      <span className="font-mono font-semibold">
                        {inn.totalRuns}/{inn.totalWickets} ({formatOvers(inn.legalBalls)} ov)
                      </span>
                    </div>
                  ))}
                </div>
              ) : null}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
