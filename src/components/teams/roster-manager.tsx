'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Check, Copy, Link2, Mail, RefreshCw, Search, Shield, UserMinus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { TeamMessagingPanel } from '@/components/teams/team-messaging-panel';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  useCreateInviteMutation,
  useTeamRosterQuery,
  useUpdateMemberRoleMutation,
} from '@/hooks/use-teams';
import { ApiClientError, kickTeamMemberRequest } from '@/lib/api-client';
import { useSession } from '@/lib/auth-client';
import type { PlayerProfileDto, TeamMemberDto, TeamRole } from '@/lib/validators/teams';

type SpecialtyFilter = 'all' | 'batsman' | 'bowler' | 'all-rounder' | 'scorer';

function getPlayerSpecialty(player: PlayerProfileDto): string {
  const hasBat = Boolean(player.battingStyle?.trim());
  const hasBowl = Boolean(player.bowlingStyle?.trim());
  if (hasBat && hasBowl) return 'All-Rounder';
  if (hasBat) return 'Batsman';
  if (hasBowl) return 'Bowler';
  return 'Squad Player';
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
}

export function RosterManager({
  teamId,
  messagingOpen = false,
  onMessagingOpenChange,
}: {
  teamId: string;
  messagingOpen?: boolean;
  onMessagingOpenChange?: (open: boolean) => void;
}) {
  const { data: session } = useSession();
  const queryClient = useQueryClient();
  const { data, isLoading, isError, error, refetch } = useTeamRosterQuery(teamId);
  const createInvite = useCreateInviteMutation(teamId);
  const updateRole = useUpdateMemberRoleMutation(teamId);
  const kickMutation = useMutation({
    mutationFn: (memberId: string) => kickTeamMemberRequest(teamId, memberId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['teams', teamId, 'roster'] });
    },
  });

  const [kickTarget, setKickTarget] = useState<{ memberId: string; name: string } | null>(null);
  const [messageTarget, setMessageTarget] = useState<{ userId: string; name: string } | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [inviteUrl, setInviteUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<SpecialtyFilter>('all');

  async function handleGenerateInvite() {
    setActionError(null);
    setCopied(false);
    try {
      const invite = await createInvite.mutateAsync({ type: 'team_join' });
      setInviteUrl(invite.inviteUrl);
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(invite.inviteUrl).catch(() => undefined);
        setCopied(true);
      }
    } catch (err) {
      setActionError(err instanceof ApiClientError ? err.message : 'Unable to create invite link');
    }
  }

  async function handleCopyExisting() {
    if (!inviteUrl || typeof navigator === 'undefined' || !navigator.clipboard) return;
    await navigator.clipboard.writeText(inviteUrl).catch(() => undefined);
    setCopied(true);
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

  const filteredPlayers = useMemo(() => {
    const list = data?.players ?? [];
    return list.filter((player) => {
      const member = player.userId ? membersByUserId.get(player.userId) : undefined;
      const specialty = getPlayerSpecialty(player).toLowerCase();
      const matchesSearch =
        !search.trim() ||
        player.displayName.toLowerCase().includes(search.trim().toLowerCase()) ||
        (member?.email?.toLowerCase().includes(search.trim().toLowerCase()) ?? false) ||
        specialty.includes(search.trim().toLowerCase());

      if (!matchesSearch) return false;
      if (filter === 'all') return true;
      if (filter === 'scorer') return member?.role === 'scorer';
      return specialty === filter;
    });
  }, [data?.players, membersByUserId, search, filter]);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 rounded-xl" />
        <Skeleton className="h-10 rounded-lg" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <Card className="border-destructive/40 bg-destructive/5 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-destructive">
            {error instanceof Error ? error.message : 'Unable to load team roster.'}
          </p>
          <Button variant="outline" size="sm" onClick={() => void refetch()}>
            Retry
          </Button>
        </div>
      </Card>
    );
  }

  const isCoach = data.role === 'coach';

  return (
    <div className="space-y-6">
      {actionError ? (
        <div
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {actionError}
        </div>
      ) : null}

      {isCoach ? (
        <Card>
          <CardContent className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Link2 className="h-4 w-4 text-primary" />
                <h2 className="font-heading text-base font-semibold">Team Join Link</h2>
                <Badge variant="secondary" className="font-mono text-[10px]">
                  7-Day Expiry
                </Badge>
              </div>
              {inviteUrl ? (
                <p className="break-all font-mono text-xs text-muted-foreground">{inviteUrl}</p>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Generate a shareable link so players can join this squad automatically.
                </p>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {inviteUrl ? (
                <Button variant="outline" size="sm" onClick={handleCopyExisting}>
                  {copied ? (
                    <>
                      <Check className="mr-1.5 h-3.5 w-3.5 text-emerald-600" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="mr-1.5 h-3.5 w-3.5" />
                      Copy Link
                    </>
                  )}
                </Button>
              ) : null}
              <Button
                size="sm"
                variant={inviteUrl ? 'outline' : 'default'}
                onClick={handleGenerateInvite}
                disabled={createInvite.isPending}
              >
                <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
                {createInvite.isPending
                  ? 'Generating...'
                  : inviteUrl
                    ? 'Regenerate'
                    : 'Generate Link'}
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search players by name or specialty..."
            className="bg-card pl-9"
          />
        </div>

        <Tabs value={filter} onValueChange={(v) => setFilter(v as SpecialtyFilter)}>
          <TabsList className="flex-wrap">
            <TabsTrigger value="all">All ({data.players.length})</TabsTrigger>
            <TabsTrigger value="batsman">Batters</TabsTrigger>
            <TabsTrigger value="bowler">Bowlers</TabsTrigger>
            <TabsTrigger value="all-rounder">All-Rounders</TabsTrigger>
            <TabsTrigger value="scorer">Scorers</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <Card>
        <CardHeader className="border-b border-border py-4">
          <div className="flex items-center justify-between">
            <CardTitle className="font-heading text-base font-semibold">Squad Members</CardTitle>
            <span className="font-mono text-xs text-muted-foreground">
              {filteredPlayers.length} shown
            </span>
          </div>
        </CardHeader>

        {filteredPlayers.length === 0 ? (
          <CardContent className="p-10 text-center">
            <p className="font-medium text-foreground">No squad members match this filter</p>
            <Button
              variant="outline"
              size="sm"
              className="mt-3"
              onClick={() => {
                setSearch('');
                setFilter('all');
              }}
            >
              Clear Filters
            </Button>
          </CardContent>
        ) : (
          <div className="divide-y divide-border">
            {filteredPlayers.map((player) => {
              const member = player.userId ? membersByUserId.get(player.userId) : undefined;
              const specialty = getPlayerSpecialty(player);
              const isScorer = member?.role === 'scorer';

              return (
                <div
                  key={player.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar className="h-9 w-9 border border-border">
                      <AvatarFallback className="bg-accent font-heading text-xs font-bold text-accent-foreground">
                        {getInitials(player.displayName)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {player.displayName}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {member?.email ?? 'Squad profile'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <Badge variant="secondary" className="text-xs font-medium">
                      {specialty}
                    </Badge>

                    {member?.role === 'coach' ? (
                      <Badge className="gap-1 bg-accent text-accent-foreground">
                        <Shield className="h-3 w-3" />
                        Coach
                      </Badge>
                    ) : member && isCoach ? (
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs text-muted-foreground">Scorer</span>
                        <Switch
                          checked={isScorer}
                          disabled={updateRole.isPending}
                          aria-label={`Scorer permission for ${player.displayName}`}
                          className="data-checked:bg-primary"
                          onCheckedChange={(checked) => {
                            void handleRoleChange(member.memberId, checked ? 'scorer' : 'player');
                          }}
                        />
                      </div>
                    ) : member ? (
                      <Badge variant="outline" className="font-mono text-xs capitalize">
                        {member.role}
                      </Badge>
                    ) : null}

                    {isCoach && member && member.userId !== session?.user?.id ? (
                      <>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-primary"
                          aria-label={`Message ${player.displayName}`}
                          onClick={() => {
                            setMessageTarget({
                              userId: member.userId,
                              name: player.displayName,
                            });
                            onMessagingOpenChange?.(true);
                          }}
                        >
                          <Mail className="h-4 w-4" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-destructive"
                          aria-label={`Remove ${player.displayName} from squad`}
                          disabled={kickMutation.isPending}
                          onClick={() =>
                            setKickTarget({ memberId: member.memberId, name: player.displayName })
                          }
                        >
                          <UserMinus className="h-4 w-4" />
                        </Button>
                      </>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {isCoach ? (
        <TeamMessagingPanel
          teamId={teamId}
          members={data.members}
          open={messagingOpen}
          onOpenChange={(open) => onMessagingOpenChange?.(open)}
          preselectedRecipient={messageTarget}
          onClearPreselected={() => setMessageTarget(null)}
        />
      ) : null}

      <Dialog open={kickTarget !== null} onOpenChange={(open) => !open && setKickTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remove {kickTarget?.name} from squad?</DialogTitle>
            <DialogDescription>
              This immediately revokes their team access. Their past match scorecard stats remain
              preserved, and they can rejoin later using a team invite link.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setKickTarget(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={kickMutation.isPending}
              onClick={async () => {
                if (!kickTarget) return;
                setActionError(null);
                try {
                  await kickMutation.mutateAsync(kickTarget.memberId);
                  setKickTarget(null);
                } catch (err) {
                  setActionError(
                    err instanceof ApiClientError || err instanceof Error
                      ? err.message
                      : 'Failed to remove player',
                  );
                  setKickTarget(null);
                }
              }}
            >
              {kickMutation.isPending ? 'Removing...' : 'Remove Player'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
