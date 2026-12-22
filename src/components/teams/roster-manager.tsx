'use client';

import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  useCreateInviteMutation,
  useTeamRosterQuery,
  useUpdateMemberRoleMutation,
} from '@/hooks/use-teams';
import { ApiClientError } from '@/lib/api-client';
import type { PlayerProfileDto, TeamMemberDto, TeamRole } from '@/lib/validators/teams';

function getPlayerSpecialty(player: PlayerProfileDto): string {
  const hasBat = Boolean(player.battingStyle?.trim());
  const hasBowl = Boolean(player.bowlingStyle?.trim());
  if (hasBat && hasBowl) return 'All-rounder';
  if (hasBat) return 'Batsman';
  if (hasBowl) return 'Bowler';
  return 'Player';
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
}

export function RosterManager({ teamId }: { teamId: string }) {
  const { data, isLoading, isError, error } = useTeamRosterQuery(teamId);
  const createInvite = useCreateInviteMutation(teamId);
  const updateRole = useUpdateMemberRoleMutation(teamId);

  const [actionError, setActionError] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState<string | null>(null);

  async function handleGenerateInvite() {
    setActionError(null);
    setCopiedLink(null);
    try {
      const invite = await createInvite.mutateAsync({ type: 'team_join' });
      setCopiedLink(invite.inviteUrl);
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(invite.inviteUrl).catch(() => undefined);
      }
    } catch (err) {
      setActionError(err instanceof ApiClientError ? err.message : 'Unable to create invite link');
    }
  }

  async function handleRoleChange(memberId: string, role: TeamRole) {
    setActionError(null);
    try {
      await updateRole.mutateAsync({ memberId, role });
    } catch (err) {
      setActionError(err instanceof ApiClientError ? err.message : 'Unable to update member role');
    }
  }

  const membersByUserId = useMemo(() => {
    const map = new Map<string, TeamMemberDto>();
    for (const member of data?.members ?? []) {
      map.set(member.userId, member);
    }
    return map;
  }, [data?.members]);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-28 animate-pulse rounded-xl bg-muted" />
        <div className="h-44 animate-pulse rounded-xl bg-muted" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div
        role="alert"
        className="rounded-md border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
      >
        {error instanceof Error ? error.message : 'Unable to load team roster.'}
      </div>
    );
  }

  const isCoach = data.role === 'coach';

  return (
    <div className="space-y-6">
      {actionError ? (
        <div
          role="alert"
          className="rounded-md border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {actionError}
        </div>
      ) : null}

      {copiedLink ? (
        <div className="rounded-md border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm">
          <p className="font-medium text-emerald-700 dark:text-emerald-300">
            Invite link ready (valid for 7 days):
          </p>
          <p className="mt-1 break-all font-mono text-xs">{copiedLink}</p>
        </div>
      ) : null}

      {isCoach ? (
        <section className="flex flex-col justify-between gap-4 rounded-xl border bg-card p-5 shadow-sm sm:flex-row sm:items-center">
          <div>
            <h2 className="text-base font-semibold">Invite players to this team</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Share a 7-day join link so players can sign up and join your squad automatically.
            </p>
          </div>
          <Button
            variant="outline"
            className="w-full shrink-0 sm:w-auto"
            onClick={handleGenerateInvite}
            disabled={createInvite.isPending}
          >
            {createInvite.isPending ? 'Generating...' : 'Generate 7-day join link'}
          </Button>
        </section>
      ) : null}

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Squad Roster ({data.players.length})</h2>
        {data.players.length === 0 ? (
          <div className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
            No squad members yet. Share a team join link above to invite players.
          </div>
        ) : (
          <div className="divide-y rounded-xl border bg-card">
            {data.players.map((player) => {
              const member = player.userId ? membersByUserId.get(player.userId) : undefined;
              const email = member?.email ?? player.email;
              const specialty = getPlayerSpecialty(player);

              return (
                <div
                  key={player.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {player.imageUrl ? (
                      <img
                        src={player.imageUrl}
                        alt={player.displayName}
                        className="h-10 w-10 shrink-0 rounded-full object-cover"
                      />
                    ) : (
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold text-muted-foreground">
                        {getInitials(player.displayName)}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate font-medium">
                          {player.displayName}
                          {player.jerseyNumber !== null ? ` #${player.jerseyNumber}` : ''}
                        </p>
                        <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                          {specialty}
                        </span>
                      </div>
                      <p className="truncate text-xs text-muted-foreground">
                        {email ?? 'No email linked'}
                      </p>
                    </div>
                  </div>

                  {isCoach && member ? (
                    member.role === 'coach' ? (
                      <span className="rounded-full bg-primary/15 px-2.5 py-1 text-xs font-medium text-primary">
                        Coach
                      </span>
                    ) : (
                      <select
                        aria-label={`Role for ${player.displayName}`}
                        value={member.role}
                        disabled={updateRole.isPending}
                        onChange={(e) =>
                          handleRoleChange(member.memberId, e.target.value as TeamRole)
                        }
                        className="rounded-md border bg-background px-3 py-1.5 text-sm capitalize"
                      >
                        <option value="coach">Coach</option>
                        <option value="scorer">Scorer</option>
                        <option value="player">Player</option>
                      </select>
                    )
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
