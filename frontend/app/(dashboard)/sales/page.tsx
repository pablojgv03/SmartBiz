'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, ShoppingCart } from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { api } from '@/lib/api';
import type { ApiResponse, PaginatedResponse, Sale } from '@/types';
import { Topbar } from '@/components/layout/topbar';
import { cn } from '@/lib/utils';

const STATUS_STYLES: Record<Sale['status'], string> = {
  COMPLETED: 'bg-emerald-500/10 text-emerald-500',
  PENDING: 'bg-yellow-500/10 text-yellow-500',
  CANCELLED: 'bg-red-500/10 text-red-500',
  REFUNDED: 'bg-blue-500/10 text-blue-500',
};

const STATUS_LABELS: Record<Sale['status'], string> = {
  COMPLETED: 'Completada',
  PENDING: 'Pendiente',
  CANCELLED: 'Cancelada',
  REFUNDED: 'Reembolsada',
};

export default function SalesPage() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ['sales', page, search],
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(page), limit: '20' });
      if (search) params.set('search', search);
      const { data } = await api.get<ApiResponse<PaginatedResponse<Sale>>>(`/sales?${params}`);
      return data.data;
    },
  });

  return (
    <div className="flex flex-col h-full">
      <Topbar title="Ventas" />

      <div className="flex-1 overflow-y-auto p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold">Historial de ventas</h2>
            <p className="text-sm text-muted-foreground mt-0.5">
              {data?.pagination.total ?? 0} ventas registradas
            </p>
          </div>
          <button className="flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors">
            <ShoppingCart className="h-4 w-4" />
            Nueva venta
          </button>
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Buscar por referencia o cliente..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="w-full rounded-lg border border-input bg-background py-2 pl-9 pr-4 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>

        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Referencia</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Cliente</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Fecha</th>
                <th className="text-right px-4 py-3 text-xs font-medium text-muted-foreground">Items</th>
                <th className="text-right px-4 py-3 text-xs font-medium text-muted-foreground">Total</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Estado</th>
              </tr>
            </thead>
            <tbody>
              {isLoading
                ? Array.from({ length: 10 }).map((_, i) => (
                    <tr key={i} className="border-b border-border/50">
                      {Array.from({ length: 6 }).map((_, j) => (
                        <td key={j} className="px-4 py-3">
                          <div className="h-4 bg-muted animate-pulse rounded" style={{ width: `${60 + j * 10}%` }} />
                        </td>
                      ))}
                    </tr>
                  ))
                : data?.items.map((sale) => (
                    <tr key={sale.id} className="border-b border-border/50 hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3 font-mono text-xs font-medium">{sale.reference}</td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {sale.customer
                          ? `${sale.customer.firstName} ${sale.customer.lastName}`
                          : 'Anónimo'}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground text-xs">
                        {format(new Date(sale.soldAt), "d MMM yyyy, HH:mm", { locale: es })}
                      </td>
                      <td className="px-4 py-3 text-right text-muted-foreground">
                        {sale._count?.items ?? sale.items?.length ?? 0}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums">
                        €{Number(sale.total).toFixed(2)}
                      </td>
                      <td className="px-4 py-3">
                        <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium', STATUS_STYLES[sale.status])}>
                          {STATUS_LABELS[sale.status]}
                        </span>
                      </td>
                    </tr>
                  ))}
            </tbody>
          </table>

          {!isLoading && !data?.items.length && (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <ShoppingCart className="h-8 w-8 text-muted-foreground/50 mb-2" />
              <p className="text-sm text-muted-foreground">No se encontraron ventas</p>
            </div>
          )}
        </div>

        {data && data.pagination.totalPages > 1 && (
          <div className="flex items-center justify-between text-sm">
            <p className="text-muted-foreground">
              {(page - 1) * 20 + 1}–{Math.min(page * 20, data.pagination.total)} de {data.pagination.total} ventas
            </p>
            <div className="flex gap-1">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="rounded-md border border-border px-3 py-1.5 text-xs hover:bg-muted disabled:opacity-50 transition-colors"
              >
                Anterior
              </button>
              <button
                onClick={() => setPage((p) => Math.min(data.pagination.totalPages, p + 1))}
                disabled={page === data.pagination.totalPages}
                className="rounded-md border border-border px-3 py-1.5 text-xs hover:bg-muted disabled:opacity-50 transition-colors"
              >
                Siguiente
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
