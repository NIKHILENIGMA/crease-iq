'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button, buttonVariants } from '@/components/ui/button';
import { useCreateMatch } from '@/hooks/use-matches';
import { useTeamRosterQuery } from '@/hooks/use-teams';
import { ApiClientError } from '@/lib/api-client';
import {
  type MatchPhaseInput,
  type MatchType,
  validateContiguousPhases,
} from '@/lib/validators/matches';

const OVERS_PRESETS = [5, 10, 20, 50] as const;

function todayDateString(): string {
  return new Date().toISOString().slice(0, 10);
}

type PhaseDraft = MatchPhaseInput & { id: string };
type PlaceholderDraft = { id: string; name: string };

let nextDraftId = 1;
function makeDraftId(prefix: string): string {
  nextDraftId += 1;
  return `${prefix}-${nextDraftId}`;
}

export function MatchSetupForm({ teamId }: { teamId: string }) {
  const router = useRouter();
  const {
    data: roster,
    isLoading: rosterLoading,
    isError: rosterError,
  } = useTeamRosterQuery(teamId);
  const createMatch = useCreateMatch(teamId);

  const [title, setTitle] = useState('');
  const [matchType, setMatchType] = useState<MatchType>('external');
  const [opponentName, setOpponentName] = useState('');
  const [oversLimit, setOversLimit] = useState<number>(20);
  const [matchDate, setMatchDate] = useState<string>(todayDateString);

  const [useCustomPhases, setUseCustomPhases] = useState(false);
  const [phases, setPhases] = useState<PhaseDraft[]>([
    { id: 'phase-1', name: 'Powerplay', startOver: 1, endOver: 6 },
    { id: 'phase-2', name: 'Middle', startOver: 7, endOver: 15 },
    { id: 'phase-3', name: 'Death', startOver: 16, endOver: 20 },
  ]);

  const [homeSquadIds, setHomeSquadIds] = useState<string[]>([]);
  const [awayPlaceholders, setAwayPlaceholders] = useState<PlaceholderDraft[]>([
    { id: 'away-1', name: 'Opponent Batter 1' },
    { id: 'away-2', name: 'Opponent Batter 2' },
  ]);
  const [squadAIds, setSquadAIds] = useState<string[]>([]);
  const [squadBIds, setSquadBIds] = useState<string[]>([]);

  const [formError, setFormError] = useState<string | null>(null);

  if (rosterLoading) {
    return <div className="h-64 animate-pulse rounded-xl bg-muted" />;
  }

  if (rosterError || !roster) {
    return (
      <div
        role="alert"
        className="rounded-md border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
      >
        Unable to load team roster for match setup.
      </div>
    );
  }

  if (roster.role !== 'coach') {
    return (
      <div
        role="alert"
        className="rounded-md border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
      >
        Only team coaches can configure new matches.
      </div>
    );
  }

  const activePlayers = roster.players.filter((p) => p.isActive);

  function toggleId(current: string[], id: string, setter: (next: string[]) => void) {
    setter(current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  }

  function updatePhase(index: number, patch: Partial<MatchPhaseInput>) {
    setPhases((prev) => prev.map((p, i) => (i === index ? { ...p, ...patch } : p)));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const phaseInputs: MatchPhaseInput[] = phases.map(({ name, startOver, endOver }) => ({
      name,
      startOver,
      endOver,
    }));

    if (useCustomPhases) {
      const phaseErr = validateContiguousPhases(phaseInputs, oversLimit);
      if (phaseErr) {
        setFormError(phaseErr);
        return;
      }
    }

    try {
      const payload =
        matchType === 'external'
          ? {
              title,
              matchType,
              opponentName,
              oversLimit,
              matchDate,
              phases: useCustomPhases ? phaseInputs : undefined,
              homeSquad: homeSquadIds.map((playerProfileId, idx) => ({
                playerProfileId,
                battingOrder: idx + 1,
              })),
              awaySquad: awayPlaceholders
                .map((item) => item.name.trim())
                .filter(Boolean)
                .map((placeholderName, idx) => ({
                  placeholderName,
                  battingOrder: idx + 1,
                })),
            }
          : {
              title,
              matchType,
              oversLimit,
              matchDate,
              phases: useCustomPhases ? phaseInputs : undefined,
              squadA: squadAIds.map((playerProfileId, idx) => ({
                playerProfileId,
                battingOrder: idx + 1,
              })),
              squadB: squadBIds.map((playerProfileId, idx) => ({
                playerProfileId,
                battingOrder: idx + 1,
              })),
            };

      await createMatch.mutateAsync(payload);
      router.push(`/teams/${teamId}/matches`);
    } catch (err) {
      if (err instanceof ApiClientError) {
        const firstDetail = err.details?.[0]?.message;
        setFormError(firstDetail ? `${err.message}: ${firstDetail}` : err.message);
      } else {
        setFormError('Unable to create match. Please check your inputs.');
      }
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {formError ? (
        <div
          role="alert"
          className="rounded-md border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {formError}
        </div>
      ) : null}

      <section className="space-y-4 rounded-xl border bg-card p-5 shadow-sm">
        <h2 className="text-base font-semibold">1. Match Details</h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="match-title" className="block text-sm font-medium">
              Match title
            </label>
            <input
              id="match-title"
              type="text"
              required
              minLength={2}
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Sunday League vs Tigers"
              className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="match-date" className="block text-sm font-medium">
              Match date
            </label>
            <input
              id="match-date"
              type="date"
              required
              value={matchDate}
              onChange={(e) => setMatchDate(e.target.value)}
              className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <span className="block text-sm font-medium">Match mode</span>
            <div className="mt-1 flex gap-2">
              <Button
                type="button"
                size="sm"
                variant={matchType === 'external' ? 'default' : 'outline'}
                onClick={() => setMatchType('external')}
              >
                External Opponent
              </Button>
              <Button
                type="button"
                size="sm"
                variant={matchType === 'intra_squad' ? 'default' : 'outline'}
                onClick={() => setMatchType('intra_squad')}
              >
                Intra-Squad Practice
              </Button>
            </div>
          </div>

          {matchType === 'external' ? (
            <div>
              <label htmlFor="opponent-name" className="block text-sm font-medium">
                Opponent name
              </label>
              <input
                id="opponent-name"
                type="text"
                required
                minLength={2}
                maxLength={80}
                value={opponentName}
                onChange={(e) => setOpponentName(e.target.value)}
                placeholder="City Tigers"
                className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm"
              />
            </div>
          ) : null}
        </div>

        <div>
          <label htmlFor="overs-limit" className="block text-sm font-medium">
            Overs per innings
          </label>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            {OVERS_PRESETS.map((preset) => (
              <Button
                key={preset}
                type="button"
                size="sm"
                variant={oversLimit === preset ? 'default' : 'outline'}
                onClick={() => setOversLimit(preset)}
              >
                {preset} ov
              </Button>
            ))}
            <input
              id="overs-limit"
              type="number"
              min={1}
              max={100}
              value={oversLimit}
              onChange={(e) => setOversLimit(Math.max(1, Number(e.target.value) || 1))}
              className="w-24 rounded-md border bg-background px-3 py-1.5 text-sm"
            />
          </div>
        </div>
      </section>

      <section className="space-y-4 rounded-xl border bg-card p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold">2. Over Phases</h2>
            <p className="text-xs text-muted-foreground">
              Defaults to a single 1–{oversLimit} over phase unless customized.
            </p>
          </div>
          <label className="flex items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              checked={useCustomPhases}
              onChange={(e) => setUseCustomPhases(e.target.checked)}
            />
            Customize phases
          </label>
        </div>

        {useCustomPhases ? (
          <div className="space-y-2">
            {phases.map((phase, idx) => (
              <div key={phase.id} className="grid grid-cols-12 items-center gap-2">
                <input
                  type="text"
                  value={phase.name}
                  onChange={(e) => updatePhase(idx, { name: e.target.value })}
                  placeholder="Phase name"
                  className="col-span-5 rounded-md border bg-background px-2.5 py-1.5 text-sm"
                />
                <input
                  type="number"
                  min={1}
                  max={oversLimit}
                  value={phase.startOver}
                  onChange={(e) => updatePhase(idx, { startOver: Number(e.target.value) || 1 })}
                  className="col-span-3 rounded-md border bg-background px-2.5 py-1.5 text-sm"
                />
                <input
                  type="number"
                  min={1}
                  max={oversLimit}
                  value={phase.endOver}
                  onChange={(e) => updatePhase(idx, { endOver: Number(e.target.value) || 1 })}
                  className="col-span-3 rounded-md border bg-background px-2.5 py-1.5 text-sm"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  disabled={phases.length <= 1}
                  onClick={() => setPhases((prev) => prev.filter((_, i) => i !== idx))}
                  className="col-span-1 px-1"
                >
                  ×
                </Button>
              </div>
            ))}
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                const lastEnd = phases[phases.length - 1]?.endOver ?? 0;
                const nextStart = Math.min(oversLimit, lastEnd + 1);
                setPhases((prev) => [
                  ...prev,
                  {
                    id: makeDraftId('phase'),
                    name: `Phase ${prev.length + 1}`,
                    startOver: nextStart,
                    endOver: oversLimit,
                  },
                ]);
              }}
            >
              Add phase
            </Button>
          </div>
        ) : null}
      </section>

      <section className="space-y-4 rounded-xl border bg-card p-5 shadow-sm">
        <h2 className="text-base font-semibold">3. Playing Squads (min 2 per side)</h2>

        {activePlayers.length < 2 ? (
          <div className="rounded-md border border-dashed p-4 text-sm text-muted-foreground">
            Your team needs at least 2 active players on the roster before creating a match.{' '}
            <Link
              href={`/teams/${teamId}/roster`}
              className="font-medium text-primary hover:underline"
            >
              Manage roster
            </Link>
          </div>
        ) : matchType === 'external' ? (
          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <p className="mb-2 text-sm font-medium">
                Home Squad ({homeSquadIds.length} selected)
              </p>
              <div className="max-h-56 space-y-1.5 overflow-y-auto rounded-md border p-2.5">
                {activePlayers.map((player) => (
                  <label key={player.id} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={homeSquadIds.includes(player.id)}
                      onChange={() => toggleId(homeSquadIds, player.id, setHomeSquadIds)}
                    />
                    <span>{player.displayName}</span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-2 text-sm font-medium">
                Away Placeholders ({awayPlaceholders.filter((item) => item.name.trim()).length})
              </p>
              <div className="space-y-2">
                {awayPlaceholders.map((item, idx) => (
                  <div key={item.id} className="flex gap-2">
                    <input
                      type="text"
                      value={item.name}
                      onChange={(e) =>
                        setAwayPlaceholders((prev) =>
                          prev.map((entry, i) =>
                            i === idx ? { ...entry, name: e.target.value } : entry,
                          ),
                        )
                      }
                      placeholder={`Opponent Player ${idx + 1}`}
                      className="w-full rounded-md border bg-background px-2.5 py-1.5 text-sm"
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={awayPlaceholders.length <= 2}
                      onClick={() =>
                        setAwayPlaceholders((prev) => prev.filter((_, i) => i !== idx))
                      }
                    >
                      ×
                    </Button>
                  </div>
                ))}
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setAwayPlaceholders((prev) => [
                      ...prev,
                      { id: makeDraftId('away'), name: `Opponent Batter ${prev.length + 1}` },
                    ])
                  }
                >
                  Add opponent player
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <p className="mb-2 text-sm font-medium">Squad A ({squadAIds.length} selected)</p>
              <div className="max-h-56 space-y-1.5 overflow-y-auto rounded-md border p-2.5">
                {activePlayers.map((player) => {
                  const inB = squadBIds.includes(player.id);
                  return (
                    <label
                      key={player.id}
                      className={`flex items-center gap-2 text-sm ${inB ? 'opacity-40' : ''}`}
                    >
                      <input
                        type="checkbox"
                        disabled={inB}
                        checked={squadAIds.includes(player.id)}
                        onChange={() => toggleId(squadAIds, player.id, setSquadAIds)}
                      />
                      <span>{player.displayName}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="mb-2 text-sm font-medium">Squad B ({squadBIds.length} selected)</p>
              <div className="max-h-56 space-y-1.5 overflow-y-auto rounded-md border p-2.5">
                {activePlayers.map((player) => {
                  const inA = squadAIds.includes(player.id);
                  return (
                    <label
                      key={player.id}
                      className={`flex items-center gap-2 text-sm ${inA ? 'opacity-40' : ''}`}
                    >
                      <input
                        type="checkbox"
                        disabled={inA}
                        checked={squadBIds.includes(player.id)}
                        onChange={() => toggleId(squadBIds, player.id, setSquadBIds)}
                      />
                      <span>{player.displayName}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </section>

      <div className="flex flex-wrap items-center justify-end gap-3">
        <Link href={`/teams/${teamId}/matches`} className={buttonVariants({ variant: 'outline' })}>
          Cancel
        </Link>
        <Button type="submit" disabled={createMatch.isPending || activePlayers.length < 2}>
          {createMatch.isPending ? 'Creating match...' : 'Create match'}
        </Button>
      </div>
    </form>
  );
}
