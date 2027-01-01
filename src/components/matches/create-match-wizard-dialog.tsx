'use client';

import { Check, Pencil, Plus, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { DatePicker } from '@/components/ui/date-picker';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useCreateMatch } from '@/hooks/use-matches';
import { useTeamRosterQuery, useTeamsQuery } from '@/hooks/use-teams';
import { ApiClientError } from '@/lib/api-client';
import { cn } from '@/lib/utils';
import type { MatchType } from '@/lib/validators/matches';
import type { PlayerProfileDto } from '@/lib/validators/teams';

const OVERS_PRESETS = [5, 10, 20] as const;

type SpecialtyFilter = 'all' | 'batsman' | 'bowler' | 'all-rounder';

function todayDateString(): string {
  return new Date().toISOString().slice(0, 10);
}

function getPlayerSpecialty(player: PlayerProfileDto): string {
  const hasBat = Boolean(player.battingStyle?.trim());
  const hasBowl = Boolean(player.bowlingStyle?.trim());
  if (hasBat && hasBowl) return 'All-Rounder';
  if (hasBat) return 'Batsman';
  if (hasBowl) return 'Bowler';
  return 'Player';
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
}

export function CreateMatchWizardDialog({
  teamId,
  triggerLabel = 'Create Match',
}: {
  teamId: string;
  triggerLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<1 | 2 | 3>(1);

  const { data: roster } = useTeamRosterQuery(teamId);
  const { data: teams } = useTeamsQuery();
  const team = teams?.find((t) => t.teamId === teamId);
  const createMatch = useCreateMatch(teamId);

  const venueOptions = useMemo(() => team?.venues ?? [], [team?.venues]);

  // Step 1: Match Details
  const [matchType, setMatchType] = useState<MatchType>('external');
  const [opponentName, setOpponentName] = useState('');
  const [venuePreset, setVenuePreset] = useState(venueOptions[0] ?? '');
  const [customVenueMode, setCustomVenueMode] = useState(false);
  const [customVenue, setCustomVenue] = useState('');
  const [matchDate, setMatchDate] = useState(todayDateString);
  const [matchTime, setMatchTime] = useState('16:00');

  // Step 2: Overs & Player Limit (No Phase Selection)
  const [oversLimit, setOversLimit] = useState<number>(20);
  const [customOversMode, setCustomOversMode] = useState(false);
  const [playerLimit, setPlayerLimit] = useState<number>(11);

  // Step 3: Playing Squad
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [squadSearch, setSquadSearch] = useState('');
  const [specialtyFilter, setSpecialtyFilter] = useState<SpecialtyFilter>('all');

  const [formError, setFormError] = useState<string | null>(null);

  const activePlayers = useMemo(
    () => (roster?.players ?? []).filter((p) => p.isActive),
    [roster?.players],
  );

  const filteredPlayers = useMemo(() => {
    return activePlayers.filter((player) => {
      const spec = getPlayerSpecialty(player).toLowerCase();
      const matchesSearch =
        !squadSearch.trim() ||
        player.displayName.toLowerCase().includes(squadSearch.trim().toLowerCase());
      if (!matchesSearch) return false;
      if (specialtyFilter === 'all') return true;
      return spec === specialtyFilter;
    });
  }, [activePlayers, squadSearch, specialtyFilter]);

  const allSelected =
    activePlayers.length > 0 && activePlayers.every((p) => selectedIds.includes(p.id));

  function resetWizard() {
    setStep(1);
    setMatchType('external');
    setOpponentName('');
    setVenuePreset(venueOptions[0] ?? '');
    setCustomVenueMode(false);
    setCustomVenue('');
    setMatchDate(todayDateString());
    setMatchTime('16:00');
    setOversLimit(20);
    setCustomOversMode(false);
    setPlayerLimit(11);
    setSelectedIds([]);
    setSquadSearch('');
    setSpecialtyFilter('all');
    setFormError(null);
  }

  function handleNextFromStep1() {
    setFormError(null);
    if (matchType === 'external' && opponentName.trim().length < 2) {
      setFormError('Please enter the opponent team name.');
      return;
    }
    if (!matchDate) {
      setFormError('Please select a match date.');
      return;
    }
    setStep(2);
  }

  function handleNextFromStep2() {
    setFormError(null);
    if (!Number.isInteger(oversLimit) || oversLimit < 1 || oversLimit > 100) {
      setFormError('Overs per side must be between 1 and 100.');
      return;
    }
    if (!Number.isInteger(playerLimit) || playerLimit < 2 || playerLimit > 22) {
      setFormError('Players per side must be between 2 and 22.');
      return;
    }
    setStep(3);
  }

  function togglePlayer(playerId: string) {
    setSelectedIds((prev) =>
      prev.includes(playerId) ? prev.filter((id) => id !== playerId) : [...prev, playerId],
    );
  }

  function toggleSelectAll() {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(activePlayers.map((p) => p.id));
    }
  }

  async function handleCreateMatch() {
    setFormError(null);
    const minRequired = matchType === 'intra_squad' ? 4 : 2;
    if (selectedIds.length < minRequired) {
      setFormError(
        matchType === 'intra_squad'
          ? 'Select at least 4 players for an intra-squad practice match.'
          : 'Select at least 2 players for the playing squad.',
      );
      return;
    }

    const activeVenue = (customVenueMode ? customVenue : venuePreset).trim();
    const baseTitle =
      matchType === 'external' ? `vs ${opponentName.trim()}` : 'Intra-Squad Practice';
    const fullTitle = activeVenue ? `${baseTitle} (${activeVenue})` : baseTitle;

    try {
      const payload =
        matchType === 'external'
          ? {
              title: fullTitle.slice(0, 120),
              matchType: 'external' as const,
              opponentName: opponentName.trim(),
              oversLimit,
              matchDate,
              homeSquad: selectedIds.map((playerProfileId, idx) => ({
                playerProfileId,
                battingOrder: idx + 1,
              })),
              awaySquad: Array.from({ length: Math.max(2, playerLimit) }, (_, idx) => ({
                placeholderName: `${opponentName.trim()} Player ${idx + 1}`,
                battingOrder: idx + 1,
              })),
            }
          : {
              title: fullTitle.slice(0, 120),
              matchType: 'intra_squad' as const,
              oversLimit,
              matchDate,
              squadA: selectedIds
                .filter((_, idx) => idx % 2 === 0)
                .map((playerProfileId, idx) => ({
                  playerProfileId,
                  battingOrder: idx + 1,
                })),
              squadB: selectedIds
                .filter((_, idx) => idx % 2 === 1)
                .map((playerProfileId, idx) => ({
                  playerProfileId,
                  battingOrder: idx + 1,
                })),
            };

      await createMatch.mutateAsync(payload);
      setOpen(false);
      resetWizard();
    } catch (err) {
      setFormError(err instanceof ApiClientError ? err.message : 'Unable to create match');
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (!nextOpen) resetWizard();
      }}
    >
      <DialogTrigger render={<Button className="gap-1.5" />}>
        <Plus className="h-4 w-4" />
        <span>{triggerLabel}</span>
      </DialogTrigger>

      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl">Create New Match</DialogTitle>
          <DialogDescription>
            Configure match details, overs, and playing squad in 3 quick steps.
          </DialogDescription>
        </DialogHeader>

        <ol className="grid grid-cols-3 gap-2 rounded-lg border border-border bg-background p-1.5">
          {[
            { num: 1 as const, label: '1. Match Details' },
            { num: 2 as const, label: '2. Overs & Players' },
            { num: 3 as const, label: '3. Playing Squad' },
          ].map((item) => {
            const isActive = step === item.num;
            const isDone = step > item.num;
            return (
              <li
                key={item.num}
                className={cn(
                  'flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-center text-xs font-medium transition-colors',
                  isActive
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : isDone
                      ? 'bg-accent text-accent-foreground'
                      : 'text-muted-foreground',
                )}
              >
                {isDone ? <Check className="h-3 w-3 shrink-0" /> : null}
                <span className="truncate">{item.label}</span>
              </li>
            );
          })}
        </ol>

        {formError ? (
          <div
            role="alert"
            className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive"
          >
            {formError}
          </div>
        ) : null}

        {step === 1 ? (
          <div className="space-y-4 py-1">
            <div className="space-y-1.5">
              <Label>Match Mode</Label>
              <Tabs
                value={matchType}
                onValueChange={(v) => setMatchType(v as MatchType)}
                className="w-full"
              >
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="external">External Opponent</TabsTrigger>
                  <TabsTrigger value="intra_squad">Intra-Squad Practice</TabsTrigger>
                </TabsList>
              </Tabs>
            </div>

            {matchType === 'external' ? (
              <div className="space-y-1.5">
                <Label htmlFor="wizard-opponent">Opponent Team Name</Label>
                <Input
                  id="wizard-opponent"
                  value={opponentName}
                  onChange={(e) => setOpponentName(e.target.value)}
                  placeholder="e.g., Royal Challengers XI"
                />
              </div>
            ) : null}

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="wizard-venue">Venue</Label>
                {venueOptions.length > 0 ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-6 gap-1 px-2 text-xs text-primary"
                    onClick={() => setCustomVenueMode((prev) => !prev)}
                  >
                    <Pencil className="h-3 w-3" />
                    <span>{customVenueMode ? 'Choose saved' : 'Edit'}</span>
                  </Button>
                ) : null}
              </div>
              {customVenueMode || venueOptions.length === 0 ? (
                <div className="space-y-1">
                  <Input
                    id="wizard-venue"
                    value={customVenue}
                    onChange={(e) => setCustomVenue(e.target.value)}
                    placeholder="Enter ground or venue..."
                  />
                  {venueOptions.length === 0 ? (
                    <p className="text-[11px] text-muted-foreground">
                      No saved venues yet — add venues in Team Settings to pick from a list.
                    </p>
                  ) : null}
                </div>
              ) : (
                <Select value={venuePreset} onValueChange={(v) => v && setVenuePreset(v)}>
                  <SelectTrigger id="wizard-venue" className="w-full">
                    <SelectValue placeholder="Select saved venue" />
                  </SelectTrigger>
                  <SelectContent>
                    {venueOptions.map((venue) => (
                      <SelectItem key={venue} value={venue}>
                        {venue}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="wizard-date">Match Date</Label>
                <DatePicker
                  id="wizard-date"
                  value={matchDate}
                  onChange={setMatchDate}
                  placeholder="Select match date"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="wizard-time">Start Time</Label>
                <Input
                  id="wizard-time"
                  type="time"
                  value={matchTime}
                  onChange={(e) => setMatchTime(e.target.value)}
                />
              </div>
            </div>
          </div>
        ) : null}

        {step === 2 ? (
          <div className="space-y-5 py-1">
            <div className="space-y-2">
              <Label>Overs per Side</Label>
              <div className="grid grid-cols-4 gap-2">
                {OVERS_PRESETS.map((preset) => {
                  const active = !customOversMode && oversLimit === preset;
                  return (
                    <Button
                      key={preset}
                      type="button"
                      variant={active ? 'default' : 'outline'}
                      className="font-mono"
                      onClick={() => {
                        setCustomOversMode(false);
                        setOversLimit(preset);
                      }}
                    >
                      {preset} Ov
                    </Button>
                  );
                })}
                <Button
                  type="button"
                  variant={customOversMode ? 'default' : 'outline'}
                  onClick={() => setCustomOversMode(true)}
                >
                  Custom
                </Button>
              </div>

              {customOversMode ? (
                <div className="pt-1">
                  <Input
                    type="number"
                    min={1}
                    max={100}
                    value={oversLimit}
                    onChange={(e) => setOversLimit(Number(e.target.value))}
                    placeholder="Enter overs per side..."
                    className="font-mono"
                  />
                </div>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="wizard-player-limit">Players per Side</Label>
              <Input
                id="wizard-player-limit"
                type="number"
                min={2}
                max={22}
                value={playerLimit}
                onChange={(e) => setPlayerLimit(Number(e.target.value))}
                className="font-mono"
              />
              <p className="text-xs text-muted-foreground">
                Standard cricket is 11 players per side (supports flexible 2–22).
              </p>
            </div>
          </div>
        ) : null}

        {step === 3 ? (
          <div className="space-y-3 py-1">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={squadSearch}
                  onChange={(e) => setSquadSearch(e.target.value)}
                  placeholder="Search player by name..."
                  className="pl-9"
                />
              </div>
              <Badge variant="secondary" className="w-fit font-mono text-xs">
                {selectedIds.length} / {activePlayers.length} selected
              </Badge>
            </div>

            <Tabs
              value={specialtyFilter}
              onValueChange={(v) => setSpecialtyFilter(v as SpecialtyFilter)}
            >
              <TabsList className="w-full justify-start overflow-x-auto">
                <TabsTrigger value="all">All</TabsTrigger>
                <TabsTrigger value="batsman">Batsman</TabsTrigger>
                <TabsTrigger value="bowler">Bowler</TabsTrigger>
                <TabsTrigger value="all-rounder">All-Rounder</TabsTrigger>
              </TabsList>
            </Tabs>

            <div className="rounded-lg border border-border bg-card">
              <button
                type="button"
                onClick={toggleSelectAll}
                className="flex w-full items-center justify-between border-b border-border bg-background px-3.5 py-2.5 text-left text-xs font-semibold hover:bg-secondary/60"
              >
                <span className="flex items-center gap-2.5">
                  <Checkbox checked={allSelected} aria-label="Select all squad" />
                  <span>Select All Squad</span>
                </span>
                <span className="font-mono text-muted-foreground">
                  {activePlayers.length} players
                </span>
              </button>

              <div className="max-h-60 divide-y divide-border overflow-y-auto">
                {filteredPlayers.length === 0 ? (
                  <p className="p-6 text-center text-xs text-muted-foreground">
                    No players match your filter.
                  </p>
                ) : (
                  filteredPlayers.map((player) => {
                    const checked = selectedIds.includes(player.id);
                    const specialty = getPlayerSpecialty(player);
                    return (
                      <button
                        key={player.id}
                        type="button"
                        onClick={() => togglePlayer(player.id)}
                        className={cn(
                          'flex w-full items-center justify-between px-3.5 py-2.5 text-left transition-colors hover:bg-secondary/60',
                          checked && 'bg-accent/40',
                        )}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <Checkbox checked={checked} aria-label={player.displayName} />
                          <Avatar className="h-7 w-7 border border-border">
                            <AvatarFallback className="bg-accent font-heading text-[10px] font-bold text-accent-foreground">
                              {getInitials(player.displayName)}
                            </AvatarFallback>
                          </Avatar>
                          <span className="truncate text-sm font-medium text-foreground">
                            {player.displayName}
                          </span>
                        </div>
                        <Badge variant="secondary" className="shrink-0 text-[11px]">
                          {specialty}
                        </Badge>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        ) : null}

        <DialogFooter className="flex-row justify-between gap-2 border-t border-border pt-4 sm:justify-between">
          <div>
            {step > 1 ? (
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setFormError(null);
                  setStep((prev) => (prev === 3 ? 2 : 1));
                }}
              >
                ← Back
              </Button>
            ) : null}
          </div>

          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            {step === 1 ? (
              <Button type="button" onClick={handleNextFromStep1}>
                Next: Overs &amp; Players →
              </Button>
            ) : step === 2 ? (
              <Button type="button" onClick={handleNextFromStep2}>
                Next: Playing Squad →
              </Button>
            ) : (
              <Button
                type="button"
                disabled={createMatch.isPending}
                onClick={() => void handleCreateMatch()}
              >
                {createMatch.isPending ? 'Creating...' : 'Create Match'}
              </Button>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
