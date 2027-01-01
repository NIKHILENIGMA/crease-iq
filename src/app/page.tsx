'use client';

import {
  Activity,
  ArrowRight,
  BarChart3,
  Check,
  CheckCircle2,
  Copy,
  LayoutGrid,
  Lock,
  LogOut,
  Settings,
  Shield,
  Smartphone,
  Sparkles,
  Users,
  WifiOff,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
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

const RECENT_BALLS = [
  { id: 'b1', label: '1', isWicket: false, isBoundary: false },
  { id: 'b2', label: '4', isWicket: false, isBoundary: true },
  { id: 'b3', label: '0', isWicket: false, isBoundary: false },
  { id: 'b4', label: '6', isWicket: false, isBoundary: true },
  { id: 'b5', label: 'W', isWicket: true, isBoundary: false },
  { id: 'b6', label: '2', isWicket: false, isBoundary: false },
] as const;

const SCORER_KEYPAD = ['0', '1', '2', '3', '4', '6', 'WD', 'NB', 'W'] as const;

const PHASE_METRICS = [
  { phase: 'Powerplay', overs: '1–6 ov', sr: '142.8', econ: '7.4', pct: 78, color: 'bg-primary' },
  { phase: 'Middle', overs: '7–15 ov', sr: '118.4', econ: '6.8', pct: 62, color: 'bg-zinc-900' },
  {
    phase: 'Death',
    overs: '16–20 ov',
    sr: '176.2',
    econ: '10.2',
    pct: 94,
    color: 'bg-emerald-600',
  },
] as const;

const FORM_RESULTS = [
  { id: 'm1', result: 'W' },
  { id: 'm2', result: 'W' },
  { id: 'm3', result: 'L' },
  { id: 'm4', result: 'W' },
  { id: 'm5', result: 'W' },
] as const;

export default function HomePage() {
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const user = session?.user;
  const [copiedCode, setCopiedCode] = useState(false);

  async function handleCopyInvite() {
    try {
      await navigator.clipboard.writeText('CRIQ-8492');
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    }
  }

  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden bg-background text-foreground">
      {/* Transparent Floating Navbar */}
      <header className="relative z-30 bg-transparent">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
          <Link href="/" className="flex min-w-0 items-center gap-2 sm:gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs sm:h-9 sm:w-9">
              <Shield className="h-4 w-4" />
            </div>
            <div className="min-w-0 leading-tight">
              <span className="font-heading text-base font-bold tracking-tight text-foreground sm:text-lg">
                CreaseIQ
              </span>
              <p className="hidden font-mono text-[10px] font-medium uppercase tracking-wider text-muted-foreground sm:block">
                Matchday Ops
              </p>
            </div>
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-medium text-muted-foreground md:flex">
            <a href="#scorer" className="transition-colors hover:text-foreground">
              Live Scorer
            </a>
            <a href="#analytics" className="transition-colors hover:text-foreground">
              Analytics
            </a>
            <a href="#privacy" className="transition-colors hover:text-foreground">
              Privacy
            </a>
          </nav>

          <div className="flex items-center gap-2">
            {isPending ? (
              <div className="h-9 w-24 animate-pulse rounded-md bg-muted" />
            ) : user ? (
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
                <Link
                  href="/login"
                  className={buttonVariants({
                    variant: 'ghost',
                    size: 'sm',
                    className: 'px-2.5 sm:px-3',
                  })}
                >
                  Sign In
                </Link>
                <Link
                  href="/signup"
                  className={buttonVariants({ size: 'sm', className: 'gap-1.5 px-3 sm:px-3.5' })}
                >
                  <span>Start Free</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Section 1: Editorial Hero + 3D Tilted Live Scoreboard */}
        <section className="relative overflow-hidden pb-12 pt-6 sm:pb-24 sm:pt-12">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(to_right,#e4e4e7_1px,transparent_1px),linear-gradient(to_bottom,#e4e4e7_1px,transparent_1px)] bg-[size:48px_48px] opacity-35 [mask-image:radial-gradient(ellipse_75%_65%_at_50%_30%,#000_55%,transparent_100%)]"
          />

          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-10">
            {/* Left Copy */}
            <div className="min-w-0 lg:col-span-5">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 shadow-xs sm:mb-5">
                <span className="h-2 w-2 rounded-full bg-primary" />
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-foreground">
                  Live Matchday Telemetry
                </span>
              </div>

              <h1 className="font-heading text-3xl font-bold leading-[1.08] tracking-tight text-foreground sm:text-5xl lg:text-[54px]">
                Ball-by-ball clarity for every matchday.
              </h1>

              <p className="mt-3.5 max-w-lg text-sm leading-relaxed text-muted-foreground sm:mt-4 sm:text-base">
                Score every delivery offline from the boundary line, protect player privacy
                server-side, and turn raw innings into coach-grade phase analytics.
              </p>

              <div className="mt-6 flex flex-col gap-3 sm:mt-7 sm:flex-row sm:items-center">
                {user ? (
                  <>
                    <Link
                      href="/teams"
                      className={buttonVariants({
                        size: 'lg',
                        className: 'w-full gap-2 sm:w-auto',
                      })}
                    >
                      <span>Open Team Hub</span>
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
                      className={buttonVariants({
                        size: 'lg',
                        className: 'w-full gap-2 sm:w-auto',
                      })}
                    >
                      <span>Create Team Free</span>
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
                      Sign In
                    </Link>
                  </>
                )}
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-border/80 pt-5 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <WifiOff className="h-3.5 w-3.5 text-primary" />
                  Offline-First Sync
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Lock className="h-3.5 w-3.5 text-primary" />
                  Role-Restricted Privacy
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Smartphone className="h-3.5 w-3.5 text-primary" />
                  Installable PWA
                </span>
              </div>
            </div>

            {/* Right 3D-Tilted Live Scoreboard Card */}
            <div className="min-w-0 lg:col-span-7">
              <div className="relative mx-auto w-full max-w-xl lg:ml-auto">
                <div className="rounded-xl border border-border bg-card p-4 shadow-[0_18px_36px_-12px_rgba(24,24,27,0.12)] transition-transform duration-300 sm:p-6 lg:shadow-[0_24px_48px_-12px_rgba(24,24,27,0.14)] lg:[transform:perspective(1200px)_rotateY(-8deg)_rotateX(4deg)] lg:hover:[transform:perspective(1200px)_rotateY(-4deg)_rotateX(2deg)]">
                  {/* Top Match Header */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3.5">
                    <div>
                      <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                        T20 Club Championship • 1st Innings
                      </p>
                      <p className="mt-0.5 font-heading text-sm font-bold text-foreground">
                        MUMBAI STRIKERS <span className="text-muted-foreground">vs</span> DELHI
                        ROYALS
                      </p>
                    </div>
                    <Badge className="gap-1.5 rounded-full bg-primary/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-primary hover:bg-primary/10">
                      <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                      LIVE
                    </Badge>
                  </div>

                  {/* Main Score + Sparkline */}
                  <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
                    <div>
                      <div className="flex items-baseline gap-2.5 sm:gap-3">
                        <span className="font-mono text-3xl font-bold tracking-tight tabular-nums text-foreground sm:text-5xl">
                          148/4
                        </span>
                        <span className="font-mono text-xs font-medium tabular-nums text-muted-foreground sm:text-sm">
                          17.2 ov
                        </span>
                      </div>
                      <p className="mt-1 font-mono text-xs tabular-nums text-muted-foreground">
                        CRR <span className="font-semibold text-foreground">8.54</span> • Last 5 ov{' '}
                        <span className="font-semibold text-emerald-600">54/1</span>
                      </p>
                    </div>

                    <div className="rounded-lg border border-border bg-background px-3 py-2">
                      <p className="mb-1 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                        Run Rate Worm
                      </p>
                      <svg
                        viewBox="0 0 120 32"
                        className="h-7 w-28"
                        aria-label="Live run rate sparkline"
                      >
                        <polyline
                          fill="none"
                          stroke="#E4E4E7"
                          strokeWidth="1.5"
                          points="0,26 24,22 48,18 72,20 96,13 120,10"
                        />
                        <polyline
                          fill="none"
                          stroke="#E11D48"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          points="0,28 24,20 48,15 72,11 96,7 120,4"
                        />
                      </svg>
                    </div>
                  </div>

                  {/* Striker & Bowler Split */}
                  <div className="mt-5 grid gap-3 sm:grid-cols-2">
                    <div className="rounded-lg border border-border bg-background/70 p-3">
                      <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                        At the Crease
                      </p>
                      <div className="mt-1.5 space-y-1 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-medium text-foreground">
                            R. Sharma <span className="text-primary">*</span>
                          </span>
                          <span className="font-mono font-semibold tabular-nums text-foreground">
                            64 (38)
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-muted-foreground">
                          <span>S. Iyer</span>
                          <span className="font-mono tabular-nums">28 (19)</span>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-lg border border-border bg-background/70 p-3">
                      <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                        Current Bowler
                      </p>
                      <div className="mt-1.5 space-y-1 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-medium text-foreground">J. Bumrah</span>
                          <span className="font-mono font-semibold tabular-nums text-foreground">
                            3.2-0-24-2
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-muted-foreground">
                          <span>Economy</span>
                          <span className="font-mono tabular-nums">7.20</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Recent 6 Balls + Sync Status */}
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="mr-1 font-mono text-[10px] font-medium text-muted-foreground sm:text-[11px]">
                        THIS OVER
                      </span>
                      {RECENT_BALLS.map((ball) => (
                        <span
                          key={ball.id}
                          className={`inline-flex h-6 w-6 items-center justify-center rounded-full font-mono text-[11px] font-semibold tabular-nums sm:h-7 sm:w-7 sm:text-xs ${
                            ball.isWicket
                              ? 'bg-primary text-primary-foreground'
                              : ball.isBoundary
                                ? 'bg-zinc-900 text-zinc-50'
                                : 'border border-border bg-background text-foreground'
                          }`}
                        >
                          {ball.label}
                        </span>
                      ))}
                    </div>

                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 font-mono text-[11px] font-medium text-emerald-700">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                      Offline Synced
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: Invitation Glimpse (Before Platform Architecture) */}
        <section className="border-y border-border bg-card/50 py-12 sm:py-20">
          <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12">
            {/* Left Visual: Team Invite & Player Claim Code Card */}
            <div className="min-w-0 lg:col-span-6">
              <Card className="border-border bg-card shadow-sm">
                <CardContent className="p-4 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-primary" />
                      <span className="font-heading text-sm font-semibold">
                        Squad Invite &amp; Claim Link
                      </span>
                    </div>
                    <Badge
                      variant="secondary"
                      className="rounded-full font-mono text-[10px] uppercase"
                    >
                      7-Day Expiry
                    </Badge>
                  </div>

                  <div className="mt-4 rounded-lg border border-border bg-background p-3.5 sm:p-4">
                    <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                      Team Join Code
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center justify-between gap-3">
                      <span className="font-mono text-xl font-bold tracking-wider tabular-nums text-foreground sm:text-2xl sm:tracking-widest">
                        CRIQ-8492
                      </span>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleCopyInvite}
                        className="gap-1.5"
                      >
                        {copiedCode ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            <span>Copy Code</span>
                          </>
                        )}
                      </Button>
                    </div>
                    <p className="mt-2 truncate font-mono text-xs text-muted-foreground">
                      https://creaseiq.app/join/mumbai-strikers?token=8492
                    </p>
                  </div>

                  <div className="mt-4 rounded-lg border border-border bg-card p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-foreground">Arjun Mehta</p>
                        <p className="font-mono text-xs text-muted-foreground">
                          Pre-scored: 142 runs • 4 matches
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 font-mono text-[11px] font-medium text-emerald-700">
                        <CheckCircle2 className="h-3 w-3" />
                        Claimed
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Right Information */}
            <div className="min-w-0 lg:col-span-6">
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-primary">
                Squad Onboarding
              </p>
              <h2 className="mt-2 font-heading text-2xl font-bold tracking-tight text-foreground sm:text-4xl">
                One Invite Code. Zero Friction.
              </h2>
              <p className="mt-3 text-base leading-relaxed text-muted-foreground">
                Add shadow players to your roster and start scoring immediately. Share a single-use
                claim link or team join code whenever players are ready—every pre-scored run and
                wicket attaches to their account automatically.
              </p>

              <ul className="mt-6 space-y-3 text-sm text-foreground">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <span>Instant squad onboarding via shareable team join links and codes</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <span>Single-use claim links preserve shadow-player match history</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <span>Granular team roles for Coaches, Scorers, and Players</span>
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* Section 3: Platform Architecture Bento Grid */}
        <section id="scorer" className="py-12 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-primary">
                Platform Architecture
              </p>
              <h2 className="mt-2 font-heading text-2xl font-bold tracking-tight text-foreground sm:text-4xl">
                Built for the Ground &amp; the Pavilion
              </h2>
              <p className="mt-2 text-sm text-muted-foreground sm:text-base">
                Every workflow is engineered for bright sunlight, spotty stadium signal, and strict
                team privacy.
              </p>
            </div>

            <div className="mt-8 grid gap-4 sm:mt-10 sm:gap-5 lg:grid-cols-12">
              {/* Card A: 7 cols — One-Thumb Live Scorer */}
              <Card className="min-w-0 border-border bg-card lg:col-span-7">
                <CardContent className="flex h-full flex-col justify-between p-5 sm:p-6">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-primary">
                        <Activity className="h-3.5 w-3.5" />
                        Live Ball-by-Ball
                      </span>
                      <Badge variant="secondary" className="font-mono text-[10px]">
                        IndexedDB Queue
                      </Badge>
                    </div>
                    <h3 className="mt-3 font-heading text-xl font-bold">One-Thumb Live Scorer</h3>
                    <p className="mt-1.5 text-sm text-muted-foreground">
                      Record runs, extras, wickets, and fielding credits in one tap. Deliveries save
                      locally first and sync idempotently when connectivity returns.
                    </p>
                  </div>

                  <div className="mt-6 grid grid-cols-5 gap-2 rounded-xl border border-border bg-background p-3 sm:grid-cols-9">
                    {SCORER_KEYPAD.map((key) => (
                      <div
                        key={key}
                        className={`flex h-11 items-center justify-center rounded-lg border font-mono text-sm font-bold ${
                          key === 'W'
                            ? 'border-primary bg-primary text-primary-foreground'
                            : 'border-border bg-card text-foreground'
                        }`}
                      >
                        {key}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Card B: 5 cols — Phase Analytics */}
              <Card className="min-w-0 border-border bg-card lg:col-span-5">
                <CardContent className="flex h-full flex-col justify-between p-5 sm:p-6">
                  <div>
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-primary">
                      <BarChart3 className="h-3.5 w-3.5" />
                      Custom Overs
                    </span>
                    <h3 className="mt-3 font-heading text-xl font-bold">Coach Phase Analytics</h3>
                    <p className="mt-1.5 text-sm text-muted-foreground">
                      Configure custom over boundaries for 5, 10, 20, or 50-over formats and compare
                      Powerplay, Middle, and Death strike rates.
                    </p>
                  </div>

                  <div className="mt-6 space-y-2.5 rounded-xl border border-border bg-background p-3.5">
                    {PHASE_METRICS.map((item) => (
                      <div key={item.phase} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-foreground">{item.phase}</span>
                          <span className="font-mono tabular-nums text-muted-foreground">
                            SR {item.sr}
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                          <div
                            className={`h-full rounded-full ${item.color}`}
                            style={{ width: `${item.pct}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Card C: 5 cols — Server-Enforced Privacy */}
              <Card id="privacy" className="min-w-0 border-border bg-card lg:col-span-5">
                <CardContent className="flex h-full flex-col justify-between p-5 sm:p-6">
                  <div>
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-primary">
                      <Lock className="h-3.5 w-3.5" />
                      Role Isolation
                    </span>
                    <h3 className="mt-3 font-heading text-xl font-bold">Server-Enforced Privacy</h3>
                    <p className="mt-1.5 text-sm text-muted-foreground">
                      Players follow live team totals and review their own form
                      trends—teammates&apos; individual stats are filtered out on the server.
                    </p>
                  </div>

                  <div className="mt-6 space-y-2 rounded-xl border border-border bg-background p-3.5 text-xs">
                    <div className="flex items-center justify-between rounded-md bg-card px-3 py-2 border border-border">
                      <span className="font-medium text-foreground">Coach (Admin)</span>
                      <span className="font-mono text-[11px] text-emerald-700">Full Squad</span>
                    </div>
                    <div className="flex items-center justify-between rounded-md bg-card px-3 py-2 border border-border">
                      <span className="font-medium text-foreground">Player (Default)</span>
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] text-primary">
                        <Lock className="h-3 w-3" />
                        Own Stats Only
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Card D: 7 cols — Flexible Formats & Intra-Squad */}
              <Card className="min-w-0 border-border bg-card lg:col-span-7">
                <CardContent className="flex h-full flex-col justify-between p-5 sm:p-6">
                  <div>
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-primary">
                      <Sparkles className="h-3.5 w-3.5" />
                      Matchday Flexibility
                    </span>
                    <h3 className="mt-3 font-heading text-xl font-bold">
                      External Opponents or Intra-Squad Practice
                    </h3>
                    <p className="mt-1.5 text-sm text-muted-foreground">
                      Split your own squad into two practice sides or face an external club—every
                      legal ball, wide, no-ball, and dismissal attributes cleanly to player stats.
                    </p>
                  </div>

                  <div className="mt-6 grid gap-3 rounded-xl border border-border bg-background p-3.5 sm:grid-cols-2">
                    <div className="rounded-lg border border-border bg-card p-3">
                      <p className="font-mono text-[10px] uppercase text-muted-foreground">
                        Mode 01
                      </p>
                      <p className="mt-0.5 font-heading text-sm font-semibold">
                        Club vs External XI
                      </p>
                    </div>
                    <div className="rounded-lg border border-border bg-card p-3">
                      <p className="font-mono text-[10px] uppercase text-muted-foreground">
                        Mode 02
                      </p>
                      <p className="mt-0.5 font-heading text-sm font-semibold">
                        Intra-Squad Practice
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* Section 4: Analytics Glimpse (After Bento, Before Dark Banner) */}
        <section id="analytics" className="border-t border-border bg-card/50 py-12 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-primary">
                What You Get as Team Admin
              </p>
              <h2 className="mt-2 font-heading text-2xl font-bold tracking-tight text-foreground sm:text-4xl">
                Coach-Grade Telemetry &amp; Form Insights
              </h2>
              <p className="mt-2 text-sm text-muted-foreground sm:text-base">
                Filter by team, player, or match to inspect run-rate momentum, phase efficiency, and
                last-N-match form at a glance.
              </p>
            </div>

            <Card className="mt-8 border-border bg-card shadow-sm sm:mt-10">
              <CardContent className="p-4 sm:p-7">
                {/* Top KPI Strip */}
                <div className="grid grid-cols-2 gap-3 border-b border-border pb-5 sm:gap-4 lg:grid-cols-4">
                  <div className="rounded-lg border border-border bg-background p-3 sm:p-3.5">
                    <p className="font-mono text-[10px] uppercase text-muted-foreground sm:text-[11px]">
                      Squad Batting Avg
                    </p>
                    <p className="mt-1 font-mono text-xl font-bold tabular-nums text-foreground sm:text-2xl">
                      34.8
                    </p>
                  </div>
                  <div className="rounded-lg border border-border bg-background p-3 sm:p-3.5">
                    <p className="font-mono text-[10px] uppercase text-muted-foreground sm:text-[11px]">
                      Boundary %
                    </p>
                    <p className="mt-1 font-mono text-xl font-bold tabular-nums text-foreground sm:text-2xl">
                      58.2%
                    </p>
                  </div>
                  <div className="rounded-lg border border-border bg-background p-3 sm:p-3.5">
                    <p className="font-mono text-[10px] uppercase text-muted-foreground sm:text-[11px]">
                      Bowling Dot-Ball %
                    </p>
                    <p className="mt-1 font-mono text-xl font-bold tabular-nums text-foreground sm:text-2xl">
                      36.4%
                    </p>
                  </div>
                  <div className="rounded-lg border border-border bg-background p-3 sm:p-3.5">
                    <p className="font-mono text-[10px] uppercase text-muted-foreground sm:text-[11px]">
                      Recent 5-Match Form
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-1 sm:gap-1.5">
                      {FORM_RESULTS.map((item) => (
                        <span
                          key={item.id}
                          className={`inline-flex h-6 w-6 items-center justify-center rounded-full font-mono text-[11px] font-bold ${
                            item.result === 'W'
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-primary/10 text-primary'
                          }`}
                        >
                          {item.result}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Charts Row */}
                <div className="mt-6 grid gap-5 lg:grid-cols-12">
                  {/* Over-by-Over Run-Rate Worm */}
                  <div className="min-w-0 rounded-xl border border-border bg-background p-4 lg:col-span-7">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-heading text-sm font-semibold">
                          Over-by-Over Run-Rate Worm
                        </p>
                        <p className="text-xs text-muted-foreground">
                          1st Innings vs 2nd Innings (Overs 1–20)
                        </p>
                      </div>
                      <div className="flex items-center gap-3 font-mono text-[11px]">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-2 w-2 rounded-full bg-primary" />
                          1st Inn
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-2 w-2 rounded-full bg-zinc-700" />
                          2nd Inn
                        </span>
                      </div>
                    </div>

                    <svg
                      viewBox="0 0 420 140"
                      className="mt-4 h-36 w-full"
                      aria-label="Over-by-over run-rate worm chart"
                    >
                      <line
                        x1="0"
                        y1="35"
                        x2="420"
                        y2="35"
                        stroke="#E4E4E7"
                        strokeDasharray="3 3"
                      />
                      <line
                        x1="0"
                        y1="70"
                        x2="420"
                        y2="70"
                        stroke="#E4E4E7"
                        strokeDasharray="3 3"
                      />
                      <line
                        x1="0"
                        y1="105"
                        x2="420"
                        y2="105"
                        stroke="#E4E4E7"
                        strokeDasharray="3 3"
                      />
                      <polyline
                        fill="none"
                        stroke="#52525B"
                        strokeWidth="2"
                        strokeLinecap="round"
                        points="10,122 60,108 110,96 160,88 210,74 260,64 310,50 360,40 410,32"
                      />
                      <polyline
                        fill="none"
                        stroke="#E11D48"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        points="10,125 60,102 110,88 160,72 210,66 260,48 310,34 360,22 410,14"
                      />
                    </svg>
                  </div>

                  {/* Phase-Wise Breakdown */}
                  <div className="min-w-0 rounded-xl border border-border bg-background p-4 lg:col-span-5">
                    <p className="font-heading text-sm font-semibold">Phase-Wise Breakdown</p>
                    <p className="text-xs text-muted-foreground">
                      Strike Rate &amp; Bowling Economy by match phase
                    </p>

                    <div className="mt-4 space-y-3.5">
                      {PHASE_METRICS.map((item) => (
                        <div
                          key={item.phase}
                          className="rounded-lg border border-border bg-card p-3"
                        >
                          <div className="flex flex-col gap-0.5 text-xs sm:flex-row sm:items-center sm:justify-between">
                            <span className="font-semibold text-foreground">
                              {item.phase}{' '}
                              <span className="font-mono font-normal text-muted-foreground">
                                ({item.overs})
                              </span>
                            </span>
                            <span className="font-mono font-semibold tabular-nums text-foreground">
                              SR {item.sr} • Econ {item.econ}
                            </span>
                          </div>
                          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-muted">
                            <div
                              className={`h-full rounded-full ${item.color}`}
                              style={{ width: `${item.pct}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Section 5: High-Contrast Matchday Dark CTA Banner */}
        <section className="py-12 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="flex flex-col items-start justify-between gap-6 rounded-2xl bg-zinc-900 px-5 py-8 text-zinc-50 shadow-sm sm:px-10 sm:py-10 md:flex-row md:items-center">
              <div className="max-w-xl">
                <p className="font-mono text-xs font-semibold uppercase tracking-wider text-primary">
                  Matchday Ready
                </p>
                <h2 className="mt-2 font-heading text-2xl font-bold tracking-tight sm:text-3xl">
                  Ready to upgrade your matchday?
                </h2>
                <p className="mt-2 text-sm text-zinc-400 sm:text-base">
                  Create your team in under a minute, invite your squad, and start scoring offline
                  from the very first ball.
                </p>
              </div>

              <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
                <Link
                  href={user ? '/teams' : '/signup'}
                  className={buttonVariants({ size: 'lg', className: 'gap-2' })}
                >
                  <span>{user ? 'Go to Team Hub' : 'Get Started Free'}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                {!user ? (
                  <Link
                    href="/login"
                    className={buttonVariants({
                      variant: 'outline',
                      size: 'lg',
                      className:
                        'border-zinc-700 bg-transparent text-zinc-100 hover:bg-zinc-800 hover:text-white',
                    })}
                  >
                    Sign In
                  </Link>
                ) : null}
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Minimal Single-Row Footer */}
      <footer className="border-t border-border bg-card py-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 text-xs text-muted-foreground sm:flex-row sm:px-6">
          <div className="flex items-center gap-2">
            <span className="font-heading font-semibold text-foreground">CreaseIQ</span>
            <span>• Cricket Performance Tracker &amp; Live Scorer</span>
          </div>
          <div className="flex items-center gap-5">
            <Link href="/login" className="transition-colors hover:text-foreground">
              Sign In
            </Link>
            <Link href="/signup" className="transition-colors hover:text-foreground">
              Create Account
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
