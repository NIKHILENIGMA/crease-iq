'use client';

import { Button } from '@/components/ui/button';
import type { ScorerSquadMemberDto } from '@/lib/validators/scoring';

interface BowlerSheetProps {
  open: boolean;
  overCompleted: number;
  previousBowlerId: string;
  bowlingSquad: ScorerSquadMemberDto[];
  onSelect: (bowlerSquadId: string) => void;
}

export function BowlerSheet({
  open,
  overCompleted,
  previousBowlerId,
  bowlingSquad,
  onSelect,
}: BowlerSheetProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Select next bowler"
    >
      <div className="w-full max-w-md space-y-4 rounded-t-2xl border bg-background p-5 shadow-xl sm:rounded-2xl">
        <div className="border-b pb-3">
          <h2 className="text-lg font-semibold">Over {overCompleted} Complete</h2>
          <p className="text-xs text-muted-foreground">
            Select the bowler for Over {overCompleted + 1}
          </p>
        </div>

        <div className="max-h-72 space-y-2 overflow-y-auto">
          {bowlingSquad.map((player) => {
            const isPreviousBowler = player.id === previousBowlerId;
            return (
              <Button
                key={player.id}
                type="button"
                variant="outline"
                disabled={isPreviousBowler}
                onClick={() => onSelect(player.id)}
                className={`h-11 w-full justify-between ${
                  isPreviousBowler ? 'cursor-not-allowed opacity-45' : ''
                }`}
              >
                <span>{player.displayName}</span>
                {isPreviousBowler ? (
                  <span className="text-xs font-normal text-muted-foreground">
                    Bowled last over
                  </span>
                ) : null}
              </Button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
