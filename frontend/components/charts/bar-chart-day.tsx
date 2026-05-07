'use client';

import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer,
} from 'recharts';

interface DayData { day: string; revenue: number; count: number }

const tooltipStyle = {
  background: 'var(--card)',
  border: '1px solid var(--border)',
  borderRadius: '8px',
  fontSize: '12px',
  color: 'var(--foreground)',
};
const axisStyle = { fontSize: 11, fill: 'var(--muted-foreground)' };

export function BarChartDay({ data }: { data: DayData[] }) {
  return (
    <ResponsiveContainer width="100%" height={256}>
      <BarChart data={data} margin={{ top: 4, right: 16, bottom: 0, left: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
        <XAxis dataKey="day" tick={axisStyle} tickLine={false} axisLine={false} />
        <YAxis
          yAxisId="revenue"
          orientation="left"
          tick={axisStyle}
          tickLine={false}
          axisLine={false}
          width={55}
          tickFormatter={(v) => `€${v >= 1000 ? `${(v / 1000).toFixed(1)}k` : v}`}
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
        <Bar yAxisId="revenue" dataKey="revenue" fill="var(--primary)" radius={[4, 4, 0, 0]} name="revenue" />
        <Bar yAxisId="count" dataKey="count" fill="var(--muted-foreground)" radius={[4, 4, 0, 0]} name="count" opacity={0.4} />
      </BarChart>
    </ResponsiveContainer>
  );
}
