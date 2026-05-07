'use client';

import { useQuery } from '@tanstack/react-query';
import { Euro, ShoppingCart, Users, TrendingUp } from 'lucide-react';
import { api } from '@/lib/api';
import type { ApiResponse, DashboardKpis } from '@/types';
import { KpiCard } from '@/components/dashboard/kpi-card';
import { RevenueChart } from '@/components/dashboard/revenue-chart';
import { TopProducts } from '@/components/dashboard/top-products';
import { RecentSales } from '@/components/dashboard/recent-sales';
import { Topbar } from '@/components/layout/topbar';
import { useAuthStore } from '@/store/auth.store';

function KpiSkeleton() {
  return (
    <div className="rounded-xl border border-border bg-card p-5 space-y-3 animate-pulse">
      <div className="flex justify-between">
        <div className="h-4 w-24 bg-muted rounded" />
        <div className="h-8 w-8 bg-muted rounded-lg" />
      </div>
      <div className="h-7 w-28 bg-muted rounded" />
      <div className="h-5 w-32 bg-muted rounded-full" />
    </div>
  );
}

export default function DashboardPage() {
  const user = useAuthStore((s) => s.user);

  const { data, isLoading } = useQuery({
    queryKey: ['analytics', 'dashboard'],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<DashboardKpis>>('/analytics/dashboard');
      return data.data;
    },
  });

  const fmt = (n: number) =>
    n.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <div className="flex flex-col h-full">
      <Topbar title="Dashboard" />

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* Greeting */}
        <div>
          <h2 className="text-xl font-semibold">
            Hola, {user?.firstName} 👋
          </h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            Aquí tienes el resumen de tu negocio este mes.
          </p>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
          {isLoading ? (
            Array.from({ length: 4 }).map((_, i) => <KpiSkeleton key={i} />)
          ) : data ? (
            <>
              <KpiCard
                title="Ingresos del mes"
                value={`€${fmt(data.revenue.current)}`}
                growth={data.revenue.growth}
                subtitle={`€${fmt(data.revenue.yearly)} este año`}
                icon={<Euro className="h-4 w-4" />}
              />
              <KpiCard
                title="Ventas del mes"
                value={data.sales.current.toLocaleString('es-ES')}
                growth={data.sales.growth}
                subtitle={`${data.sales.yearly} ventas este año`}
                icon={<ShoppingCart className="h-4 w-4" />}
              />
              <KpiCard
                title="Ticket medio"
                value={`€${fmt(data.avgTicket.current)}`}
                growth={data.avgTicket.growth}
                icon={<TrendingUp className="h-4 w-4" />}
              />
              <KpiCard
                title="Clientes"
                value={data.customers.total.toLocaleString('es-ES')}
                subtitle={`${data.products.active} productos activos`}
                icon={<Users className="h-4 w-4" />}
              />
            </>
          ) : null}
        </div>

        {/* Charts row */}
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
          <div className="xl:col-span-2">
            <RevenueChart />
          </div>
          <TopProducts />
        </div>

        {/* Recent sales */}
        <RecentSales sales={data?.recentSales ?? []} />
      </div>
    </div>
  );
}
