'use client';

import { ArrowLeftRight, CheckCircle2, CloudOff, RefreshCw, Undo2 } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { BowlerSheet } from '@/components/scorer/bowler-sheet';
import { WicketSheet } from '@/components/scorer/wicket-sheet';
import { Button, buttonVariants } from '@/components/ui/button';
import { type SyncStatus, shouldAutoRotateStrike, useScorer } from '@/hooks/use-scorer';
import type { InningsSide } from '@/lib/validators/matches';
import type {
  ExtraType,
  ScorerDeliveryDto,
  ScorerStateDto,
  WicketType,
} from '@/lib/validators/scoring';

function formatSideName(side: InningsSide, match: ScorerStateDto['match']): string {
  if (side === 'squad_a') return 'Squad A';
  if (side === 'squad_b') return 'Squad B';
  if (side === 'away') return match.opponentName ?? 'Away';
  return 'Home';
}

const SYNC_BADGE_STYLES: Record<SyncStatus, string> = {
  synced: 'bg-emerald-600/10 text-emerald-700 border border-emerald-600/20',
  syncing: 'bg-amber-500/10 text-amber-700 border border-amber-500/20',
  offline: 'bg-amber-500/15 text-amber-800 border border-amber-500/30',
  error: 'bg-destructive/10 text-destructive border border-destructive/20',
};

function getBallChipClasses(d: ScorerDeliveryDto): string {
  if (d.wicketType !== 'none' && d.wicketType !== 'retired_hurt') {
    return 'bg-primary text-primary-foreground';
  }
  if (d.extraType === 'wide' || d.extraType === 'no_ball') {
    return 'bg-amber-500/15 text-amber-800 border border-amber-500/30';
  }
  if (d.runsBatter === 4 || d.runsBatter === 6) {
    return 'bg-emerald-600/15 text-emerald-700 border border-emerald-600/30';
  }
  return 'bg-secondary text-foreground border border-border';
}

function formatBallChip(d: ScorerDeliveryDto): string {
  const total = d.runsBatter + d.runsExtras;
  if (d.wicketType === 'retired_hurt') return 'RH';
  if (d.wicketType !== 'none') return total > 0 ? `W+${total}` : 'W';
  if (d.extraType === 'wide') return `${total}Wd`;
  if (d.extraType === 'no_ball') return `${total}Nb`;
  if (d.extraType === 'bye') return `${total}B`;
  if (d.extraType === 'leg_bye') return `${total}Lb`;
  return String(d.runsBatter);
}

export function LiveScorer({ teamId, matchId }: { teamId: string; matchId: string }) {
  const {
    data,
    isLoading,
    isError,
    error,
    mergedDeliveries,
    liveTotals,
    queuedCount,
    syncStatus,
    syncError,
    recordDelivery,
    undo,
    flushQueue,
    completeInnings,
  } = useScorer(matchId);

  const [strikerId, setStrikerId] = useState('');
  const [nonStrikerId, setNonStrikerId] = useState('');
  const [bowlerId, setBowlerId] = useState('');
  const [selectedExtra, setSelectedExtra] = useState<ExtraType>('none');
  const [wicketOpen, setWicketOpen] = useState(false);
  const [bowlerPromptOver, setBowlerPromptOver] = useState<number | null>(null);
  const [previousBowlerId, setPreviousBowlerId] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);

  const activeInnings = useMemo(
    () => data?.innings.find((inn) => inn.id === data.activeInningsId) ?? null,
    [data],
  );

  const targetRuns = useMemo(() => {
    if (!data || !activeInnings || activeInnings.inningsNumber !== 2) return null;
    const firstInnings = data.innings.find((inn) => inn.inningsNumber === 1);
    return firstInnings ? firstInnings.totalRuns + 1 : null;
  }, [data, activeInnings]);

  const isChaseWon = targetRuns !== null && liveTotals.totalRuns >= targetRuns;

  const ballsRemaining = useMemo(() => {
    if (!data) return 0;
    return Math.max(0, data.match.oversLimit * 6 - liveTotals.legalBalls);
  }, [data, liveTotals.legalBalls]);

  const matchResultMessage = useMemo(() => {
    if (!data || !activeInnings || activeInnings.inningsNumber !== 2) return null;
    const firstInnings = data.innings.find((inn) => inn.inningsNumber === 1);
    if (!firstInnings) return null;

    const chasingTeam = formatSideName(activeInnings.battingSide, data.match);
    const defendingTeam = formatSideName(firstInnings.battingSide, data.match);
    const target = firstInnings.totalRuns + 1;

    if (liveTotals.totalRuns >= target) {
      const chasingSquadCount = data.squads.filter(
        (s) => s.side === activeInnings.battingSide,
      ).length;
      const wicketsRemaining = Math.max(1, chasingSquadCount - 1 - liveTotals.totalWickets);
      return `${chasingTeam} won by ${wicketsRemaining} ${wicketsRemaining === 1 ? 'wicket' : 'wickets'}`;
    }

    const isInningsDone =
      activeInnings.isCompleted ||
      data.match.status === 'completed' ||
      ballsRemaining === 0 ||
      liveTotals.totalWickets >=
        Math.max(1, data.squads.filter((s) => s.side === activeInnings.battingSide).length - 1);

    if (!isInningsDone) return null;

    if (liveTotals.totalRuns === firstInnings.totalRuns) {
      return 'Match Tied';
    }
    const runMargin = firstInnings.totalRuns - liveTotals.totalRuns;
    return `${defendingTeam} won by ${runMargin} ${runMargin === 1 ? 'run' : 'runs'}`;
  }, [activeInnings, ballsRemaining, data, liveTotals.totalRuns, liveTotals.totalWickets]);

  const battingSquad = useMemo(() => {
    if (!data || !activeInnings) return [];
    return data.squads.filter((s) => s.side === activeInnings.battingSide);
  }, [data, activeInnings]);

  const bowlingSquad = useMemo(() => {
    if (!data || !activeInnings) return [];
    return data.squads.filter((s) => s.side === activeInnings.bowlingSide);
  }, [data, activeInnings]);

  useEffect(() => {
    if (battingSquad.length >= 2 && (!strikerId || !nonStrikerId)) {
      const last = mergedDeliveries[mergedDeliveries.length - 1];
      if (last) {
        setStrikerId(last.strikerSquadId);
        setNonStrikerId(last.nonStrikerSquadId);
      } else {
        setStrikerId(battingSquad[0].id);
        setNonStrikerId(battingSquad[1].id);
      }
    }
    if (bowlingSquad.length >= 1 && !bowlerId) {
      const last = mergedDeliveries[mergedDeliveries.length - 1];
      setBowlerId(last ? last.bowlerSquadId : bowlingSquad[0].id);
    }
  }, [battingSquad, bowlingSquad, bowlerId, mergedDeliveries, nonStrikerId, strikerId]);

  const dismissedIds = useMemo(() => {
    const set = new Set<string>();
    for (const d of mergedDeliveries) {
      if (d.wicketType !== 'none' && d.wicketType !== 'retired_hurt' && d.dismissedSquadId) {
        set.add(d.dismissedSquadId);
      }
    }
    return set;
  }, [mergedDeliveries]);

  const availableBatters = useMemo(
    () =>
      battingSquad.filter(
        (p) => p.id !== strikerId && p.id !== nonStrikerId && !dismissedIds.has(p.id),
      ),
    [battingSquad, dismissedIds, nonStrikerId, strikerId],
  );

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-24 animate-pulse rounded-xl bg-muted" />
        <div className="h-56 animate-pulse rounded-xl bg-muted" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div
        role="alert"
        className="rounded-md border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
      >
        {error instanceof Error ? error.message : 'Unable to load scorer.'}
      </div>
    );
  }

  const striker = battingSquad.find((p) => p.id === strikerId) ?? battingSquad[0];
  const nonStriker = battingSquad.find((p) => p.id === nonStrikerId) ?? battingSquad[1];

  async function handleRunTap(runs: number) {
    if (!striker || !nonStriker || !bowlerId || !data) {
      setActionError('Select striker, non-striker, and bowler first.');
      return;
    }
    if (striker.id === nonStriker.id) {
      setActionError('Striker and non-striker must be different players.');
      return;
    }
    setActionError(null);

    let runsBatter = runs;
    let runsExtras = 0;
    if (selectedExtra === 'wide') {
      runsBatter = 0;
      runsExtras = 1 + runs;
    } else if (selectedExtra === 'no_ball') {
      runsBatter = runs;
      runsExtras = 1;
    } else if (selectedExtra === 'bye' || selectedExtra === 'leg_bye') {
      runsBatter = 0;
      runsExtras = runs;
    }

    const recorded = await recordDelivery({
      strikerSquadId: striker.id,
      nonStrikerSquadId: nonStriker.id,
      bowlerSquadId: bowlerId,
      runsBatter,
      runsExtras,
      extraType: selectedExtra,
      wicketType: 'none',
      dismissedSquadId: null,
      fielderSquadId: null,
    });

    setSelectedExtra('none');
    if (recorded) {
      const legal = selectedExtra !== 'wide' && selectedExtra !== 'no_ball';
      if (shouldAutoRotateStrike(runsBatter + runsExtras, legal, recorded.ballInOver)) {
        setStrikerId(nonStriker.id);
        setNonStrikerId(striker.id);
      }
      const nextRuns = liveTotals.totalRuns + runsBatter + runsExtras;
      const chaseDone = targetRuns !== null && nextRuns >= targetRuns;
      if (
        !chaseDone &&
        legal &&
        recorded.ballInOver === 6 &&
        recorded.overNumber < data.match.oversLimit
      ) {
        setPreviousBowlerId(bowlerId);
        setBowlerPromptOver(recorded.overNumber);
      }
    }
  }

  async function handleWicketConfirm(payload: {
    wicketType: Exclude<WicketType, 'none'>;
    dismissedSquadId: string;
    fielderSquadId: string | null;
    runsBatter: number;
    nextBatterSquadId: string | null;
  }) {
    if (!striker || !nonStriker || !bowlerId || !data) return;
    setActionError(null);

    const recorded = await recordDelivery({
      strikerSquadId: striker.id,
      nonStrikerSquadId: nonStriker.id,
      bowlerSquadId: bowlerId,
      runsBatter: payload.runsBatter,
      runsExtras: 0,
      extraType: 'none',
      wicketType: payload.wicketType,
      dismissedSquadId: payload.dismissedSquadId,
      fielderSquadId: payload.fielderSquadId,
    });

    if (payload.nextBatterSquadId) {
      if (payload.dismissedSquadId === striker.id) {
        setStrikerId(payload.nextBatterSquadId);
      } else {
        setNonStrikerId(payload.nextBatterSquadId);
      }
    }

    const nextRuns = liveTotals.totalRuns + payload.runsBatter;
    const chaseDone = targetRuns !== null && nextRuns >= targetRuns;
    if (
      !chaseDone &&
      recorded &&
      recorded.ballInOver === 6 &&
      recorded.overNumber < data.match.oversLimit
    ) {
      setPreviousBowlerId(bowlerId);
      setBowlerPromptOver(recorded.overNumber);
    }
  }

  const isMatchLive = data.match.status === 'live';

  return (
    <div className="mx-auto max-w-md space-y-4 pb-8">
      <div className="sticky top-0 z-20 rounded-xl border border-border bg-card/95 p-4 shadow-xs backdrop-blur">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center rounded-full bg-primary/10 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-primary">
                ● LIVE · INN {activeInnings?.inningsNumber ?? '—'}
              </span>
              <span className="truncate text-xs font-medium text-muted-foreground">
                {data.match.title}
              </span>
            </div>
            <p className="mt-1 font-mono text-3xl font-bold tracking-tight tabular-nums">
              {liveTotals.totalRuns}/{liveTotals.totalWickets}{' '}
              <span className="text-sm font-normal text-muted-foreground">
                ({liveTotals.oversDisplay} / {data.match.oversLimit} ov)
              </span>
            </p>
            {targetRuns !== null && activeInnings ? (
              <p className="mt-0.5 font-mono text-xs font-medium text-emerald-700">
                {matchResultMessage
                  ? matchResultMessage
                  : `${formatSideName(activeInnings.battingSide, data.match)} needs ${Math.max(0, targetRuns - liveTotals.totalRuns)} in ${ballsRemaining} ${ballsRemaining === 1 ? 'ball' : 'balls'}`}
              </p>
            ) : null}
          </div>

          <button
            type="button"
            onClick={() => void flushQueue()}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[11px] font-medium ${SYNC_BADGE_STYLES[syncStatus]}`}
          >
            {syncStatus === 'offline' ? (
              <CloudOff className="h-3.5 w-3.5" />
            ) : syncStatus === 'syncing' ? (
              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5" />
            )}
            {syncStatus === 'offline'
              ? `Offline (${queuedCount})`
              : syncStatus === 'syncing'
                ? 'Syncing...'
                : syncStatus === 'error'
                  ? 'Retry Sync'
                  : queuedCount > 0
                    ? `Pending (${queuedCount})`
                    : 'Synced'}
          </button>
        </div>
      </div>

      {actionError || syncError ? (
        <div
          role="alert"
          className="rounded-md border border-destructive/40 bg-destructive/10 px-4 py-2.5 text-sm text-destructive"
        >
          {actionError ?? syncError}
        </div>
      ) : null}

      {!isMatchLive || !activeInnings || isChaseWon || Boolean(matchResultMessage) ? (
        <div className="rounded-xl border border-dashed p-6 text-center">
          <p className="font-medium">
            {matchResultMessage ?? `Match status: ${data.match.status}`}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {matchResultMessage
              ? `Final score: ${liveTotals.totalRuns}/${liveTotals.totalWickets} (${liveTotals.oversDisplay} ov)`
              : 'Live scoring is available when the match is live.'}
          </p>
          <div className="mt-4 flex justify-center gap-2">
            <Link
              href={`/teams/${teamId}/matches`}
              className={buttonVariants({ variant: 'outline' })}
            >
              Back to matches
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className="grid gap-3 rounded-xl border bg-card p-4 sm:grid-cols-3">
            <div className="space-y-1">
              <label htmlFor="striker-select" className="text-xs font-medium text-muted-foreground">
                Striker *
              </label>
              <select
                id="striker-select"
                value={strikerId}
                onChange={(e) => setStrikerId(e.target.value)}
                className="h-10 w-full rounded-md border bg-background px-2.5 text-sm"
              >
                {battingSquad
                  .filter((p) => !dismissedIds.has(p.id))
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.displayName}
                    </option>
                  ))}
              </select>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="non-striker-select"
                className="text-xs font-medium text-muted-foreground"
              >
                Non-Striker
              </label>
              <select
                id="non-striker-select"
                value={nonStrikerId}
                onChange={(e) => setNonStrikerId(e.target.value)}
                className="h-10 w-full rounded-md border bg-background px-2.5 text-sm"
              >
                {battingSquad
                  .filter((p) => !dismissedIds.has(p.id))
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.displayName}
                    </option>
                  ))}
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="bowler-select" className="text-xs font-medium text-muted-foreground">
                Bowler
              </label>
              <select
                id="bowler-select"
                value={bowlerId}
                onChange={(e) => setBowlerId(e.target.value)}
                className="h-10 w-full rounded-md border bg-background px-2.5 text-sm"
              >
                {bowlingSquad.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.displayName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto rounded-xl border border-border bg-card px-3.5 py-2.5">
            <span className="shrink-0 font-mono text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Recent:
            </span>
            {mergedDeliveries.slice(-8).map((ball) => (
              <span
                key={ball.clientEventId}
                className={`inline-flex h-7 min-w-7 shrink-0 items-center justify-center rounded-full px-2 font-mono text-xs font-semibold ${getBallChipClasses(ball)}`}
              >
                {formatBallChip(ball)}
              </span>
            ))}
            {mergedDeliveries.length === 0 ? (
              <span className="text-xs text-muted-foreground">No balls bowled yet</span>
            ) : null}
          </div>

          <div className="space-y-3 rounded-xl border border-border bg-card p-4">
            <div className="grid grid-cols-4 gap-2">
              {(['wide', 'no_ball', 'bye', 'leg_bye'] as const).map((extra) => (
                <Button
                  key={extra}
                  type="button"
                  size="sm"
                  variant={selectedExtra === extra ? 'default' : 'secondary'}
                  onClick={() => setSelectedExtra((prev) => (prev === extra ? 'none' : extra))}
                  className="h-10 font-mono text-xs capitalize"
                >
                  {extra.replace('_', ' ')}
                </Button>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              {[0, 1, 2, 3, 4, 6].map((runs) => (
                <Button
                  key={runs}
                  type="button"
                  variant="outline"
                  className={
                    runs === 4 || runs === 6
                      ? 'h-14 border-emerald-600/30 bg-emerald-600/10 font-mono text-lg font-bold text-emerald-700 hover:bg-emerald-600/20'
                      : 'h-14 bg-background font-mono text-lg font-bold text-foreground hover:bg-secondary'
                  }
                  onClick={() => void handleRunTap(runs)}
                >
                  {runs}
                </Button>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                className="h-12"
                onClick={() => {
                  setStrikerId(nonStrikerId);
                  setNonStrikerId(strikerId);
                }}
              >
                <ArrowLeftRight className="mr-1.5 h-4 w-4" />
                Swap
              </Button>
              <Button
                type="button"
                variant="outline"
                className="h-12"
                disabled={mergedDeliveries.length === 0}
                onClick={() => void undo()}
              >
                <Undo2 className="mr-1.5 h-4 w-4" />
                Undo
              </Button>
              <Button
                type="button"
                variant="default"
                className="h-12 font-semibold"
                disabled={!striker || !nonStriker}
                onClick={() => setWicketOpen(true)}
              >
                Wicket
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void completeInnings()}
            >
              End Innings {activeInnings.inningsNumber}
            </Button>
          </div>
        </>
      )}

      {wicketOpen && striker && nonStriker ? (
        <WicketSheet
          open={wicketOpen}
          onClose={() => setWicketOpen(false)}
          striker={striker}
          nonStriker={nonStriker}
          availableBatters={availableBatters}
          bowlingSquad={bowlingSquad}
          onConfirm={handleWicketConfirm}
        />
      ) : null}

      {bowlerPromptOver !== null ? (
        <BowlerSheet
          open={bowlerPromptOver !== null}
          overCompleted={bowlerPromptOver}
          previousBowlerId={previousBowlerId}
          bowlingSquad={bowlingSquad}
          onSelect={(nextBowlerId) => {
            setBowlerId(nextBowlerId);
            setBowlerPromptOver(null);
          }}
        />
      ) : null}
    </div>
  );
}
