'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Activity, Calendar, Play, Search, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { CreateMatchWizardDialog } from '@/components/matches/create-match-wizard-dialog';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useTeamMatches, useUpdateMatchStatus } from '@/hooks/use-matches';
import { useTeamRosterQuery } from '@/hooks/use-teams';
import { ApiClientError, softDeleteMatchRequest } from '@/lib/api-client';
import { cn } from '@/lib/utils';
import type { InningsSide, MatchStatus, MatchSummaryDto } from '@/lib/validators/matches';

type StatusFilter = 'all' | 'live' | 'scheduled' | 'completed';

const MATCHES_PER_PAGE = 6;

type PageToken = number | 'ellipsis-left' | 'ellipsis-right';

function buildPageTokens(current: number, total: number): PageToken[] {
  if (total <= 5) {
    return Array.from({ length: total }, (_, idx) => idx + 1);
  }
  const tokens: PageToken[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  if (start > 2) tokens.push('ellipsis-left');
  for (let p = start; p <= end; p += 1) {
    tokens.push(p);
  }
  if (end < total - 1) tokens.push('ellipsis-right');
  tokens.push(total);
  return tokens;
}

const STATUS_BADGE_CLASSES: Record<MatchStatus, string> = {
  scheduled: 'bg-amber-500/10 text-amber-700 border-amber-500/20',
  live: 'bg-primary/10 text-primary border-primary/20',
  completed: 'bg-emerald-600/10 text-emerald-700 border-emerald-600/20',
  abandoned: 'bg-destructive/10 text-destructive border-destructive/20',
};

function formatOvers(legalBalls: number): string {
  const overs = Math.floor(legalBalls / 6);
  const balls = legalBalls % 6;
  return `${overs}.${balls}`;
}

export function MatchList({ teamId }: { teamId: string }) {
  const queryClient = useQueryClient();
  const { data: matches, isLoading, isError, error, refetch } = useTeamMatches(teamId);
  const { data: roster } = useTeamRosterQuery(teamId);
  const updateStatus = useUpdateMatchStatus(teamId);
  const deleteMatchMutation = useMutation({
    mutationFn: (matchId: string) => softDeleteMatchRequest(matchId),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['teams', teamId, 'matches'] }),
        queryClient.invalidateQueries({ queryKey: ['teams', teamId, 'analytics'] }),
      ]);
    },
  });
  const [deleteTarget, setDeleteTarget] = useState<MatchSummaryDto | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [startTarget, setStartTarget] = useState<MatchSummaryDto | null>(null);
  const [firstBattingSide, setFirstBattingSide] = useState<InningsSide>('home');

  const isCoach = roster?.role === 'coach';
  const canScore = roster?.role === 'coach' || roster?.role === 'scorer';

  function openStartDialog(match: MatchSummaryDto) {
    setActionError(null);
    setFirstBattingSide(match.matchType === 'external' ? 'home' : 'squad_a');
    setStartTarget(match);
  }

  async function handleConfirmStartMatch() {
    if (!startTarget) return;
    setActionError(null);
    try {
      await updateStatus.mutateAsync({
        matchId: startTarget.id,
        status: 'live',
        firstBattingSide,
      });
      setStartTarget(null);
    } catch (err) {
      setActionError(err instanceof ApiClientError ? err.message : 'Unable to start match');
    }
  }

  async function handleStatusChange(matchId: string, status: 'live' | 'completed' | 'abandoned') {
    setActionError(null);
    try {
      await updateStatus.mutateAsync({ matchId, status });
    } catch (err) {
      setActionError(err instanceof ApiClientError ? err.message : 'Unable to update match status');
    }
  }

  const filteredMatches = useMemo(() => {
    const list = matches ?? [];
    return list.filter((match) => {
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'completed'
          ? match.status === 'completed' || match.status === 'abandoned'
          : match.status === statusFilter);
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        match.title.toLowerCase().includes(q) ||
        (match.opponentName?.toLowerCase().includes(q) ?? false);
      return matchesStatus && matchesSearch;
    });
  }, [matches, statusFilter, search]);

  const counts = useMemo(() => {
    const list = matches ?? [];
    return {
      all: list.length,
      live: list.filter((m) => m.status === 'live').length,
      scheduled: list.filter((m) => m.status === 'scheduled').length,
      completed: list.filter((m) => m.status === 'completed' || m.status === 'abandoned').length,
    };
  }, [matches]);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 rounded-lg" />
        <Skeleton className="h-32 rounded-xl" />
        <Skeleton className="h-32 rounded-xl" />
        <Skeleton className="h-32 rounded-xl" />
      </div>
    );
  }

  if (isError) {
    return (
      <Card className="border-destructive/40 bg-destructive/5 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-destructive">
            {error instanceof Error ? error.message : 'Unable to load matches.'}
          </p>
          <Button variant="outline" size="sm" onClick={() => void refetch()}>
            Retry
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-5">
      {actionError ? (
        <div
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {actionError}
        </div>
      ) : null}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Search opponent or title..."
            className="bg-card pl-9"
          />
        </div>

        <Tabs
          value={statusFilter}
          onValueChange={(v) => {
            setStatusFilter(v as StatusFilter);
            setCurrentPage(1);
          }}
        >
          <TabsList className="flex-wrap">
            <TabsTrigger value="all">All ({counts.all})</TabsTrigger>
            <TabsTrigger value="live">Live ({counts.live})</TabsTrigger>
            <TabsTrigger value="scheduled">Scheduled ({counts.scheduled})</TabsTrigger>
            <TabsTrigger value="completed">Completed ({counts.completed})</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {filteredMatches.length === 0 ? (
        <Card className="border-dashed p-10 text-center">
          <p className="font-heading text-base font-semibold">
            {matches && matches.length > 0
              ? 'No matches match this filter'
              : 'No matches scheduled yet'}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {isCoach
              ? 'Create your first match to configure overs and playing squads.'
              : 'Matches created by your coach will appear here.'}
          </p>
          {isCoach && (!matches || matches.length === 0) ? (
            <div className="mt-4 flex justify-center">
              <CreateMatchWizardDialog teamId={teamId} />
            </div>
          ) : null}
        </Card>
      ) : (
        (() => {
          const totalPages = Math.max(1, Math.ceil(filteredMatches.length / MATCHES_PER_PAGE));
          const safePage = Math.min(currentPage, totalPages);
          const startIndex = (safePage - 1) * MATCHES_PER_PAGE;
          const paginatedMatches = filteredMatches.slice(startIndex, startIndex + MATCHES_PER_PAGE);
          const rangeStart = startIndex + 1;
          const rangeEnd = startIndex + paginatedMatches.length;
          const pageTokens = buildPageTokens(safePage, totalPages);

          return (
            <div className="space-y-4">
              <div className="space-y-3">
                {paginatedMatches.map((match) => (
                  <Card
                    key={match.id}
                    className={cn(
                      'transition-shadow hover:shadow-sm',
                      match.status === 'live' && 'border-l-4 border-l-primary',
                    )}
                  >
                    <CardContent className="p-5">
                      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                        <div className="min-w-0 space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge
                              variant="outline"
                              className={cn(
                                'font-mono text-[10px] font-semibold uppercase',
                                STATUS_BADGE_CLASSES[match.status],
                              )}
                            >
                              {match.status === 'live' ? '● LIVE' : match.status}
                            </Badge>
                            <Badge variant="secondary" className="font-mono text-[10px]">
                              {match.oversLimit} Overs ·{' '}
                              {match.matchType === 'external' ? 'External' : 'Intra-Squad'}
                            </Badge>
                          </div>

                          <h2 className="font-heading text-lg font-bold tracking-tight text-foreground">
                            {match.title}
                          </h2>

                          <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="h-3.5 w-3.5" />
                              {match.matchDate}
                            </span>
                            <span>·</span>
                            <span className="font-mono">{match.squadCount} players</span>
                          </div>

                          {match.innings.length > 0 ? (
                            <div className="flex flex-wrap gap-2 rounded-lg border border-border/70 bg-background px-3 py-2 font-mono text-xs tabular-nums">
                              {match.innings.map((inn) => (
                                <span key={inn.id} className="font-semibold text-foreground">
                                  Inn {inn.inningsNumber}: {inn.totalRuns}/{inn.totalWickets} (
                                  {formatOvers(inn.legalBalls)} ov)
                                </span>
                              ))}
                            </div>
                          ) : null}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {canScore && match.status === 'live' ? (
                            <Link
                              href={`/teams/${teamId}/matches/${match.id}/score`}
                              className={buttonVariants({ size: 'sm', className: 'gap-1.5' })}
                            >
                              <Activity className="h-3.5 w-3.5" />
                              <span>Score Live</span>
                            </Link>
                          ) : null}

                          {isCoach && match.status === 'scheduled' ? (
                            <Button
                              size="sm"
                              disabled={updateStatus.isPending}
                              onClick={() => openStartDialog(match)}
                              className="gap-1.5"
                            >
                              <Play className="h-3.5 w-3.5" />
                              <span>Start Match</span>
                            </Button>
                          ) : null}

                          <Link
                            href={`/teams/${teamId}/matches/${match.id}`}
                            className={buttonVariants({ size: 'sm', variant: 'outline' })}
                          >
                            {match.status === 'completed' ? 'View Scorecard' : 'View Scoreboard'}
                          </Link>

                          {isCoach && match.status === 'live' ? (
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-muted-foreground hover:text-destructive"
                              disabled={updateStatus.isPending}
                              onClick={() => void handleStatusChange(match.id, 'completed')}
                            >
                              End Match
                            </Button>
                          ) : null}

                          {isCoach && match.status !== 'live' ? (
                            <Button
                              type="button"
                              size="icon"
                              variant="ghost"
                              className="h-8 w-8 text-muted-foreground hover:text-destructive"
                              aria-label={`Delete ${match.title}`}
                              disabled={deleteMatchMutation.isPending}
                              onClick={() => setDeleteTarget(match)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          ) : null}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {totalPages > 1 ? (
                <div className="flex flex-col items-center justify-between gap-3 border-t border-border pt-4 sm:flex-row">
                  <p className="font-mono text-xs text-muted-foreground">
                    Showing {rangeStart}–{rangeEnd} of {filteredMatches.length} matches
                  </p>
                  <Pagination className="mx-0 w-auto">
                    <PaginationContent>
                      <PaginationItem>
                        <PaginationPrevious
                          href="#"
                          aria-disabled={safePage <= 1}
                          className={safePage <= 1 ? 'pointer-events-none opacity-45' : ''}
                          onClick={(e) => {
                            e.preventDefault();
                            if (safePage > 1) setCurrentPage(safePage - 1);
                          }}
                        />
                      </PaginationItem>

                      {pageTokens.map((token) =>
                        typeof token === 'number' ? (
                          <PaginationItem key={token}>
                            <PaginationLink
                              href="#"
                              isActive={token === safePage}
                              onClick={(e) => {
                                e.preventDefault();
                                setCurrentPage(token);
                              }}
                            >
                              {token}
                            </PaginationLink>
                          </PaginationItem>
                        ) : (
                          <PaginationItem key={token}>
                            <PaginationEllipsis />
                          </PaginationItem>
                        ),
                      )}

                      <PaginationItem>
                        <PaginationNext
                          href="#"
                          aria-disabled={safePage >= totalPages}
                          className={safePage >= totalPages ? 'pointer-events-none opacity-45' : ''}
                          onClick={(e) => {
                            e.preventDefault();
                            if (safePage < totalPages) setCurrentPage(safePage + 1);
                          }}
                        />
                      </PaginationItem>
                    </PaginationContent>
                  </Pagination>
                </div>
              ) : null}
            </div>
          );
        })()
      )}

      <Dialog
        open={Boolean(startTarget)}
        onOpenChange={(open) => {
          if (!open) setStartTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading">Start Match · Toss & Innings</DialogTitle>
            <DialogDescription>
              {startTarget
                ? `Choose which side is batting first in ${startTarget.title}.`
                : 'Choose which side is batting first.'}
            </DialogDescription>
          </DialogHeader>

          {startTarget ? (
            <div className="space-y-4">
              {(() => {
                const sideOptions: Array<{ value: InningsSide; label: string }> =
                  startTarget.matchType === 'external'
                    ? [
                        { value: 'home', label: 'Home (Your Team)' },
                        { value: 'away', label: startTarget.opponentName ?? 'Away' },
                      ]
                    : [
                        { value: 'squad_a', label: 'Squad A' },
                        { value: 'squad_b', label: 'Squad B' },
                      ];
                const battingLabel =
                  sideOptions.find((s) => s.value === firstBattingSide)?.label ?? '';
                const bowlingLabel =
                  sideOptions.find((s) => s.value !== firstBattingSide)?.label ?? '';

                return (
                  <>
                    <div className="space-y-1.5">
                      <Label htmlFor="start-batting-side">Batting First (1st Innings) *</Label>
                      <Select
                        value={firstBattingSide}
                        onValueChange={(v) => v && setFirstBattingSide(v as InningsSide)}
                      >
                        <SelectTrigger id="start-batting-side" className="w-full bg-background">
                          <SelectValue placeholder="Select batting team">
                            {(value: string | null) =>
                              sideOptions.find((s) => s.value === value)?.label ??
                              'Select batting team'
                            }
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          {sideOptions.map((opt) => (
                            <SelectItem key={opt.value} value={opt.value}>
                              {opt.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 rounded-lg border border-border bg-muted/30 p-3 text-xs">
                      <div>
                        <p className="font-mono text-[10px] font-semibold uppercase text-primary">
                          Batting 1st
                        </p>
                        <p className="mt-0.5 font-semibold">{battingLabel}</p>
                      </div>
                      <div>
                        <p className="font-mono text-[10px] font-semibold uppercase text-muted-foreground">
                          Bowling 1st
                        </p>
                        <p className="mt-0.5 font-semibold">{bowlingLabel}</p>
                      </div>
                    </div>
                  </>
                );
              })()}
            </div>
          ) : null}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setStartTarget(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              disabled={updateStatus.isPending}
              onClick={() => void handleConfirmStartMatch()}
            >
              {updateStatus.isPending ? 'Starting...' : 'Confirm & Start Match'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteTarget !== null} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete {deleteTarget?.title}?</DialogTitle>
            <DialogDescription>
              This removes the match from your team schedule, scoreboards, and analytics. Live
              matches cannot be deleted.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={deleteMatchMutation.isPending}
              onClick={async () => {
                if (!deleteTarget) return;
                setActionError(null);
                try {
                  await deleteMatchMutation.mutateAsync(deleteTarget.id);
                  setDeleteTarget(null);
                } catch (err) {
                  setActionError(
                    err instanceof ApiClientError || err instanceof Error
                      ? err.message
                      : 'Failed to delete match',
                  );
                  setDeleteTarget(null);
                }
              }}
            >
              {deleteMatchMutation.isPending ? 'Deleting...' : 'Delete Match'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
