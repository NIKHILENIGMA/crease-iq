'use client';

import { useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { ScorerSquadMemberDto } from '@/lib/validators/scoring';

interface OpeningPlayersDialogProps {
  open: boolean;
  inningsNumber: number;
  battingTeamName: string;
  bowlingTeamName: string;
  battingSquad: ScorerSquadMemberDto[];
  bowlingSquad: ScorerSquadMemberDto[];
  onConfirm: (selection: { strikerId: string; nonStrikerId: string; bowlerId: string }) => void;
}

function resolvePlayerName(
  squad: ScorerSquadMemberDto[],
  id: string | null,
  placeholder: string,
): string {
  if (!id) return placeholder;
  return squad.find((p) => p.id === id)?.displayName ?? placeholder;
}

export function OpeningPlayersDialog({
  open,
  inningsNumber,
  battingTeamName,
  bowlingTeamName,
  battingSquad,
  bowlingSquad,
  onConfirm,
}: OpeningPlayersDialogProps) {
  const [strikerId, setStrikerId] = useState('');
  const [nonStrikerId, setNonStrikerId] = useState('');
  const [bowlerId, setBowlerId] = useState('');

  const eligibleBowlers = bowlingSquad.filter((p) => Boolean(p.bowlingStyle?.trim()));
  const bowlerOptions = eligibleBowlers.length > 0 ? eligibleBowlers : bowlingSquad;
  const isFallbackAllPlayers = eligibleBowlers.length === 0;

  useEffect(() => {
    if (open) {
      setStrikerId('');
      setNonStrikerId('');
      setBowlerId('');
    }
  }, [open]);

  const isValid =
    Boolean(strikerId) && Boolean(nonStrikerId) && Boolean(bowlerId) && strikerId !== nonStrikerId;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isValid) return;
    onConfirm({ strikerId, nonStrikerId, bowlerId });
  }

  return (
    <Dialog open={open}>
      <DialogContent showCloseButton={false} className="sm:max-w-md">
        <form onSubmit={handleSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Start Innings {inningsNumber}</DialogTitle>
            <DialogDescription>
              Select the opening batsmen and opening bowler before recording the first ball.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 rounded-lg border border-border bg-muted/30 p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Batting Team
              </span>
              <Badge variant="default" className="font-mono text-[10px] uppercase">
                {battingTeamName}
              </Badge>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="opening-striker">Opening Striker *</Label>
              <Select value={strikerId} onValueChange={(v) => v && setStrikerId(v)}>
                <SelectTrigger id="opening-striker" className="w-full bg-background">
                  <SelectValue placeholder="Select opening striker">
                    {(value: string | null) =>
                      resolvePlayerName(battingSquad, value, 'Select opening striker')
                    }
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {battingSquad.map((p) => (
                    <SelectItem key={p.id} value={p.id} disabled={p.id === nonStrikerId}>
                      {p.displayName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="opening-non-striker">Opening Non-Striker *</Label>
              <Select value={nonStrikerId} onValueChange={(v) => v && setNonStrikerId(v)}>
                <SelectTrigger id="opening-non-striker" className="w-full bg-background">
                  <SelectValue placeholder="Select opening non-striker">
                    {(value: string | null) =>
                      resolvePlayerName(battingSquad, value, 'Select opening non-striker')
                    }
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {battingSquad.map((p) => (
                    <SelectItem key={p.id} value={p.id} disabled={p.id === strikerId}>
                      {p.displayName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-3 rounded-lg border border-border bg-muted/30 p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Bowling Team
              </span>
              <Badge variant="secondary" className="font-mono text-[10px] uppercase">
                {bowlingTeamName}
              </Badge>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="opening-bowler">Opening Bowler *</Label>
              <Select value={bowlerId} onValueChange={(v) => v && setBowlerId(v)}>
                <SelectTrigger id="opening-bowler" className="w-full bg-background">
                  <SelectValue placeholder="Select opening bowler">
                    {(value: string | null) =>
                      resolvePlayerName(bowlingSquad, value, 'Select opening bowler')
                    }
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {bowlerOptions.map((p) => {
                    const roleLabel =
                      p.battingStyle?.trim() && p.bowlingStyle?.trim()
                        ? 'All-Rounder'
                        : p.bowlingStyle?.trim()
                          ? 'Bowler'
                          : null;
                    return (
                      <SelectItem key={p.id} value={p.id}>
                        <span>{p.displayName}</span>
                        {roleLabel ? (
                          <span className="ml-auto text-xs text-muted-foreground">{roleLabel}</span>
                        ) : null}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
              {isFallbackAllPlayers ? (
                <p className="text-[11px] text-muted-foreground">
                  No bowlers or all-rounders tagged in this squad — showing all players.
                </p>
              ) : null}
            </div>
          </div>

          <DialogFooter>
            <Button type="submit" className="w-full sm:w-auto" disabled={!isValid}>
              Start Innings {inningsNumber}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
