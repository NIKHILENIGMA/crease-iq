'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import type {
  ExtraType,
  ScorerDeliveryDto,
  ScorerSquadMemberDto,
  UpdateLastDeliveryInput,
  WicketType,
} from '@/lib/validators/scoring';

interface LastDeliveryEditorProps {
  open: boolean;
  onClose: () => void;
  delivery: ScorerDeliveryDto;
  battingSquad: ScorerSquadMemberDto[];
  bowlingSquad: ScorerSquadMemberDto[];
  onSave: (input: UpdateLastDeliveryInput) => Promise<void>;
}

const EXTRA_TYPES: ExtraType[] = ['none', 'wide', 'no_ball', 'bye', 'leg_bye'];
const WICKET_TYPES: WicketType[] = [
  'none',
  'bowled',
  'caught',
  'lbw',
  'run_out',
  'stumped',
  'hit_wicket',
  'retired_hurt',
];

export function LastDeliveryEditor({
  open,
  onClose,
  delivery,
  battingSquad,
  bowlingSquad,
  onSave,
}: LastDeliveryEditorProps) {
  const [runsBatter, setRunsBatter] = useState(delivery.runsBatter);
  const [runsExtras, setRunsExtras] = useState(delivery.runsExtras);
  const [extraType, setExtraType] = useState<ExtraType>(delivery.extraType);
  const [wicketType, setWicketType] = useState<WicketType>(delivery.wicketType);
  const [dismissedSquadId, setDismissedSquadId] = useState<string>(
    delivery.dismissedSquadId ?? delivery.strikerSquadId,
  );
  const [fielderSquadId, setFielderSquadId] = useState<string>(delivery.fielderSquadId ?? '');
  const [bowlerSquadId, setBowlerSquadId] = useState<string>(delivery.bowlerSquadId);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await onSave({
        strikerSquadId: delivery.strikerSquadId,
        nonStrikerSquadId: delivery.nonStrikerSquadId,
        bowlerSquadId,
        runsBatter,
        runsExtras,
        extraType,
        wicketType,
        dismissedSquadId: wicketType === 'none' ? null : dismissedSquadId,
        fielderSquadId:
          wicketType === 'caught' || wicketType === 'run_out' || wicketType === 'stumped'
            ? fielderSquadId || null
            : null,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update last delivery');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Edit last delivery"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md space-y-4 rounded-t-2xl border bg-background p-5 shadow-xl sm:rounded-2xl"
      >
        <div className="flex items-center justify-between border-b pb-3">
          <h2 className="text-base font-semibold">
            Coach Edit: Over {delivery.overNumber}.{delivery.ballInOver}
          </h2>
          <Button type="button" variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </Button>
        </div>

        {error ? (
          <div
            role="alert"
            className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive"
          >
            {error}
          </div>
        ) : null}

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label htmlFor="edit-runs-batter" className="text-xs font-medium text-muted-foreground">
              Batter Runs
            </label>
            <input
              id="edit-runs-batter"
              type="number"
              min={0}
              max={6}
              value={runsBatter}
              onChange={(e) => setRunsBatter(Number(e.target.value))}
              className="h-9 w-full rounded-md border bg-background px-3 text-sm"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="edit-runs-extras" className="text-xs font-medium text-muted-foreground">
              Extra Runs
            </label>
            <input
              id="edit-runs-extras"
              type="number"
              min={0}
              max={6}
              value={runsExtras}
              onChange={(e) => setRunsExtras(Number(e.target.value))}
              className="h-9 w-full rounded-md border bg-background px-3 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label htmlFor="edit-extra-type" className="text-xs font-medium text-muted-foreground">
              Extra Type
            </label>
            <select
              id="edit-extra-type"
              value={extraType}
              onChange={(e) => setExtraType(e.target.value as ExtraType)}
              className="h-9 w-full rounded-md border bg-background px-2 text-sm"
            >
              {EXTRA_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label htmlFor="edit-wicket-type" className="text-xs font-medium text-muted-foreground">
              Wicket Type
            </label>
            <select
              id="edit-wicket-type"
              value={wicketType}
              onChange={(e) => setWicketType(e.target.value as WicketType)}
              className="h-9 w-full rounded-md border bg-background px-2 text-sm"
            >
              {WICKET_TYPES.map((w) => (
                <option key={w} value={w}>
                  {w}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-1">
          <label htmlFor="edit-bowler" className="text-xs font-medium text-muted-foreground">
            Bowler
          </label>
          <select
            id="edit-bowler"
            value={bowlerSquadId}
            onChange={(e) => setBowlerSquadId(e.target.value)}
            className="h-9 w-full rounded-md border bg-background px-2 text-sm"
          >
            {bowlingSquad.map((p) => (
              <option key={p.id} value={p.id}>
                {p.displayName}
              </option>
            ))}
          </select>
        </div>

        {wicketType !== 'none' ? (
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="edit-dismissed" className="text-xs font-medium text-muted-foreground">
                Dismissed
              </label>
              <select
                id="edit-dismissed"
                value={dismissedSquadId}
                onChange={(e) => setDismissedSquadId(e.target.value)}
                className="h-9 w-full rounded-md border bg-background px-2 text-sm"
              >
                {battingSquad
                  .filter(
                    (p) => p.id === delivery.strikerSquadId || p.id === delivery.nonStrikerSquadId,
                  )
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.displayName}
                    </option>
                  ))}
              </select>
            </div>
            <div className="space-y-1">
              <label htmlFor="edit-fielder" className="text-xs font-medium text-muted-foreground">
                Fielder
              </label>
              <select
                id="edit-fielder"
                value={fielderSquadId}
                onChange={(e) => setFielderSquadId(e.target.value)}
                className="h-9 w-full rounded-md border bg-background px-2 text-sm"
              >
                <option value="">None</option>
                {bowlingSquad.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.displayName}
                  </option>
                ))}
              </select>
            </div>
          </div>
        ) : null}

        <Button type="submit" className="h-10 w-full" disabled={saving}>
          {saving ? 'Saving...' : 'Save Correction'}
        </Button>
      </form>
    </div>
  );
}
