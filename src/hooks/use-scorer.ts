'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  completeInningsRequest,
  fetchScorerState,
  syncInningsDeliveries,
  undoInningsDelivery,
  updateLastInningsDelivery,
} from '@/lib/api-client';
import {
  enqueueDelivery,
  listQueuedDeliveries,
  popLastQueuedDelivery,
  type QueuedDeliveryRecord,
  removeQueuedDeliveries,
} from '@/lib/offline/delivery-queue';
import {
  type DeliveryInput,
  type ExtraType,
  isCountedWicket,
  isLegalDelivery,
  type ScorerDeliveryDto,
  type UpdateLastDeliveryInput,
  type WicketType,
} from '@/lib/validators/scoring';

export const scorerKeys = {
  state: (matchId: string) => ['matches', matchId, 'scorer-state'] as const,
};

export type SyncStatus = 'synced' | 'syncing' | 'offline' | 'error';

export interface RecordBallPayload {
  strikerSquadId: string;
  nonStrikerSquadId: string;
  bowlerSquadId: string;
  runsBatter: number;
  runsExtras: number;
  extraType: ExtraType;
  wicketType: WicketType;
  dismissedSquadId: string | null;
  fielderSquadId: string | null;
}

export function formatOvers(legalBalls: number): string {
  const overs = Math.floor(legalBalls / 6);
  const balls = legalBalls % 6;
  return `${overs}.${balls}`;
}

export function computeNextBallPosition(
  deliveries: Array<{ sequenceNumber: number; isLegalDelivery: boolean }>,
): { sequenceNumber: number; overNumber: number; ballInOver: number } {
  const maxSeq = deliveries.reduce((max, d) => Math.max(max, d.sequenceNumber), 0);
  const legalCount = deliveries.filter((d) => d.isLegalDelivery).length;
  return {
    sequenceNumber: maxSeq + 1,
    overNumber: Math.floor(legalCount / 6) + 1,
    ballInOver: (legalCount % 6) + 1,
  };
}

export function shouldAutoRotateStrike(
  runsTotal: number,
  isLegal: boolean,
  ballInOver: number,
): boolean {
  const oddRuns = runsTotal % 2 === 1;
  const endOfOver = isLegal && ballInOver === 6;
  return oddRuns !== endOfOver;
}

export function useScorer(matchId: string) {
  const queryClient = useQueryClient();
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [queued, setQueued] = useState<QueuedDeliveryRecord[]>([]);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('synced');
  const [syncError, setSyncError] = useState<string | null>(null);
  const flushingRef = useRef(false);

  const query = useQuery({
    queryKey: scorerKeys.state(matchId),
    queryFn: () => fetchScorerState(matchId),
    enabled: Boolean(matchId),
  });

  const activeInningsId = query.data?.activeInningsId ?? null;

  const refreshQueue = useCallback(async () => {
    if (!activeInningsId) {
      setQueued([]);
      return;
    }
    const rows = await listQueuedDeliveries(activeInningsId);
    setQueued(rows);
  }, [activeInningsId]);

  useEffect(() => {
    void refreshQueue();
  }, [refreshQueue]);

  const flushQueue = useCallback(async () => {
    if (!activeInningsId || flushingRef.current) return;
    const pending = await listQueuedDeliveries(activeInningsId);
    if (pending.length === 0) {
      setSyncStatus(isOnline ? 'synced' : 'offline');
      return;
    }
    if (!isOnline) {
      setSyncStatus('offline');
      return;
    }

    flushingRef.current = true;
    setSyncStatus('syncing');
    setSyncError(null);
    try {
      await syncInningsDeliveries(matchId, activeInningsId, {
        deliveries: pending.map((item) => item.delivery),
      });
      await removeQueuedDeliveries(pending.map((item) => item.clientEventId));
      await refreshQueue();
      await queryClient.invalidateQueries({ queryKey: scorerKeys.state(matchId) });
      setSyncStatus('synced');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to sync queued deliveries';
      setSyncError(message);
      setSyncStatus(typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'error');
    } finally {
      flushingRef.current = false;
    }
  }, [activeInningsId, isOnline, matchId, queryClient, refreshQueue]);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      void flushQueue();
    };
    const handleOffline = () => {
      setIsOnline(false);
      setSyncStatus('offline');
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [flushQueue]);

  const mergedDeliveries = useMemo<ScorerDeliveryDto[]>(() => {
    const server = query.data?.deliveries ?? [];
    const serverIds = new Set(server.map((d) => d.clientEventId));
    const localAsDto: ScorerDeliveryDto[] = queued
      .filter((item) => !serverIds.has(item.clientEventId))
      .map((item) => ({
        id: item.clientEventId,
        clientEventId: item.clientEventId,
        sequenceNumber: item.delivery.sequenceNumber,
        overNumber: item.delivery.overNumber,
        ballInOver: item.delivery.ballInOver,
        strikerSquadId: item.delivery.strikerSquadId,
        nonStrikerSquadId: item.delivery.nonStrikerSquadId,
        bowlerSquadId: item.delivery.bowlerSquadId,
        runsBatter: item.delivery.runsBatter,
        runsExtras: item.delivery.runsExtras,
        extraType: item.delivery.extraType,
        wicketType: item.delivery.wicketType,
        dismissedSquadId: item.delivery.dismissedSquadId,
        fielderSquadId: item.delivery.fielderSquadId,
        isLegalDelivery: isLegalDelivery(item.delivery.extraType),
      }));

    return [...server, ...localAsDto].sort((a, b) => a.sequenceNumber - b.sequenceNumber);
  }, [query.data?.deliveries, queued]);

  const liveTotals = useMemo(() => {
    let totalRuns = 0;
    let totalWickets = 0;
    let legalBalls = 0;
    for (const ball of mergedDeliveries) {
      totalRuns += ball.runsBatter + ball.runsExtras;
      if (isCountedWicket(ball.wicketType)) totalWickets += 1;
      if (ball.isLegalDelivery) legalBalls += 1;
    }
    return {
      totalRuns,
      totalWickets,
      legalBalls,
      oversDisplay: formatOvers(legalBalls),
    };
  }, [mergedDeliveries]);

  const recordDelivery = useCallback(
    async (payload: RecordBallPayload): Promise<DeliveryInput | null> => {
      if (!activeInningsId) return null;
      const pos = computeNextBallPosition(mergedDeliveries);
      const delivery: DeliveryInput = {
        clientEventId: crypto.randomUUID(),
        sequenceNumber: pos.sequenceNumber,
        overNumber: pos.overNumber,
        ballInOver: pos.ballInOver,
        ...payload,
      };
      await enqueueDelivery(matchId, activeInningsId, delivery);
      await refreshQueue();
      if (isOnline) {
        void flushQueue();
      } else {
        setSyncStatus('offline');
      }
      return delivery;
    },
    [activeInningsId, flushQueue, isOnline, matchId, mergedDeliveries, refreshQueue],
  );

  const undo = useCallback(async () => {
    if (!activeInningsId) return;
    if (queued.length > 0) {
      await popLastQueuedDelivery(activeInningsId);
      await refreshQueue();
      setSyncStatus(queued.length - 1 > 0 && !isOnline ? 'offline' : 'synced');
      return;
    }
    await undoInningsDelivery(matchId, activeInningsId);
    await queryClient.invalidateQueries({ queryKey: scorerKeys.state(matchId) });
  }, [activeInningsId, isOnline, matchId, queryClient, queued.length, refreshQueue]);

  const completeInnings = useCallback(async () => {
    if (!activeInningsId) return;
    await flushQueue();
    await completeInningsRequest(matchId, activeInningsId);
    await queryClient.invalidateQueries({ queryKey: scorerKeys.state(matchId) });
  }, [activeInningsId, flushQueue, matchId, queryClient]);

  const editLastDelivery = useCallback(
    async (input: UpdateLastDeliveryInput) => {
      if (!activeInningsId) return;
      await flushQueue();
      await updateLastInningsDelivery(matchId, activeInningsId, input);
      await queryClient.invalidateQueries({ queryKey: scorerKeys.state(matchId) });
    },
    [activeInningsId, flushQueue, matchId, queryClient],
  );

  return {
    ...query,
    mergedDeliveries,
    liveTotals,
    queuedCount: queued.length,
    isOnline,
    syncStatus,
    syncError,
    recordDelivery,
    undo,
    flushQueue,
    completeInnings,
    editLastDelivery,
  };
}
