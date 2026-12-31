'use client';

import {
  Activity,
  BarChart3,
  CalendarClock,
  CalendarDays,
  Check,
  ChevronsUpDown,
  Home,
  LayoutGrid,
  LogOut,
  Menu,
  Settings,
  Shield,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { useParams, usePathname, useRouter } from 'next/navigation';
import { type ReactNode, useEffect, useState } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { useTeamsQuery } from '@/hooks/use-teams';
import { signOut, useSession } from '@/lib/auth-client';
import { cn } from '@/lib/utils';

const ACTIVE_TEAM_STORAGE_KEY = 'creaseiq.activeTeamId';

interface NavItem {
  key: 'teams' | 'roster' | 'events' | 'matches' | 'scorer' | 'analytics' | 'settings';
  label: string;
  href: string;
  disabled?: boolean;
  icon: typeof Users;
}

function getInitials(name: string | undefined | null): string {
  if (!name) return 'CI';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const params = useParams<{ teamId?: string; matchId?: string }>();
  const router = useRouter();
  const { data: session } = useSession();
  const { data: teams } = useTeamsQuery();
  const [inviteCode, setInviteCode] = useState('');
  const [storedTeamId, setStoredTeamId] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(ACTIVE_TEAM_STORAGE_KEY);
      if (saved) setStoredTeamId(saved);
    } catch {
      // Ignore storage access errors in restricted environments
    }
  }, []);

  useEffect(() => {
    if (!params?.teamId) return;
    setStoredTeamId(params.teamId);
    try {
      window.localStorage.setItem(ACTIVE_TEAM_STORAGE_KEY, params.teamId);
    } catch {
      // Ignore storage access errors in restricted environments
    }
  }, [params?.teamId]);

  const resolvedStoredTeam = teams?.find((t) => t.teamId === storedTeamId);
  const activeTeamId = params?.teamId ?? resolvedStoredTeam?.teamId ?? teams?.[0]?.teamId ?? null;
  const activeTeam = teams?.find((t) => t.teamId === activeTeamId) ?? teams?.[0] ?? null;
  const activeMatchId = params?.matchId ?? null;

  const handleSelectTeam = (teamId: string) => {
    setStoredTeamId(teamId);
    try {
      window.localStorage.setItem(ACTIVE_TEAM_STORAGE_KEY, teamId);
    } catch {
      // Ignore storage access errors in restricted environments
    }
    onNavigate?.();

    if (pathname.includes('/analytics')) {
      router.push(`/teams/${teamId}/analytics`);
    } else if (pathname.includes('/events')) {
      router.push(`/teams/${teamId}/events`);
    } else if (pathname.includes('/roster')) {
      router.push(`/teams/${teamId}/roster`);
    } else if (pathname.includes('/settings')) {
      router.push(`/teams/${teamId}/settings`);
    } else if (pathname.includes('/matches/new')) {
      router.push(`/teams/${teamId}/matches/new`);
    } else if (pathname.includes('/matches')) {
      router.push(`/teams/${teamId}/matches`);
    }
  };

  const workspaceNavItems: NavItem[] = [
    {
      key: 'roster',
      label: 'Roster',
      href: activeTeamId ? `/teams/${activeTeamId}/roster` : '/teams',
      disabled: !activeTeamId,
      icon: Users,
    },
    {
      key: 'events',
      label: 'Events',
      href: activeTeamId ? `/teams/${activeTeamId}/events` : '/teams',
      disabled: !activeTeamId,
      icon: CalendarClock,
    },
    {
      key: 'matches',
      label: 'Matches',
      href: activeTeamId ? `/teams/${activeTeamId}/matches` : '/teams',
      disabled: !activeTeamId,
      icon: CalendarDays,
    },
    {
      key: 'scorer',
      label: 'Live Scorer',
      href:
        activeTeamId && activeMatchId
          ? `/teams/${activeTeamId}/matches/${activeMatchId}/score`
          : activeTeamId
            ? `/teams/${activeTeamId}/matches`
            : '/teams',
      disabled: !activeTeamId,
      icon: Activity,
    },
    {
      key: 'analytics',
      label: 'Analytics',
      href: activeTeamId ? `/teams/${activeTeamId}/analytics` : '/teams',
      disabled: !activeTeamId,
      icon: BarChart3,
    },
  ];

  const isNavActive = (key: NavItem['key']) => {
    if (key === 'analytics') return pathname.includes('/analytics');
    if (key === 'scorer') return pathname.endsWith('/score');
    if (key === 'matches') {
      return pathname.includes('/matches') && !pathname.endsWith('/score');
    }
    if (key === 'events') return pathname.includes('/events');
    if (key === 'roster') return pathname.includes('/roster');
    if (key === 'settings') return pathname === '/settings';
    return pathname === '/teams';
  };

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inviteCode.trim();
    if (!trimmed) return;
    const token = trimmed.includes('token=')
      ? (trimmed.split('token=').pop()?.split('&')[0] ?? trimmed)
      : trimmed;
    setInviteCode('');
    onNavigate?.();
    router.push(`/join?token=${encodeURIComponent(token)}`);
  };

  return (
    <div className="flex h-full flex-col justify-between bg-card text-card-foreground">
      <div>
        <div className="flex items-center justify-between px-5 py-5">
          <Link href="/" onClick={onNavigate} className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs">
              <Shield className="h-4 w-4" />
            </div>
            <div className="leading-tight">
              <span className="font-heading text-lg font-bold tracking-tight text-foreground">
                CreaseIQ
              </span>
              <p className="font-mono text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                Matchday Ops
              </p>
            </div>
          </Link>
          <Link
            href="/"
            onClick={onNavigate}
            aria-label="Go to Home page"
            title="Home"
            className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          >
            <Home className="h-4 w-4" />
          </Link>
        </div>

        <Separator />

        <div className="px-3 pt-3">
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  type="button"
                  variant="outline"
                  className="h-auto w-full justify-between gap-2 border-border bg-background px-2.5 py-2 text-left hover:bg-secondary/60"
                />
              }
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <Avatar className="h-8 w-8 shrink-0 border border-border">
                  <AvatarFallback className="bg-primary/10 font-heading text-xs font-bold text-primary">
                    {activeTeam ? getInitials(activeTeam.name) : '—'}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-foreground">
                    {activeTeam ? activeTeam.name : 'No team selected'}
                  </p>
                  <p className="truncate font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                    {activeTeam ? `${activeTeam.role} workspace` : 'Create or join a team'}
                  </p>
                </div>
              </div>
              <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-58">
              <DropdownMenuGroup>
                <DropdownMenuLabel>Team Workspaces</DropdownMenuLabel>
                {teams && teams.length > 0 ? (
                  teams.map((team) => {
                    const isSelected = team.teamId === activeTeamId;
                    return (
                      <DropdownMenuItem
                        key={team.teamId}
                        onClick={() => handleSelectTeam(team.teamId)}
                        className="flex items-center justify-between gap-2 py-1.5"
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <Avatar className="h-6 w-6 shrink-0 border border-border">
                            <AvatarFallback className="bg-accent font-heading text-[10px] font-semibold text-accent-foreground">
                              {getInitials(team.name)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-medium">{team.name}</p>
                            <p className="font-mono text-[10px] uppercase text-muted-foreground">
                              {team.role}
                            </p>
                          </div>
                        </div>
                        {isSelected ? (
                          <Check className="h-3.5 w-3.5 shrink-0 text-primary" />
                        ) : null}
                      </DropdownMenuItem>
                    );
                  })
                ) : (
                  <DropdownMenuItem disabled className="text-xs text-muted-foreground">
                    No teams yet
                  </DropdownMenuItem>
                )}
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => {
                  onNavigate?.();
                  router.push('/teams');
                }}
                className="gap-2 text-xs font-medium"
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                <span>Manage All Teams</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <nav aria-label="Primary navigation" className="space-y-4 px-3 py-4">
          <div className="space-y-1">
            <Link
              href="/teams"
              onClick={onNavigate}
              className={cn(
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                isNavActive('teams')
                  ? 'border-l-2 border-primary bg-accent text-accent-foreground'
                  : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
              )}
            >
              <LayoutGrid
                className={cn('h-4 w-4 shrink-0', isNavActive('teams') && 'text-primary')}
              />
              <span>All Teams</span>
            </Link>
            <Link
              href="/settings"
              onClick={onNavigate}
              className={cn(
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                isNavActive('settings')
                  ? 'border-l-2 border-primary bg-accent text-accent-foreground'
                  : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
              )}
            >
              <Settings
                className={cn('h-4 w-4 shrink-0', isNavActive('settings') && 'text-primary')}
              />
              <span>Settings</span>
            </Link>
          </div>

          <div className="space-y-1">
            <p className="truncate px-3 pb-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              {activeTeam ? `Workspace · ${activeTeam.name}` : 'Team Workspace'}
            </p>
            {workspaceNavItems.map((item) => {
              const Icon = item.icon;
              const active = isNavActive(item.key);
              return (
                <Link
                  key={item.key}
                  href={item.href}
                  onClick={onNavigate}
                  aria-disabled={item.disabled}
                  className={cn(
                    'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                    active
                      ? 'border-l-2 border-primary bg-accent text-accent-foreground'
                      : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
                    item.disabled && 'pointer-events-none opacity-45',
                  )}
                >
                  <Icon className={cn('h-4 w-4 shrink-0', active && 'text-primary')} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      </div>

      <div className="space-y-3 p-3">
        <form
          onSubmit={handleJoinSubmit}
          className="rounded-lg border border-border bg-background p-3 space-y-2"
        >
          <p className="text-xs font-semibold text-foreground">Join Team by Code</p>
          <div className="flex gap-1.5">
            <Input
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value)}
              placeholder="Paste invite token..."
              className="h-8 bg-card font-mono text-xs"
            />
            <Button type="submit" size="sm" variant="secondary" className="h-8 px-2.5 text-xs">
              Join
            </Button>
          </div>
        </form>

        <Separator />

        {session?.user ? (
          <div className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5">
            <Link
              href="/settings"
              onClick={onNavigate}
              className="flex min-w-0 flex-1 items-center gap-2.5 rounded-md transition-colors hover:opacity-85"
            >
              <Avatar className="h-8 w-8 border border-border">
                {session.user.image ? (
                  <AvatarImage src={session.user.image} alt={session.user.name} />
                ) : null}
                <AvatarFallback className="bg-accent font-heading text-xs font-semibold text-accent-foreground">
                  {getInitials(session.user.name)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-foreground">
                  {session.user.name}
                </p>
                <Badge
                  variant="secondary"
                  className="mt-0.5 h-4 px-1.5 font-mono text-[10px] uppercase"
                >
                  {activeTeam?.role ?? 'member'}
                </Badge>
              </div>
            </Link>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 shrink-0 text-muted-foreground hover:text-destructive"
              aria-label="Sign out"
              onClick={async () => {
                await signOut();
                router.push('/login');
              }}
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        ) : (
          <Link
            href="/login"
            className="flex w-full items-center justify-center rounded-lg bg-primary px-3 py-2 text-xs font-medium text-primary-foreground"
          >
            Sign in
          </Link>
        )}
      </div>
    </div>
  );
}

export function SharedAppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const [mobileOpen, setMobileOpen] = useState(false);
  const isMobileScorerRoute = pathname.endsWith('/score');

  useEffect(() => {
    if (!isPending && !session?.user) {
      router.replace('/login');
    }
  }, [isPending, session?.user, router]);

  if (isPending || !session?.user) {
    return (
      <>
        <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground">
          {isPending ? 'Loading workspace...' : 'Redirecting to sign in...'}
        </div>
        <div className="hidden" aria-hidden="true">
          {children}
        </div>
      </>
    );
  }

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <aside className="hidden w-64 shrink-0 border-r border-border bg-card lg:sticky lg:top-0 lg:block lg:h-screen">
        <SidebarContent />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {!isMobileScorerRoute && (
          <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-card px-4 lg:hidden">
            <Link href="/" className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <Shield className="h-4 w-4" />
              </div>
              <span className="font-heading text-base font-bold tracking-tight">CreaseIQ</span>
            </Link>

            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger
                render={<Button variant="outline" size="icon" aria-label="Open navigation menu" />}
              >
                <Menu className="h-4 w-4" />
              </SheetTrigger>
              <SheetContent side="left" className="w-64 p-0">
                <SheetHeader className="sr-only">
                  <SheetTitle>CreaseIQ Navigation</SheetTitle>
                </SheetHeader>
                <SidebarContent onNavigate={() => setMobileOpen(false)} />
              </SheetContent>
            </Sheet>
          </header>
        )}

        <div className="flex-1">{children}</div>
      </div>
    </div>
  );
}
