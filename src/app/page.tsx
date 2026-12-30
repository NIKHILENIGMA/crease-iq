'use client';

import {
  Activity,
  ArrowRight,
  BarChart3,
  LayoutGrid,
  LogOut,
  Settings,
  Shield,
  Trophy,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { signOut, useSession } from '@/lib/auth-client';

function getInitials(name: string | undefined | null): string {
  if (!name) return 'CI';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
}

const FEATURES = [
  {
    title: 'Offline-First Live Scorer',
    description:
      'Score every delivery ball-by-ball from the boundary line with an IndexedDB offline queue and automatic sync.',
    icon: Activity,
  },
  {
    title: 'Live Scoreboard & Scorecard',
    description:
      'Share real-time innings totals, run rates, partnerships, and full bowling figures across your squad.',
    icon: Trophy,
  },
  {
    title: 'Cricket Analytics Dashboard',
    description:
      'Track batting, bowling, and fielding impact by match phase, date range, and recent form trends.',
    icon: BarChart3,
  },
] as const;

export default function HomePage() {
  const router = useRouter();
  const { data: session } = useSession();
  const user = session?.user;

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="sticky top-0 z-20 border-b border-border bg-card/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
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

          <div className="flex items-center gap-2">
            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger
                  aria-label="Open profile menu"
                  className="rounded-full outline-none ring-offset-background transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Avatar className="h-9 w-9 border border-border">
                    {user.image ? <AvatarImage src={user.image} alt={user.name} /> : null}
                    <AvatarFallback className="bg-primary/10 font-heading text-xs font-bold text-primary">
                      {getInitials(user.name)}
                    </AvatarFallback>
                  </Avatar>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuGroup>
                    <DropdownMenuLabel className="font-normal">
                      <div className="flex flex-col space-y-0.5">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {user.name}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                      </div>
                    </DropdownMenuLabel>
                  </DropdownMenuGroup>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => router.push('/teams')} className="gap-2">
                    <LayoutGrid className="h-4 w-4" />
                    <span>Teams</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => router.push('/settings')} className="gap-2">
                    <Settings className="h-4 w-4" />
                    <span>Settings</span>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    variant="destructive"
                    className="gap-2"
                    onClick={async () => {
                      await signOut();
                      router.refresh();
                    }}
                  >
                    <LogOut className="h-4 w-4" />
                    <span>Logout</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <>
                <Link href="/login" className={buttonVariants({ variant: 'ghost', size: 'sm' })}>
                  Sign In
                </Link>
                <Link href="/signup" className={buttonVariants({ size: 'sm' })}>
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-24">
          <div className="mx-auto max-w-3xl text-center">
            <Badge
              variant="secondary"
              className="mb-4 border border-primary/20 bg-primary/10 font-mono text-[11px] font-semibold uppercase tracking-wider text-primary"
            >
              Cricket Performance &amp; Live Scoring
            </Badge>

            <h1 className="font-heading text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
              Run your cricket squad from toss to post-match analytics.
            </h1>

            <p className="mx-auto mt-4 max-w-2xl text-base text-muted-foreground sm:text-lg">
              Manage team rosters, configure flexible match formats, score ball-by-ball offline, and
              unlock batting, bowling, and fielding insights in one workspace.
            </p>

            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              {user ? (
                <>
                  <Link
                    href="/teams"
                    className={buttonVariants({ size: 'lg', className: 'w-full gap-2 sm:w-auto' })}
                  >
                    <span>Go to Team Hub</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/settings"
                    className={buttonVariants({
                      variant: 'outline',
                      size: 'lg',
                      className: 'w-full sm:w-auto',
                    })}
                  >
                    Profile &amp; Settings
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    href="/signup"
                    className={buttonVariants({ size: 'lg', className: 'w-full gap-2 sm:w-auto' })}
                  >
                    <span>Create Free Account</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/login"
                    className={buttonVariants({
                      variant: 'outline',
                      size: 'lg',
                      className: 'w-full sm:w-auto',
                    })}
                  >
                    Sign In to Workspace
                  </Link>
                </>
              )}
            </div>

            {!user ? (
              <p className="mt-4 text-xs text-muted-foreground">
                Already signed in?{' '}
                <Link href="/teams" className="font-medium text-primary hover:underline">
                  Go to Team Hub →
                </Link>
              </p>
            ) : null}
          </div>

          <div className="mt-16 grid gap-5 md:grid-cols-3">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <Card key={feature.title} className="bg-card">
                  <CardHeader className="pb-2">
                    <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Icon className="h-5 w-5" />
                    </div>
                    <CardTitle className="font-heading text-base font-bold">
                      {feature.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {feature.description}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>

        <section className="border-t border-border bg-card/50">
          <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 text-center sm:flex-row sm:px-6 sm:text-left">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-secondary text-foreground">
                <Users className="h-4 w-4" />
              </div>
              <div>
                <p className="font-heading text-sm font-semibold">Have a team invite link?</p>
                <p className="text-xs text-muted-foreground">
                  Open your 7-day invite link or sign in to paste your join token.
                </p>
              </div>
            </div>
            <Link
              href="/login"
              className={buttonVariants({ variant: 'outline', size: 'sm', className: 'gap-1.5' })}
            >
              <span>Sign In &amp; Join Team</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-card py-5">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-xs text-muted-foreground sm:flex-row sm:px-6">
          <span className="font-heading font-semibold text-foreground">CreaseIQ</span>
          <span>Cricket Performance Tracker &amp; Live Scorer</span>
        </div>
      </footer>
    </div>
  );
}
