'use client';

import { Activity, BarChart3, RotateCcw, Shield, Target, Trophy } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import {
  BattingFormChart,
  BattingPhaseChart,
  BattingScoringSplitChart,
  BowlingControlChart,
  BowlingFormChart,
  BowlingPhaseChart,
  DismissalBreakdownChart,
  FieldingBreakdownChart,
} from '@/components/analytics/analytics-charts';
import { PlayerFormChart } from '@/components/analytics/player-form-chart';
import { RunRateWormChart } from '@/components/analytics/run-rate-worm-chart';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { DatePicker } from '@/components/ui/date-picker';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAnalyticsOverview, useAnalyticsTrends } from '@/hooks/use-analytics';

function formatIsoDateOffset(daysAgo: number): string {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  return date.toISOString().slice(0, 10);
}

export function AnalyticsDashboard({ teamId }: { teamId: string }) {
  const [playerId, setPlayerId] = useState<string>('');
  const [matchId, setMatchId] = useState<string>('');
  const [from, setFrom] = useState<string>('');
  const [to, setTo] = useState<string>('');
  const [lastN, setLastN] = useState<number>(5);
  const [activePreset, setActivePreset] = useState<'all' | '7d' | '30d' | 'custom'>('all');

  const overviewQuery = {
    ...(playerId ? { playerId } : {}),
    ...(matchId ? { matchId } : {}),
    ...(from ? { from } : {}),
    ...(to ? { to } : {}),
  };

  const trendsQuery = {
    ...(playerId ? { playerId } : {}),
    ...(matchId ? { matchId } : {}),
    lastN,
  };

  const overview = useAnalyticsOverview(teamId, overviewQuery);
  const trends = useAnalyticsTrends(teamId, trendsQuery);

  if (overview.isLoading || trends.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-28 w-full rounded-xl" />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
        </div>
        <Skeleton className="h-80 w-full rounded-xl" />
      </div>
    );
  }

  if (overview.isError || !overview.data) {
    return (
      <Card className="border-destructive/40 bg-destructive/10">
        <CardContent className="flex flex-wrap items-center justify-between gap-3 py-4 text-sm text-destructive">
          <span>
            {overview.error instanceof Error
              ? overview.error.message
              : 'Unable to load analytics overview.'}
          </span>
          <Button size="sm" variant="outline" onClick={() => void overview.refetch()}>
            Retry
          </Button>
        </CardContent>
      </Card>
    );
  }

  const data = overview.data;

  if (data.availableMatches.length === 0) {
    return (
      <Card className="border-dashed">
        <CardContent className="py-10 text-center">
          <p className="font-medium">No match data yet</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Start and score a match to unlock batting, bowling, fielding, phase, and trend
            analytics.
          </p>
          <Link
            href={`/teams/${teamId}/matches`}
            className={buttonVariants({ size: 'sm', className: 'mt-4' })}
          >
            Go to Matches
          </Link>
        </CardContent>
      </Card>
    );
  }

  const selectedPlayerName = playerId
    ? (data.availablePlayers.find((p) => p.playerProfileId === playerId)?.displayName ?? 'Player')
    : null;
  const selectedMatchTitle = matchId
    ? (data.availableMatches.find((m) => m.id === matchId)?.title ?? 'Match')
    : null;

  const hasFilters = Boolean(playerId || matchId || from || to || lastN !== 5);
  const totalFielding = data.fielding.catches + data.fielding.runOuts + data.fielding.stumpings;

  function applyDatePreset(preset: 'all' | '7d' | '30d') {
    setActivePreset(preset);
    if (preset === 'all') {
      setFrom('');
      setTo('');
      return;
    }
    const today = formatIsoDateOffset(0);
    setFrom(formatIsoDateOffset(preset === '7d' ? 7 : 30));
    setTo(today);
  }

  function resetAllFilters() {
    setPlayerId('');
    setMatchId('');
    setFrom('');
    setTo('');
    setLastN(5);
    setActivePreset('all');
  }

  return (
    <div className="space-y-5">
      {data.isFilteredForPlayer ? (
        <Card className="border-primary/30 bg-primary/5">
          <CardContent className="py-3 text-xs text-foreground">
            <span className="font-semibold">Personal Analytics Mode:</span> Showing your individual
            batting, bowling, fielding, and form trends plus the team-level run-rate worm.
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-sm font-semibold">Performance Filters</CardTitle>
              <CardDescription className="text-xs">
                Slice team or player metrics by match, date window, and form horizon.
              </CardDescription>
            </div>
            {hasFilters ? (
              <Button size="sm" variant="outline" onClick={resetAllFilters} className="h-8 gap-1.5">
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </Button>
            ) : null}
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {data.role === 'coach' ? (
              <div className="space-y-1.5">
                <Label htmlFor="analytics-player-select" className="text-xs text-muted-foreground">
                  Player
                </Label>
                <Select
                  value={playerId || 'all'}
                  onValueChange={(v) => setPlayerId(v === 'all' || !v ? '' : v)}
                >
                  <SelectTrigger id="analytics-player-select" className="w-full bg-background">
                    <SelectValue placeholder="All Team Players">
                      {(value: string | null) =>
                        !value || value === 'all'
                          ? 'All Team Players'
                          : (data.availablePlayers.find((p) => p.playerProfileId === value)
                              ?.displayName ?? 'All Team Players')
                      }
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Team Players</SelectItem>
                    {data.availablePlayers.map((p) => (
                      <SelectItem key={p.playerProfileId} value={p.playerProfileId}>
                        {p.displayName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : null}

            <div className="space-y-1.5">
              <Label htmlFor="analytics-match-select" className="text-xs text-muted-foreground">
                Match
              </Label>
              <Select
                value={matchId || 'all'}
                onValueChange={(v) => setMatchId(v === 'all' || !v ? '' : v)}
              >
                <SelectTrigger id="analytics-match-select" className="w-full bg-background">
                  <SelectValue placeholder={`All Matches (${data.availableMatches.length})`}>
                    {(value: string | null) => {
                      if (!value || value === 'all') {
                        return `All Matches (${data.availableMatches.length})`;
                      }
                      const m = data.availableMatches.find((item) => item.id === value);
                      return m ? `${m.matchDate} · ${m.title}` : 'All Matches';
                    }}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Matches ({data.availableMatches.length})</SelectItem>
                  {data.availableMatches.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      {m.matchDate} · {m.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="analytics-from-date" className="text-xs text-muted-foreground">
                From Date
              </Label>
              <DatePicker
                id="analytics-from-date"
                value={from}
                onChange={(next) => {
                  setActivePreset('custom');
                  setFrom(next);
                }}
                placeholder="Start date"
                allowClear
                className="bg-background"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="analytics-to-date" className="text-xs text-muted-foreground">
                To Date
              </Label>
              <DatePicker
                id="analytics-to-date"
                value={to}
                onChange={(next) => {
                  setActivePreset('custom');
                  setTo(next);
                }}
                placeholder="End date"
                allowClear
                className="bg-background"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-xs font-medium text-muted-foreground">Range:</span>
              {(
                [
                  { key: 'all', label: 'All Time' },
                  { key: '7d', label: 'Last 7 Days' },
                  { key: '30d', label: 'Last 30 Days' },
                ] as const
              ).map((preset) => (
                <Button
                  key={preset.key}
                  type="button"
                  size="sm"
                  variant={activePreset === preset.key ? 'default' : 'outline'}
                  className="h-7 px-2.5 text-xs"
                  onClick={() => applyDatePreset(preset.key)}
                >
                  {preset.label}
                </Button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-muted-foreground">Form Window:</span>
              <Tabs value={String(lastN)} onValueChange={(v) => setLastN(Number(v))}>
                <TabsList className="h-8">
                  <TabsTrigger value="3" className="px-2.5 text-xs">
                    Last 3
                  </TabsTrigger>
                  <TabsTrigger value="5" className="px-2.5 text-xs">
                    Last 5
                  </TabsTrigger>
                  <TabsTrigger value="10" className="px-2.5 text-xs">
                    Last 10
                  </TabsTrigger>
                </TabsList>
              </Tabs>
            </div>
          </div>

          {hasFilters ? (
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[11px] font-medium text-muted-foreground">Active:</span>
              {selectedPlayerName ? (
                <Badge variant="secondary" className="font-mono text-[10px]">
                  Player: {selectedPlayerName}
                </Badge>
              ) : null}
              {selectedMatchTitle ? (
                <Badge variant="secondary" className="font-mono text-[10px]">
                  Match: {selectedMatchTitle}
                </Badge>
              ) : null}
              {from ? (
                <Badge variant="secondary" className="font-mono text-[10px]">
                  From: {from}
                </Badge>
              ) : null}
              {to ? (
                <Badge variant="secondary" className="font-mono text-[10px]">
                  To: {to}
                </Badge>
              ) : null}
              {lastN !== 5 ? (
                <Badge variant="secondary" className="font-mono text-[10px]">
                  Form: Last {lastN}
                </Badge>
              ) : null}
            </div>
          ) : null}
        </CardContent>
      </Card>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-1.5">
            <CardTitle className="text-xs font-medium text-muted-foreground">Matches</CardTitle>
            <Trophy className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <p className="font-mono text-2xl font-bold tabular-nums">{data.matchCount}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {selectedPlayerName ?? 'Team-wide'} sample
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-1.5">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Batting Runs
            </CardTitle>
            <Activity className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <p className="font-mono text-2xl font-bold tabular-nums">{data.batting.runs}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Avg {data.batting.average} · SR {data.batting.strikeRate}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-1.5">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Bowling Wickets
            </CardTitle>
            <Target className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <p className="font-mono text-2xl font-bold tabular-nums">{data.bowling.wickets}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {data.bowling.overs} ov · Econ {data.bowling.economy}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-1.5">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Fielding Impact
            </CardTitle>
            <Shield className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <p className="font-mono text-2xl font-bold tabular-nums">{totalFielding}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {data.fielding.catches}C · {data.fielding.runOuts}RO · {data.fielding.stumpings}St
            </p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList className="w-full justify-start overflow-x-auto sm:w-auto">
          <TabsTrigger value="overview" className="gap-1.5">
            <BarChart3 className="h-3.5 w-3.5" />
            Overview
          </TabsTrigger>
          <TabsTrigger value="batting">Batting</TabsTrigger>
          <TabsTrigger value="bowling">Bowling</TabsTrigger>
          <TabsTrigger value="fielding">Fielding</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-semibold">Over-by-Over Run-Rate Worm</CardTitle>
                <CardDescription className="text-xs">
                  Team scoring pace comparison across Innings 1 and Innings 2.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <RunRateWormChart data={trends.data?.runRateWorm ?? []} />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-semibold">
                  Last {lastN} Matches Combined Form
                </CardTitle>
                <CardDescription className="text-xs">
                  Runs scored vs. wickets taken over the selected match window.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <PlayerFormChart data={trends.data?.playerForm ?? []} />
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="batting" className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="pb-1.5">
                <CardTitle className="text-xs font-medium text-muted-foreground">
                  Innings (Not Outs)
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="font-mono text-2xl font-bold tabular-nums">
                  {data.batting.innings}{' '}
                  <span className="text-sm font-normal text-muted-foreground">
                    ({data.batting.notOuts} NO)
                  </span>
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-1.5">
                <CardTitle className="text-xs font-medium text-muted-foreground">
                  Average / Strike Rate
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="font-mono text-2xl font-bold tabular-nums">
                  {data.batting.average}{' '}
                  <span className="text-sm font-normal text-muted-foreground">
                    / {data.batting.strikeRate}
                  </span>
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-1.5">
                <CardTitle className="text-xs font-medium text-muted-foreground">
                  Boundaries (4s / 6s)
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="font-mono text-2xl font-bold tabular-nums">
                  {data.batting.fours} / {data.batting.sixes}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {data.batting.boundaryPct}% boundary rate
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-1.5">
                <CardTitle className="text-xs font-medium text-muted-foreground">
                  Dot Ball %
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="font-mono text-2xl font-bold tabular-nums">
                  {data.batting.dotBallPct}%
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-semibold">Run Scoring Breakdown</CardTitle>
                <CardDescription className="text-xs">
                  Share of runs from 4s, 6s, and running between the wickets.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <BattingScoringSplitChart batting={data.batting} />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-semibold">Dismissal Breakdown</CardTitle>
                <CardDescription className="text-xs">
                  Distribution of dismissals by wicket type.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <DismissalBreakdownChart dismissals={data.batting.dismissals} />
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-semibold">Batting by Phase</CardTitle>
                <CardDescription className="text-xs">
                  Runs scored and strike rate across innings phases.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <BattingPhaseChart phases={data.batting.byPhase} />
                {data.batting.byPhase.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Phase</TableHead>
                        <TableHead className="text-right">Runs</TableHead>
                        <TableHead className="text-right">Balls</TableHead>
                        <TableHead className="text-right">SR</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.batting.byPhase.map((phase) => (
                        <TableRow key={phase.phaseName}>
                          <TableCell className="font-medium">{phase.phaseName}</TableCell>
                          <TableCell className="text-right font-mono tabular-nums">
                            {phase.runs}
                          </TableCell>
                          <TableCell className="text-right font-mono tabular-nums">
                            {phase.balls}
                          </TableCell>
                          <TableCell className="text-right font-mono font-semibold tabular-nums">
                            {phase.strikeRate}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : null}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-semibold">
                  Batting Form (Last {lastN} Matches)
                </CardTitle>
                <CardDescription className="text-xs">
                  Runs scored vs. balls faced across recent matches.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <BattingFormChart data={trends.data?.playerForm ?? []} />
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="bowling" className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="pb-1.5">
                <CardTitle className="text-xs font-medium text-muted-foreground">
                  Wickets & Overs
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="font-mono text-2xl font-bold tabular-nums">
                  {data.bowling.wickets}{' '}
                  <span className="text-sm font-normal text-muted-foreground">
                    ({data.bowling.overs} ov)
                  </span>
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-1.5">
                <CardTitle className="text-xs font-medium text-muted-foreground">
                  Runs Conceded
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="font-mono text-2xl font-bold tabular-nums">
                  {data.bowling.runsConceded}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-1.5">
                <CardTitle className="text-xs font-medium text-muted-foreground">
                  Economy / Dot Ball %
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="font-mono text-2xl font-bold tabular-nums">
                  {data.bowling.economy}{' '}
                  <span className="text-sm font-normal text-muted-foreground">
                    / {data.bowling.dotBallPct}%
                  </span>
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-1.5">
                <CardTitle className="text-xs font-medium text-muted-foreground">
                  Extras (Wd / NB)
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="font-mono text-2xl font-bold tabular-nums">
                  {data.bowling.extras.wides} / {data.bowling.extras.noBalls}
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-semibold">Bowling Control</CardTitle>
                <CardDescription className="text-xs">
                  Percentage of dot deliveries vs. scoring deliveries.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <BowlingControlChart bowling={data.bowling} />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-semibold">
                  Bowling Form (Last {lastN} Matches)
                </CardTitle>
                <CardDescription className="text-xs">
                  Wickets taken and economy rate over recent matches.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <BowlingFormChart data={trends.data?.playerForm ?? []} />
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-semibold">Bowling by Phase</CardTitle>
              <CardDescription className="text-xs">
                Runs conceded and economy rate across innings phases.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 lg:grid-cols-2">
              <BowlingPhaseChart phases={data.bowling.byPhase} />
              {data.bowling.byPhase.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Phase</TableHead>
                      <TableHead className="text-right">Overs</TableHead>
                      <TableHead className="text-right">Runs</TableHead>
                      <TableHead className="text-right">Wkts</TableHead>
                      <TableHead className="text-right">Econ</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.bowling.byPhase.map((phase) => (
                      <TableRow key={phase.phaseName}>
                        <TableCell className="font-medium">{phase.phaseName}</TableCell>
                        <TableCell className="text-right font-mono tabular-nums">
                          {phase.overs}
                        </TableCell>
                        <TableCell className="text-right font-mono tabular-nums">
                          {phase.runs}
                        </TableCell>
                        <TableCell className="text-right font-mono tabular-nums">
                          {phase.wickets}
                        </TableCell>
                        <TableCell className="text-right font-mono font-semibold tabular-nums">
                          {phase.economy}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : null}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="fielding" className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="pb-1.5">
                <CardTitle className="text-xs font-medium text-muted-foreground">Catches</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="font-mono text-2xl font-bold tabular-nums">{data.fielding.catches}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-1.5">
                <CardTitle className="text-xs font-medium text-muted-foreground">
                  Run Outs
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="font-mono text-2xl font-bold tabular-nums">{data.fielding.runOuts}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-1.5">
                <CardTitle className="text-xs font-medium text-muted-foreground">
                  Stumpings
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="font-mono text-2xl font-bold tabular-nums">
                  {data.fielding.stumpings}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-1.5">
                <CardTitle className="text-xs font-medium text-muted-foreground">
                  Total Dismissals
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="font-mono text-2xl font-bold tabular-nums">{totalFielding}</p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-semibold">Fielding Contributions</CardTitle>
              <CardDescription className="text-xs">
                Breakdown of catches, run outs, and stumpings recorded.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <FieldingBreakdownChart fielding={data.fielding} />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
