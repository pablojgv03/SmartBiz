'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, Plus, Package } from 'lucide-react';
import { api } from '@/lib/api';
import type { ApiResponse, PaginatedResponse, Product } from '@/types';
import { Topbar } from '@/components/layout/topbar';
import { cn } from '@/lib/utils';

export default function ProductsPage() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ['products', page, search],
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(page), limit: '15' });
      if (search) params.set('search', search);
      const { data } = await api.get<ApiResponse<PaginatedResponse<Product>>>(`/products?${params}`);
      return data.data;
    },
  });

  const stockLevel = (product: Product) => {
    if (product.stock <= 0) return { label: 'Sin stock', style: 'bg-red-500/10 text-red-500' };
    if (product.stock <= product.minStock) return { label: 'Stock bajo', style: 'bg-orange-500/10 text-orange-500' };
    return { label: 'En stock', style: 'bg-emerald-500/10 text-emerald-500' };
  };

  return (
    <div className="flex flex-col h-full">
      <Topbar title="Productos" />

      <div className="flex-1 overflow-y-auto p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold">Catálogo de productos</h2>
            <p className="text-sm text-muted-foreground mt-0.5">
              {data?.pagination.total ?? 0} productos activos
            </p>
          </div>
          <button className="flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors">
            <Plus className="h-4 w-4" />
            Nuevo producto
          </button>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Buscar por nombre o SKU..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="w-full rounded-lg border border-input bg-background py-2 pl-9 pr-4 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>

        {/* Table */}
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Producto</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Categoría</th>
                <th className="text-right px-4 py-3 text-xs font-medium text-muted-foreground">Precio</th>
                <th className="text-right px-4 py-3 text-xs font-medium text-muted-foreground">Stock</th>
                <th className="text-left px-4 py-3 text-xs font-medium text-muted-foreground">Estado</th>
              </tr>
            </thead>
            <tbody>
              {isLoading
                ? Array.from({ length: 8 }).map((_, i) => (
                    <tr key={i} className="border-b border-border/50">
                      <td className="px-4 py-3"><div className="h-4 w-40 bg-muted animate-pulse rounded" /></td>
                      <td className="px-4 py-3"><div className="h-4 w-20 bg-muted animate-pulse rounded" /></td>
                      <td className="px-4 py-3 text-right"><div className="h-4 w-16 bg-muted animate-pulse rounded ml-auto" /></td>
                      <td className="px-4 py-3 text-right"><div className="h-4 w-10 bg-muted animate-pulse rounded ml-auto" /></td>
                      <td className="px-4 py-3"><div className="h-5 w-20 bg-muted animate-pulse rounded-full" /></td>
                    </tr>
                  ))
                : data?.items.map((product) => {
                    const stock = stockLevel(product);
                    const margin = product.cost
                      ? ((product.price - product.cost) / product.price) * 100
                      : null;
                    return (
                      <tr key={product.id} className="border-b border-border/50 hover:bg-muted/30 transition-colors">
                        <td className="px-4 py-3">
                          <div>
                            <p className="font-medium">{product.name}</p>
                            {product.sku && (
                              <p className="text-xs text-muted-foreground font-mono">{product.sku}</p>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">{product.category ?? '—'}</td>
                        <td className="px-4 py-3 text-right">
                          <div>
                            <span className="font-medium tabular-nums">€{Number(product.price).toFixed(2)}</span>
                            {margin !== null && (
                              <p className="text-xs text-muted-foreground">{margin.toFixed(0)}% margen</p>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right font-medium tabular-nums">{product.stock}</td>
                        <td className="px-4 py-3">
                          <span className={cn('inline-flex rounded-full px-2 py-0.5 text-xs font-medium', stock.style)}>
                            {stock.label}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
            </tbody>
          </table>

          {!isLoading && !data?.items.length && (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Package className="h-8 w-8 text-muted-foreground/50 mb-2" />
              <p className="text-sm text-muted-foreground">No se encontraron productos</p>
            </div>
          )}
        </div>

        {/* Pagination */}
        {data && data.pagination.totalPages > 1 && (
          <div className="flex items-center justify-between text-sm">
            <p className="text-muted-foreground">
              Mostrando {(page - 1) * 15 + 1}–{Math.min(page * 15, data.pagination.total)} de {data.pagination.total}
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
