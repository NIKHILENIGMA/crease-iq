'use client';

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {
  AnalyticsBattingOverviewDto,
  AnalyticsBattingPhaseDto,
  AnalyticsBowlingOverviewDto,
  AnalyticsBowlingPhaseDto,
  AnalyticsFieldingOverviewDto,
  PlayerFormPointDto,
} from '@/lib/validators/analytics';

function EmptyChart({ message }: { message: string }) {
  return (
    <div className="flex h-60 items-center justify-center rounded-lg border border-dashed text-xs text-muted-foreground">
      {message}
    </div>
  );
}

export function BattingScoringSplitChart({ batting }: { batting: AnalyticsBattingOverviewDto }) {
  if (batting.runs === 0) {
    return <EmptyChart message="No runs scored in this filter window yet." />;
  }

  const foursRuns = batting.fours * 4;
  const sixesRuns = batting.sixes * 6;
  const nonBoundaryRuns = Math.max(0, batting.runs - foursRuns - sixesRuns);

  const chartData = [
    { name: 'Fours (4s)', value: foursRuns, color: '#e11d48' },
    { name: 'Sixes (6s)', value: sixesRuns, color: '#10b981' },
    { name: 'Running / Other', value: nonBoundaryRuns, color: '#334155' },
  ].filter((d) => d.value > 0);

  return (
    <div className="h-60 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={chartData}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            innerRadius={52}
            outerRadius={82}
            paddingAngle={3}
          >
            {chartData.map((entry) => (
              <Cell key={entry.name} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip formatter={(value) => [`${value} runs`, 'Runs']} />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DismissalBreakdownChart({
  dismissals,
}: {
  dismissals: AnalyticsBattingOverviewDto['dismissals'];
}) {
  const chartData = [
    { type: 'Caught', count: dismissals.caught },
    { type: 'Bowled', count: dismissals.bowled },
    { type: 'LBW', count: dismissals.lbw },
    { type: 'Run Out', count: dismissals.runOut },
    { type: 'Stumped', count: dismissals.stumped },
    { type: 'Hit Wicket', count: dismissals.hitWicket },
  ];

  const total = chartData.reduce((sum, item) => sum + item.count, 0);
  if (total === 0) {
    return <EmptyChart message="No dismissals recorded in this filter window." />;
  }

  return (
    <div className="h-60 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={chartData}
          layout="vertical"
          margin={{ top: 8, right: 20, left: 16, bottom: 8 }}
        >
          <CartesianGrid strokeDasharray="3 3" opacity={0.25} horizontal={false} />
          <XAxis type="number" allowDecimals={false} fontSize={12} />
          <YAxis type="category" dataKey="type" width={72} fontSize={12} />
          <Tooltip formatter={(value) => [`${value}`, 'Dismissals']} />
          <Bar dataKey="count" name="Dismissals" fill="#e11d48" radius={[0, 4, 4, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function BattingPhaseChart({ phases }: { phases: AnalyticsBattingPhaseDto[] }) {
  if (phases.length === 0) {
    return <EmptyChart message="No batting phase data available yet." />;
  }

  return (
    <div className="h-60 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={phases} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
          <XAxis dataKey="phaseName" fontSize={12} />
          <YAxis yAxisId="runs" fontSize={12} />
          <YAxis yAxisId="sr" orientation="right" fontSize={12} />
          <Tooltip />
          <Legend />
          <Bar yAxisId="runs" dataKey="runs" name="Runs" fill="#e11d48" radius={[4, 4, 0, 0]} />
          <Line
            yAxisId="sr"
            type="monotone"
            dataKey="strikeRate"
            name="Strike Rate"
            stroke="#2563eb"
            strokeWidth={2}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

export function BattingFormChart({ data }: { data: PlayerFormPointDto[] }) {
  if (data.length === 0) {
    return <EmptyChart message="No recent batting form data available yet." />;
  }

  return (
    <div className="h-60 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
          <XAxis dataKey="matchDate" fontSize={11} />
          <YAxis fontSize={12} />
          <Tooltip
            labelFormatter={(_, payload) => {
              const point = payload?.[0]?.payload as PlayerFormPointDto | undefined;
              return point ? `${point.matchTitle} (${point.matchDate})` : '';
            }}
          />
          <Legend />
          <Area
            type="monotone"
            dataKey="runsScored"
            name="Runs Scored"
            stroke="#e11d48"
            fill="#e11d48"
            fillOpacity={0.18}
            strokeWidth={2}
          />
          <Area
            type="monotone"
            dataKey="ballsFaced"
            name="Balls Faced"
            stroke="#64748b"
            fill="#64748b"
            fillOpacity={0.1}
            strokeWidth={2}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function BowlingPhaseChart({ phases }: { phases: AnalyticsBowlingPhaseDto[] }) {
  if (phases.length === 0) {
    return <EmptyChart message="No bowling phase data available yet." />;
  }

  return (
    <div className="h-60 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={phases} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
          <XAxis dataKey="phaseName" fontSize={12} />
          <YAxis yAxisId="runs" fontSize={12} />
          <YAxis yAxisId="econ" orientation="right" fontSize={12} />
          <Tooltip />
          <Legend />
          <Bar
            yAxisId="runs"
            dataKey="runs"
            name="Runs Conceded"
            fill="#334155"
            radius={[4, 4, 0, 0]}
          />
          <Line
            yAxisId="econ"
            type="monotone"
            dataKey="economy"
            name="Economy"
            stroke="#e11d48"
            strokeWidth={2}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

export function BowlingControlChart({ bowling }: { bowling: AnalyticsBowlingOverviewDto }) {
  if (bowling.legalBalls === 0) {
    return <EmptyChart message="No bowling deliveries recorded in this filter window." />;
  }

  const dotPct = Number(bowling.dotBallPct.toFixed(1));
  const scoringPct = Number(Math.max(0, 100 - dotPct).toFixed(1));

  const chartData = [
    { name: 'Dot Balls %', value: dotPct, color: '#10b981' },
    { name: 'Scoring Balls %', value: scoringPct, color: '#e11d48' },
  ].filter((d) => d.value > 0);

  return (
    <div className="h-60 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={chartData}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            innerRadius={52}
            outerRadius={82}
            paddingAngle={3}
          >
            {chartData.map((entry) => (
              <Cell key={entry.name} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip formatter={(value) => [`${value}%`, 'Share']} />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

export function BowlingFormChart({ data }: { data: PlayerFormPointDto[] }) {
  if (data.length === 0) {
    return <EmptyChart message="No recent bowling form data available yet." />;
  }

  return (
    <div className="h-60 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
          <XAxis dataKey="matchDate" fontSize={11} />
          <YAxis yAxisId="wickets" allowDecimals={false} fontSize={12} />
          <YAxis yAxisId="econ" orientation="right" fontSize={12} />
          <Tooltip
            labelFormatter={(_, payload) => {
              const point = payload?.[0]?.payload as PlayerFormPointDto | undefined;
              return point ? `${point.matchTitle} (${point.matchDate})` : '';
            }}
          />
          <Legend />
          <Bar
            yAxisId="wickets"
            dataKey="wicketsTaken"
            name="Wickets Taken"
            fill="#10b981"
            radius={[4, 4, 0, 0]}
          />
          <Line
            yAxisId="econ"
            type="monotone"
            dataKey="economy"
            name="Economy"
            stroke="#f59e0b"
            strokeWidth={2}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

export function FieldingBreakdownChart({ fielding }: { fielding: AnalyticsFieldingOverviewDto }) {
  const total = fielding.catches + fielding.runOuts + fielding.stumpings;
  if (total === 0) {
    return <EmptyChart message="No fielding dismissals recorded in this filter window." />;
  }

  const chartData = [
    { name: 'Catches', count: fielding.catches, fill: '#e11d48' },
    { name: 'Run Outs', count: fielding.runOuts, fill: '#2563eb' },
    { name: 'Stumpings', count: fielding.stumpings, fill: '#10b981' },
  ];

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
          <XAxis dataKey="name" fontSize={12} />
          <YAxis allowDecimals={false} fontSize={12} />
          <Tooltip formatter={(value) => [`${value}`, 'Dismissals']} />
          <Bar dataKey="count" name="Dismissals" radius={[6, 6, 0, 0]}>
            {chartData.map((entry) => (
              <Cell key={entry.name} fill={entry.fill} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
