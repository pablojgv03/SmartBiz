'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { ApiResponse, TopProduct } from '@/types';

export function TopProducts() {
  const { data, isLoading } = useQuery({
    queryKey: ['analytics', 'top-products'],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<TopProduct[]>>('/analytics/top-products?limit=5');
      return data.data;
    },
  });

  const maxRevenue = data?.[0]?.totalRevenue ?? 1;

  return (
    <div className="rounded-xl border border-border bg-card p-5 space-y-4">
      <h2 className="text-sm font-semibold">Productos más vendidos</h2>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="space-y-1.5">
              <div className="flex justify-between">
                <div className="h-3.5 w-32 bg-muted animate-pulse rounded" />
                <div className="h-3.5 w-16 bg-muted animate-pulse rounded" />
              </div>
              <div className="h-1.5 bg-muted animate-pulse rounded-full" />
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {data?.map((item, index) => {
            const percentage = (item.totalRevenue / maxRevenue) * 100;
            return (
              <div key={item.product.id} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground w-4">{index + 1}</span>
                    <span className="font-medium truncate max-w-[160px]">{item.product.name}</span>
                  </div>
                  <span className="text-muted-foreground text-xs shrink-0">
                    €{item.totalRevenue.toLocaleString('es-ES', { maximumFractionDigits: 0 })}
                  </span>
                </div>
                <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary rounded-full transition-all duration-500"
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
