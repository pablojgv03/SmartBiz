'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import dynamic from 'next/dynamic';
import { api } from '@/lib/api';
import type { ApiResponse, RevenueDataPoint } from '@/types';
import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';

const AreaChartRevenue = dynamic(
  () => import('@/components/charts/area-chart-revenue').then((m) => m.AreaChartRevenue),
  { ssr: false, loading: () => <div className="h-full rounded-lg bg-muted animate-pulse" /> },
);

type Period = 'week' | 'month' | 'year';

const PERIODS: { label: string; value: Period }[] = [
  { label: '7D', value: 'week' },
  { label: '30D', value: 'month' },
  { label: '1A', value: 'year' },
];

function formatDate(dateStr: string, period: Period): string {
  try {
    const date = parseISO(dateStr);
    if (period === 'year') return format(date, 'MMM', { locale: es });
    if (period === 'week') return format(date, 'EEE', { locale: es });
    return format(date, 'd MMM', { locale: es });
  } catch {
    return dateStr;
  }
}

export function RevenueChart() {
  const [period, setPeriod] = useState<Period>('month');

  const { data, isLoading } = useQuery({
    queryKey: ['analytics', 'revenue', period],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<RevenueDataPoint[]>>(`/analytics/revenue?period=${period}`);
      return data.data;
    },
  });

  const chartData = data?.map((d) => ({
    ...d,
    label: formatDate(d.date, period),
  })) ?? [];

  const totalRevenue = data?.reduce((sum, d) => sum + d.revenue, 0) ?? 0;

  return (
    <div className="rounded-xl border border-border bg-card p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold">Ingresos</h2>
          <p className="text-2xl font-semibold tracking-tight mt-1">
            €{totalRevenue.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
        </div>
        <div className="flex items-center gap-1 rounded-lg border border-border p-1">
          {PERIODS.map(({ label, value }) => (
            <button
              key={value}
              onClick={() => setPeriod(value)}
              className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                period === value
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="h-52 rounded-lg bg-muted animate-pulse" />
      ) : (
        <AreaChartRevenue data={chartData} />
      )}
    </div>
  );
}
