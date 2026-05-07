'use client';

import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import type { Sale } from '@/types';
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

export function RecentSales({ sales }: { sales: Sale[] }) {
  if (!sales.length) {
    return (
      <div className="rounded-xl border border-border bg-card p-5">
        <h2 className="text-sm font-semibold mb-4">Ventas recientes</h2>
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <p className="text-sm text-muted-foreground">No hay ventas registradas aún</p>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-border bg-card p-5 space-y-4">
      <h2 className="text-sm font-semibold">Ventas recientes</h2>
      <div className="space-y-2">
        {sales.map((sale) => (
          <div
            key={sale.id}
            className="flex items-center justify-between rounded-lg border border-border/50 px-3 py-2.5 hover:bg-muted/50 transition-colors"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-md bg-muted text-xs font-semibold text-muted-foreground">
                {sale._count?.items ?? sale.items?.length ?? 0}
              </div>
              <div>
                <p className="text-sm font-medium">{sale.reference}</p>
                <p className="text-xs text-muted-foreground">
                  {sale.customer
                    ? `${sale.customer.firstName} ${sale.customer.lastName}`
                    : 'Cliente anónimo'}{' '}
                  · {format(new Date(sale.soldAt), "d MMM, HH:mm", { locale: es })}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium', STATUS_STYLES[sale.status])}>
                {STATUS_LABELS[sale.status]}
              </span>
              <span className="text-sm font-semibold tabular-nums">
                €{Number(sale.total).toFixed(2)}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
