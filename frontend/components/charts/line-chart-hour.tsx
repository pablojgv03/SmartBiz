'use client';

import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer,
} from 'recharts';

interface HourData { hour: number; label: string; revenue: number; count: number }

const tooltipStyle = {
  background: 'var(--card)',
  border: '1px solid var(--border)',
  borderRadius: '8px',
  fontSize: '12px',
  color: 'var(--foreground)',
};
const axisStyle = { fontSize: 11, fill: 'var(--muted-foreground)' };

export function LineChartHour({ data }: { data: HourData[] }) {
  return (
    <ResponsiveContainer width="100%" height={256}>
      <LineChart data={data} margin={{ top: 4, right: 16, bottom: 0, left: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
        <XAxis dataKey="label" tick={axisStyle} tickLine={false} axisLine={false} />
        <YAxis
          yAxisId="revenue"
          orientation="left"
          tick={axisStyle}
          tickLine={false}
          axisLine={false}
          width={55}
          tickFormatter={(v) => `€${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`}
        />
        <YAxis
          yAxisId="count"
          orientation="right"
          tick={axisStyle}
          tickLine={false}
          axisLine={false}
          width={35}
        />
        <Tooltip
          contentStyle={tooltipStyle}
          formatter={(v, name) => [
            name === 'revenue' ? `€${Number(v).toFixed(2)}` : `${v} ventas`,
            name === 'revenue' ? 'Ingresos' : 'Nº ventas',
          ]}
          labelStyle={{ color: 'var(--muted-foreground)' }}
        />
        <Legend formatter={(v) => (v === 'revenue' ? 'Ingresos' : 'Nº ventas')} wrapperStyle={{ fontSize: '12px' }} />
        <Line yAxisId="revenue" type="monotone" dataKey="revenue" stroke="var(--primary)" strokeWidth={2} dot={false} activeDot={{ r: 4 }} name="revenue" />
        <Line yAxisId="count" type="monotone" dataKey="count" stroke="var(--muted-foreground)" strokeWidth={1.5} dot={false} strokeDasharray="4 4" name="count" />
      </LineChart>
    </ResponsiveContainer>
  );
}
