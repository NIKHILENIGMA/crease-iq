'use client';

import { type FormEvent, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  useCreateInviteMutation,
  useCreatePlayerMutation,
  useTeamRosterQuery,
  useUpdateMemberRoleMutation,
} from '@/hooks/use-teams';
import { ApiClientError } from '@/lib/api-client';
import type { TeamRole } from '@/lib/validators/teams';

export function RosterManager({ teamId }: { teamId: string }) {
  const { data, isLoading, isError, error } = useTeamRosterQuery(teamId);
  const createPlayer = useCreatePlayerMutation(teamId);
  const createInvite = useCreateInviteMutation(teamId);
  const updateRole = useUpdateMemberRoleMutation(teamId);

  const [displayName, setDisplayName] = useState('');
  const [jerseyNumber, setJerseyNumber] = useState('');
  const [battingStyle, setBattingStyle] = useState('');
  const [bowlingStyle, setBowlingStyle] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState<string | null>(null);

  async function handleAddPlayer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setActionError(null);
    try {
      await createPlayer.mutateAsync({
        displayName,
        jerseyNumber: jerseyNumber ? Number(jerseyNumber) : undefined,
        battingStyle: battingStyle || undefined,
        bowlingStyle: bowlingStyle || undefined,
      });
      setDisplayName('');
      setJerseyNumber('');
      setBattingStyle('');
      setBowlingStyle('');
    } catch (err) {
      setActionError(err instanceof ApiClientError ? err.message : 'Unable to add player');
    }
  }

  async function handleGenerateInvite(
    type: 'team_join' | 'player_claim',
    playerProfileId?: string,
  ) {
    setActionError(null);
    setCopiedLink(null);
    try {
      const invite = await createInvite.mutateAsync({ type, playerProfileId });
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
        <section className="grid gap-4 lg:grid-cols-2">
          <form
            onSubmit={handleAddPlayer}
            className="space-y-3 rounded-xl border bg-card p-5 shadow-sm"
          >
            <h2 className="text-base font-semibold">Add player profile</h2>
            <input
              type="text"
              required
              minLength={2}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Player full name"
              className="w-full rounded-md border bg-background px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-3 gap-2">
              <input
                type="number"
                min={0}
                max={999}
                value={jerseyNumber}
                onChange={(e) => setJerseyNumber(e.target.value)}
                placeholder="Jersey #"
                className="rounded-md border bg-background px-3 py-2 text-sm"
              />
              <input
                type="text"
                value={battingStyle}
                onChange={(e) => setBattingStyle(e.target.value)}
                placeholder="Bat (RHB)"
                className="rounded-md border bg-background px-3 py-2 text-sm"
              />
              <input
                type="text"
                value={bowlingStyle}
                onChange={(e) => setBowlingStyle(e.target.value)}
                placeholder="Bowl (RAM)"
                className="rounded-md border bg-background px-3 py-2 text-sm"
              />
            </div>
            <Button type="submit" disabled={createPlayer.isPending}>
              {createPlayer.isPending ? 'Adding...' : 'Add player'}
            </Button>
          </form>

          <div className="flex flex-col justify-between rounded-xl border bg-card p-5 shadow-sm">
            <div>
              <h2 className="text-base font-semibold">Team join link</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Share a 7-day invite link so players can join your squad with the default Player
                role.
              </p>
            </div>
            <Button
              variant="outline"
              className="mt-4 w-full sm:w-auto"
              onClick={() => handleGenerateInvite('team_join')}
              disabled={createInvite.isPending}
            >
              {createInvite.isPending ? 'Generating...' : 'Generate 7-day join link'}
            </Button>
          </div>
        </section>
      ) : null}

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Squad Roster ({data.players.length})</h2>
        {data.players.length === 0 ? (
          <div className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
            No players added yet.
          </div>
        ) : (
          <div className="divide-y rounded-xl border bg-card">
            {data.players.map((player) => (
              <div
                key={player.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
              >
                <div>
                  <p className="font-medium">
                    {player.displayName}
                    {player.jerseyNumber !== null ? ` #${player.jerseyNumber}` : ''}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {[player.battingStyle, player.bowlingStyle].filter(Boolean).join(' · ') ||
                      'Style not set'}
                    {' · '}
                    {player.userId ? 'Claimed account' : 'Unclaimed profile'}
                  </p>
                </div>
                {isCoach && !player.userId ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleGenerateInvite('player_claim', player.id)}
                    disabled={createInvite.isPending}
                  >
                    Create claim link
                  </Button>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </section>

      {isCoach ? (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Team Roles & Scorers ({data.members.length})</h2>
          <div className="divide-y rounded-xl border bg-card">
            {data.members.map((member) => (
              <div
                key={member.memberId}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
              >
                <div>
                  <p className="font-medium">{member.name}</p>
                  <p className="text-xs text-muted-foreground">{member.email}</p>
                </div>
                <select
                  aria-label={`Role for ${member.name}`}
                  value={member.role}
                  disabled={updateRole.isPending}
                  onChange={(e) => handleRoleChange(member.memberId, e.target.value as TeamRole)}
                  className="rounded-md border bg-background px-3 py-1.5 text-sm capitalize"
                >
                  <option value="coach">Coach</option>
                  <option value="scorer">Scorer</option>
                  <option value="player">Player</option>
                </select>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
