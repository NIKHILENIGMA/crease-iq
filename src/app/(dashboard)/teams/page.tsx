'use client';

import {
  ArrowRight,
  BarChart3,
  MoreHorizontal,
  Plus,
  Search,
  ShieldCheck,
  Trophy,
  Users,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { TeamForm } from '@/components/teams/team-form';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useTeamsQuery } from '@/hooks/use-teams';
import { useSession } from '@/lib/auth-client';
import { cn } from '@/lib/utils';
import type { TeamRole } from '@/lib/validators/teams';

export default function TeamsPage() {
  const { data: session, isPending: sessionPending } = useSession();
  const { data: teams, isLoading, isError, error, refetch } = useTeamsQuery();
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | TeamRole>('all');
  const [createOpen, setCreateOpen] = useState(false);

  const filteredTeams = useMemo(() => {
    const list = teams ?? [];
    return list.filter((team) => {
      const matchesRole = roleFilter === 'all' || team.role === roleFilter;
      const matchesQuery =
        !search.trim() || team.name.toLowerCase().includes(search.trim().toLowerCase());
      return matchesRole && matchesQuery;
    });
  }, [teams, roleFilter, search]);

  const counts = useMemo(() => {
    const list = teams ?? [];
    return {
      total: list.length,
      coach: list.filter((t) => t.role === 'coach').length,
      scorer: list.filter((t) => t.role === 'scorer').length,
      player: list.filter((t) => t.role === 'player').length,
    };
  }, [teams]);

  if (sessionPending) {
    return (
      <main className="mx-auto w-full max-w-7xl space-y-6 p-6 md:p-7">
        <Skeleton className="h-10 w-56" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
        </div>
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          <Skeleton className="h-56 rounded-xl" />
          <Skeleton className="h-56 rounded-xl" />
          <Skeleton className="h-56 rounded-xl" />
        </div>
      </main>
    );
  }

  if (!session?.user) {
    return (
      <main className="mx-auto flex min-h-[75vh] w-full max-w-md flex-col items-center justify-center px-4 text-center">
        <Card className="w-full p-6">
          <h1 className="font-heading text-xl font-bold">Sign in required</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Please sign in to view or create your cricket teams.
          </p>
          <Link href="/login?next=/teams" className={buttonVariants({ className: 'mt-4 w-full' })}>
            Go to sign in
          </Link>
        </Card>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-7xl space-y-6 p-6 md:p-7">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight md:text-3xl">Team Hub</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Manage cricket squads, live matchdays, and coaching analytics.
          </p>
        </div>

        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger render={<Button className="gap-1.5" />}>
            <Plus className="h-4 w-4" />
            <span>Create Team</span>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="font-heading">Create a new team</DialogTitle>
              <DialogDescription>
                Set up a squad workspace for live scoring, rosters, and analytics.
              </DialogDescription>
            </DialogHeader>
            <TeamForm onCreated={() => setCreateOpen(false)} />
          </DialogContent>
        </Dialog>
      </header>

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card className="gap-2 py-4">
          <CardContent className="flex items-center justify-between px-5">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Active Teams</p>
              <p className="mt-1 font-mono text-2xl font-bold tabular-nums">{counts.total}</p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent text-primary">
              <Users className="h-4 w-4" />
            </div>
          </CardContent>
        </Card>

        <Card className="gap-2 py-4">
          <CardContent className="flex items-center justify-between px-5">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Coach Admin</p>
              <p className="mt-1 font-mono text-2xl font-bold tabular-nums">{counts.coach}</p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-secondary text-foreground">
              <ShieldCheck className="h-4 w-4" />
            </div>
          </CardContent>
        </Card>

        <Card className="gap-2 py-4">
          <CardContent className="flex items-center justify-between px-5">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Scorer Access</p>
              <p className="mt-1 font-mono text-2xl font-bold tabular-nums">{counts.scorer}</p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600">
              <Trophy className="h-4 w-4" />
            </div>
          </CardContent>
        </Card>

        <Card className="gap-2 py-4">
          <CardContent className="flex items-center justify-between px-5">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Player Squads</p>
              <p className="mt-1 font-mono text-2xl font-bold tabular-nums">{counts.player}</p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600">
              <BarChart3 className="h-4 w-4" />
            </div>
          </CardContent>
        </Card>
      </section>

      <section className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter teams by name..."
            className="bg-card pl-9"
          />
        </div>

        <Tabs
          value={roleFilter}
          onValueChange={(value) => setRoleFilter(value as 'all' | TeamRole)}
        >
          <TabsList>
            <TabsTrigger value="all">All ({counts.total})</TabsTrigger>
            <TabsTrigger value="coach">Coach ({counts.coach})</TabsTrigger>
            <TabsTrigger value="scorer">Scorer ({counts.scorer})</TabsTrigger>
            <TabsTrigger value="player">Player ({counts.player})</TabsTrigger>
          </TabsList>
        </Tabs>
      </section>

      {isLoading ? (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          <Skeleton className="h-56 rounded-xl" />
          <Skeleton className="h-56 rounded-xl" />
          <Skeleton className="h-56 rounded-xl" />
        </div>
      ) : isError ? (
        <Card className="border-destructive/40 bg-destructive/5 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-destructive">
              {error instanceof Error ? error.message : 'Failed to load teams.'}
            </p>
            <Button variant="outline" size="sm" onClick={() => void refetch()}>
              Retry
            </Button>
          </div>
        </Card>
      ) : filteredTeams.length === 0 ? (
        <Card className="border-dashed p-10 text-center">
          <p className="font-heading text-base font-semibold">
            {teams && teams.length > 0 ? 'No teams match your filter' : 'No teams yet'}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {teams && teams.length > 0
              ? 'Try clearing your search or switching role tabs.'
              : 'Create your first team or paste an invite token in the sidebar.'}
          </p>
          {teams && teams.length === 0 ? (
            <Button className="mt-4" onClick={() => setCreateOpen(true)}>
              <Plus className="mr-1.5 h-4 w-4" />
              Create Team
            </Button>
          ) : null}
        </Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredTeams.map((team) => (
            <Card
              key={team.teamId}
              className="flex flex-col justify-between transition-shadow hover:shadow-sm"
            >
              <CardHeader className="flex flex-row items-start justify-between gap-3 pb-3">
                <div className="flex min-w-0 items-center gap-3">
                  {team.logoUrl ? (
                    <Image
                      src={team.logoUrl}
                      alt={team.name}
                      width={44}
                      height={44}
                      unoptimized
                      className="h-11 w-11 shrink-0 rounded-xl border border-border object-cover"
                    />
                  ) : (
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent font-heading text-sm font-bold text-primary">
                      {team.name.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <h2 className="truncate font-heading text-base font-bold text-foreground">
                      {team.name}
                    </h2>
                    <p className="text-xs text-muted-foreground">Cricket Squad</p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <Badge
                    variant={team.role === 'coach' ? 'default' : 'secondary'}
                    className={cn(
                      'font-mono text-[10px] uppercase',
                      team.role === 'coach' && 'bg-accent text-accent-foreground',
                    )}
                  >
                    {team.role}
                  </Badge>

                  <DropdownMenu>
                    <DropdownMenuTrigger
                      render={
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-muted-foreground"
                          aria-label={`More options for ${team.name}`}
                        />
                      }
                    >
                      <MoreHorizontal className="h-4 w-4" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem render={<Link href={`/teams/${team.teamId}/roster`} />}>
                        Squad Roster
                      </DropdownMenuItem>
                      <DropdownMenuItem render={<Link href={`/teams/${team.teamId}/analytics`} />}>
                        Analytics
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </CardHeader>

              <CardContent className="pb-4">
                <div className="grid grid-cols-3 divide-x divide-border rounded-lg border border-border/70 bg-background py-2.5 text-center">
                  <div>
                    <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                      Role
                    </p>
                    <p className="mt-0.5 font-mono text-xs font-semibold capitalize">{team.role}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                      Roster
                    </p>
                    <Link
                      href={`/teams/${team.teamId}/roster`}
                      className="mt-0.5 inline-block font-mono text-xs font-semibold text-primary hover:underline"
                    >
                      View Squad
                    </Link>
                  </div>
                  <div>
                    <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                      Stats
                    </p>
                    <Link
                      href={`/teams/${team.teamId}/analytics`}
                      className="mt-0.5 inline-block font-mono text-xs font-semibold text-foreground hover:underline"
                    >
                      Analytics
                    </Link>
                  </div>
                </div>
              </CardContent>

              <CardFooter className="border-t border-border pt-3">
                <Link
                  href={`/teams/${team.teamId}/matches`}
                  className={buttonVariants({
                    variant: team.role === 'coach' ? 'default' : 'outline',
                    className: 'w-full justify-between',
                  })}
                >
                  <span>Matches</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </main>
  );
}
