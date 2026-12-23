'use client';

import { Activity, BarChart3, CalendarDays, LogOut, Menu, Shield, Users } from 'lucide-react';
import Link from 'next/link';
import { useParams, usePathname, useRouter } from 'next/navigation';
import { type ReactNode, useState } from 'react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { useTeamsQuery } from '@/hooks/use-teams';
import { signOut, useSession } from '@/lib/auth-client';
import { cn } from '@/lib/utils';

interface NavItem {
  key: 'teams' | 'matches' | 'scorer' | 'analytics';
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

  const activeTeamId = params?.teamId ?? teams?.[0]?.teamId ?? null;
  const activeTeam = teams?.find((t) => t.teamId === activeTeamId) ?? teams?.[0];
  const activeMatchId = params?.matchId ?? null;

  const navItems: NavItem[] = [
    {
      key: 'teams',
      label: 'Teams',
      href: '/teams',
      icon: Users,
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
    return pathname === '/teams' || pathname.includes('/roster');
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
        <div className="flex items-center gap-2.5 px-5 py-5">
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
        </div>

        <Separator />

        <nav aria-label="Primary navigation" className="space-y-1 px-3 py-4">
          {navItems.map((item) => {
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
            <div className="flex min-w-0 items-center gap-2.5">
              <Avatar className="h-8 w-8 border border-border">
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
            </div>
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
  const [mobileOpen, setMobileOpen] = useState(false);
  const isMobileScorerRoute = pathname.endsWith('/score');

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <aside className="hidden w-64 shrink-0 border-r border-border bg-card lg:sticky lg:top-0 lg:block lg:h-screen">
        <SidebarContent />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {!isMobileScorerRoute && (
          <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-card px-4 lg:hidden">
            <Link href="/teams" className="flex items-center gap-2">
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
