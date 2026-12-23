'use client';

import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { PlayerFormPointDto } from '@/lib/validators/analytics';

export function PlayerFormChart({ data }: { data: PlayerFormPointDto[] }) {
  if (data.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center rounded-lg border border-dashed text-xs text-muted-foreground">
        No recent match form data available yet.
      </div>
    );
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
          <XAxis dataKey="matchDate" fontSize={11} />
          <YAxis yAxisId="runs" fontSize={12} />
          <YAxis yAxisId="wickets" orientation="right" allowDecimals={false} fontSize={12} />
          <Tooltip
            labelFormatter={(_, payload) => {
              const point = payload?.[0]?.payload as PlayerFormPointDto | undefined;
              return point ? `${point.matchTitle} (${point.matchDate})` : '';
            }}
          />
          <Legend />
          <Bar
            yAxisId="runs"
            dataKey="runsScored"
            name="Runs Scored"
            fill="#2563eb"
            radius={[4, 4, 0, 0]}
          />
          <Line
            yAxisId="wickets"
            type="monotone"
            dataKey="wicketsTaken"
            name="Wickets Taken"
            stroke="#f59e0b"
            strokeWidth={2}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
