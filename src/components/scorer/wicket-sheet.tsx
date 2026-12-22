'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import type { ScorerSquadMemberDto, WicketType } from '@/lib/validators/scoring';

const DISMISSAL_OPTIONS: Array<{ value: Exclude<WicketType, 'none'>; label: string }> = [
  { value: 'caught', label: 'Caught' },
  { value: 'bowled', label: 'Bowled' },
  { value: 'lbw', label: 'LBW' },
  { value: 'run_out', label: 'Run Out' },
  { value: 'stumped', label: 'Stumped' },
  { value: 'hit_wicket', label: 'Hit Wicket' },
  { value: 'retired_hurt', label: 'Retired Hurt' },
];

const FIELDER_ELIGIBLE = new Set<WicketType>(['caught', 'run_out', 'stumped']);

interface WicketSheetProps {
  open: boolean;
  onClose: () => void;
  striker: ScorerSquadMemberDto;
  nonStriker: ScorerSquadMemberDto;
  availableBatters: ScorerSquadMemberDto[];
  bowlingSquad: ScorerSquadMemberDto[];
  onConfirm: (payload: {
    wicketType: Exclude<WicketType, 'none'>;
    dismissedSquadId: string;
    fielderSquadId: string | null;
    runsBatter: number;
    nextBatterSquadId: string | null;
  }) => Promise<void>;
}

export function WicketSheet({
  open,
  onClose,
  striker,
  nonStriker,
  availableBatters,
  bowlingSquad,
  onConfirm,
}: WicketSheetProps) {
  const [wicketType, setWicketType] = useState<Exclude<WicketType, 'none'>>('caught');
  const [dismissedSquadId, setDismissedSquadId] = useState<string>(striker.id);
  const [fielderSquadId, setFielderSquadId] = useState<string>('');
  const [runsBatter, setRunsBatter] = useState<number>(0);
  const [nextBatterSquadId, setNextBatterSquadId] = useState<string>(availableBatters[0]?.id ?? '');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setWicketType('caught');
      setDismissedSquadId(striker.id);
      setFielderSquadId('');
      setRunsBatter(0);
      setNextBatterSquadId(availableBatters[0]?.id ?? '');
    }
  }, [open, striker.id, availableBatters]);

  if (!open) return null;

  const needsFielder = FIELDER_ELIGIBLE.has(wicketType);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onConfirm({
        wicketType,
        dismissedSquadId,
        fielderSquadId: needsFielder && fielderSquadId ? fielderSquadId : null,
        runsBatter: wicketType === 'run_out' || wicketType === 'retired_hurt' ? runsBatter : 0,
        nextBatterSquadId: nextBatterSquadId || null,
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Record wicket or retire hurt"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md space-y-4 rounded-t-2xl border bg-background p-5 shadow-xl sm:rounded-2xl"
      >
        <div className="flex items-center justify-between border-b pb-3">
          <h2 className="text-lg font-semibold">Wicket / Retire Hurt</h2>
          <Button type="button" variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </Button>
        </div>

        <div className="space-y-1.5">
          <span className="text-xs font-medium text-muted-foreground">Dismissal Type</span>
          <div className="grid grid-cols-3 gap-2">
            {DISMISSAL_OPTIONS.map((opt) => (
              <Button
                key={opt.value}
                type="button"
                size="sm"
                variant={wicketType === opt.value ? 'default' : 'outline'}
                onClick={() => {
                  setWicketType(opt.value);
                  if (!FIELDER_ELIGIBLE.has(opt.value)) {
                    setFielderSquadId('');
                  }
                }}
              >
                {opt.label}
              </Button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="dismissed-batter" className="text-xs font-medium text-muted-foreground">
            Batter Out / Retired
          </label>
          <select
            id="dismissed-batter"
            value={dismissedSquadId}
            onChange={(e) => setDismissedSquadId(e.target.value)}
            className="h-10 w-full rounded-md border bg-background px-3 text-sm"
          >
            <option value={striker.id}>{striker.displayName} (Striker)</option>
            <option value={nonStriker.id}>{nonStriker.displayName} (Non-striker)</option>
          </select>
        </div>

        {needsFielder ? (
          <div className="space-y-1.5">
            <label htmlFor="fielder-select" className="text-xs font-medium text-muted-foreground">
              Fielder (Optional)
            </label>
            <select
              id="fielder-select"
              value={fielderSquadId}
              onChange={(e) => setFielderSquadId(e.target.value)}
              className="h-10 w-full rounded-md border bg-background px-3 text-sm"
            >
              <option value="">No fielder selected</option>
              {bowlingSquad.map((player) => (
                <option key={player.id} value={player.id}>
                  {player.displayName}
                </option>
              ))}
            </select>
          </div>
        ) : null}

        {wicketType === 'run_out' || wicketType === 'retired_hurt' ? (
          <div className="space-y-1.5">
            <span className="text-xs font-medium text-muted-foreground">Completed Runs</span>
            <div className="flex gap-2">
              {[0, 1, 2, 3].map((r) => (
                <Button
                  key={r}
                  type="button"
                  size="sm"
                  variant={runsBatter === r ? 'default' : 'outline'}
                  onClick={() => setRunsBatter(r)}
                >
                  {r}
                </Button>
              ))}
            </div>
          </div>
        ) : null}

        {availableBatters.length > 0 ? (
          <div className="space-y-1.5">
            <label htmlFor="next-batter" className="text-xs font-medium text-muted-foreground">
              Next Batter
            </label>
            <select
              id="next-batter"
              value={nextBatterSquadId}
              onChange={(e) => setNextBatterSquadId(e.target.value)}
              className="h-10 w-full rounded-md border bg-background px-3 text-sm"
            >
              <option value="">Select later</option>
              {availableBatters.map((player) => (
                <option key={player.id} value={player.id}>
                  {player.displayName}
                </option>
              ))}
            </select>
          </div>
        ) : null}

        <Button type="submit" variant="destructive" className="h-11 w-full" disabled={submitting}>
          {submitting ? 'Recording...' : 'Confirm Wicket'}
        </Button>
      </form>
    </div>
  );
}
