'use client';

import { useQuery } from '@tanstack/react-query';
import dynamic from 'next/dynamic';
import { TrendingUp, Clock, Calendar, BarChart3 } from 'lucide-react';
import { api } from '@/lib/api';
import type { ApiResponse, DashboardKpis } from '@/types';
import { Topbar } from '@/components/layout/topbar';

const BarChartDay = dynamic(
  () => import('@/components/charts/bar-chart-day').then((m) => m.BarChartDay),
  { ssr: false, loading: () => <div className="h-full bg-muted animate-pulse rounded-lg" /> },
);

const LineChartHour = dynamic(
  () => import('@/components/charts/line-chart-hour').then((m) => m.LineChartHour),
  { ssr: false, loading: () => <div className="h-full bg-muted animate-pulse rounded-lg" /> },
);

interface DayData { day: string; revenue: number; count: number }
interface HourData { hour: number; label: string; revenue: number; count: number }

function StatCard({ label, value, sub, icon }: { label: string; value: string; sub?: string; icon: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted-foreground font-medium">{label}</span>
        <div className="text-muted-foreground">{icon}</div>
      </div>
      <p className="text-xl font-semibold tracking-tight">{value}</p>
      {sub && <p className="text-xs text-muted-foreground">{sub}</p>}
    </div>
  );
}

export default function AnalyticsPage() {
  const { data: byDay, isLoading: loadingDay } = useQuery({
    queryKey: ['analytics', 'by-day'],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<DayData[]>>('/analytics/by-day');
      return data.data;
    },
  });

  const { data: byHour, isLoading: loadingHour } = useQuery({
    queryKey: ['analytics', 'by-hour'],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<HourData[]>>('/analytics/by-hour');
      return data.data;
    },
  });

  const { data: kpis } = useQuery({
    queryKey: ['analytics', 'dashboard'],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<DashboardKpis>>('/analytics/dashboard');
      return data.data;
    },
  });

  const bestDay = byDay?.reduce((a, b) => (b.revenue > a.revenue ? b : a), byDay[0]);
  const totalDayRevenue = byDay?.reduce((s, d) => s + d.revenue, 0) ?? 0;
  const bestDayPct = bestDay && totalDayRevenue > 0 ? ((bestDay.revenue / totalDayRevenue) * 100).toFixed(0) : '—';
  const peakHour = byHour?.reduce((a, b) => (b.revenue > a.revenue ? b : a), byHour[0]);
  const totalSales30d = byDay?.reduce((s, d) => s + d.count, 0) ?? 0;
  const avgDailyRevenue = totalDayRevenue > 0 ? totalDayRevenue / 30 : 0;

  return (
    <div className="flex flex-col h-full">
      <Topbar title="Analytics" />

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        <div>
          <h2 className="text-xl font-semibold">Análisis de rendimiento</h2>
          <p className="text-sm text-muted-foreground mt-0.5">Últimos 30 días</p>
        </div>

        {/* Stat cards */}
        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
          <StatCard
            label="Ingresos 30 días"
            value={`€${totalDayRevenue.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
            sub={`€${avgDailyRevenue.toFixed(2)}/día promedio`}
            icon={<TrendingUp className="h-4 w-4" />}
          />
          <StatCard
            label="Ventas 30 días"
            value={totalSales30d.toLocaleString('es-ES')}
            sub={kpis ? `Ticket medio: €${kpis.avgTicket.current.toFixed(2)}` : undefined}
            icon={<BarChart3 className="h-4 w-4" />}
          />
          <StatCard
            label="Mejor día"
            value={bestDay?.day ?? '—'}
            sub={bestDay ? `${bestDayPct}% de los ingresos semanales` : undefined}
            icon={<Calendar className="h-4 w-4" />}
          />
          <StatCard
            label="Hora pico"
            value={peakHour?.label ?? '—'}
            sub={peakHour ? `€${peakHour.revenue.toFixed(2)} en ese horario` : undefined}
            icon={<Clock className="h-4 w-4" />}
          />
        </div>

        {/* Bar chart */}
        <div className="rounded-xl border border-border bg-card p-5 space-y-4">
          <div>
            <h3 className="text-sm font-semibold">Ingresos por día de la semana</h3>
            <p className="text-xs text-muted-foreground mt-0.5">Distribución de ventas e ingresos por jornada</p>
          </div>
          {loadingDay ? (
            <div className="h-64 bg-muted animate-pulse rounded-lg" />
          ) : byDay?.length ? (
            <BarChartDay data={byDay} />
          ) : (
            <div className="flex h-64 items-center justify-center text-sm text-muted-foreground">Sin datos</div>
          )}
        </div>

        {/* Line chart */}
        <div className="rounded-xl border border-border bg-card p-5 space-y-4">
          <div>
            <h3 className="text-sm font-semibold">Actividad por hora del día</h3>
            <p className="text-xs text-muted-foreground mt-0.5">Ingresos y volumen de ventas por franja horaria</p>
          </div>
          {loadingHour ? (
            <div className="h-64 bg-muted animate-pulse rounded-lg" />
          ) : byHour?.length ? (
            <LineChartHour data={byHour} />
          ) : (
            <div className="flex h-64 items-center justify-center text-sm text-muted-foreground">Sin datos</div>
          )}
        </div>

        {/* Day breakdown table */}
        {byDay && byDay.length > 0 && (
          <div className="rounded-xl border border-border bg-card p-5 space-y-4">
            <h3 className="text-sm font-semibold">Desglose por día</h3>
            <div className="overflow-hidden rounded-lg border border-border">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/50">
                    <th className="text-left px-4 py-2.5 text-xs font-medium text-muted-foreground">Día</th>
                    <th className="text-right px-4 py-2.5 text-xs font-medium text-muted-foreground">Ingresos</th>
                    <th className="text-right px-4 py-2.5 text-xs font-medium text-muted-foreground">Nº ventas</th>
                    <th className="text-right px-4 py-2.5 text-xs font-medium text-muted-foreground">Ticket medio</th>
                    <th className="text-right px-4 py-2.5 text-xs font-medium text-muted-foreground">% del total</th>
                  </tr>
                </thead>
                <tbody>
                  {byDay.map((d) => {
                    const pct = totalDayRevenue > 0 ? (d.revenue / totalDayRevenue) * 100 : 0;
                    const avg = d.count > 0 ? d.revenue / d.count : 0;
                    const isBest = d.day === bestDay?.day;
                    return (
                      <tr key={d.day} className="border-b border-border/50 hover:bg-muted/30 transition-colors">
                        <td className="px-4 py-2.5 font-medium">
                          {d.day}
                          {isBest && <span className="ml-2 text-xs text-emerald-500 font-medium">★ mejor</span>}
                        </td>
                        <td className="px-4 py-2.5 text-right tabular-nums font-medium">€{d.revenue.toFixed(2)}</td>
                        <td className="px-4 py-2.5 text-right tabular-nums text-muted-foreground">{d.count}</td>
                        <td className="px-4 py-2.5 text-right tabular-nums text-muted-foreground">€{avg.toFixed(2)}</td>
                        <td className="px-4 py-2.5 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <div className="w-16 h-1.5 bg-muted rounded-full overflow-hidden">
                              <div className="h-full bg-primary rounded-full" style={{ width: `${pct}%` }} />
                            </div>
                            <span className="text-xs text-muted-foreground tabular-nums w-8">{pct.toFixed(0)}%</span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
