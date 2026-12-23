'use client';

import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { RunRateWormPointDto } from '@/lib/validators/analytics';

export function RunRateWormChart({ data }: { data: RunRateWormPointDto[] }) {
  if (data.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center rounded-lg border border-dashed text-xs text-muted-foreground">
        No over-by-over deliveries recorded for this match yet.
      </div>
    );
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
          <XAxis dataKey="overNumber" tickFormatter={(v) => `Ov ${v}`} fontSize={12} />
          <YAxis fontSize={12} />
          <Tooltip
            formatter={(value, name) => [
              typeof value === 'number' ? value.toFixed(2) : String(value ?? ''),
              name === 'innings1RunRate' ? 'Innings 1 RR' : 'Innings 2 RR',
            ]}
            labelFormatter={(label) => `Over ${label}`}
          />
          <Legend
            formatter={(value) => (value === 'innings1RunRate' ? 'Innings 1 RR' : 'Innings 2 RR')}
          />
          <Line
            type="monotone"
            dataKey="innings1RunRate"
            stroke="#2563eb"
            strokeWidth={2}
            dot={false}
            connectNulls={false}
          />
          <Line
            type="monotone"
            dataKey="innings2RunRate"
            stroke="#10b981"
            strokeWidth={2}
            dot={false}
            connectNulls={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
