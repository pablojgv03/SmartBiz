'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Lightbulb, TrendingUp, AlertTriangle, Star, Cpu, Check } from 'lucide-react';
import { api } from '@/lib/api';
import type { ApiResponse, Insight } from '@/types';
import { Topbar } from '@/components/layout/topbar';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

const TYPE_CONFIG = {
  TREND: { icon: TrendingUp, label: 'Tendencia', style: 'bg-blue-500/10 text-blue-500 border-blue-500/20' },
  ALERT: { icon: AlertTriangle, label: 'Alerta', style: 'bg-orange-500/10 text-orange-500 border-orange-500/20' },
  RECOMMENDATION: { icon: Star, label: 'Recomendación', style: 'bg-purple-500/10 text-purple-500 border-purple-500/20' },
  PREDICTION: { icon: Cpu, label: 'Predicción', style: 'bg-cyan-500/10 text-cyan-500 border-cyan-500/20' },
};

const SEVERITY_DOT = {
  INFO: 'bg-blue-500',
  WARNING: 'bg-orange-500',
  SUCCESS: 'bg-emerald-500',
  CRITICAL: 'bg-red-500',
};

export default function InsightsPage() {
  const queryClient = useQueryClient();

  const { data: insights, isLoading } = useQuery({
    queryKey: ['insights'],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<Insight[]>>('/insights');
      return data.data;
    },
  });

  const generateMutation = useMutation({
    mutationFn: async () => {
      const { data } = await api.post<ApiResponse<{ generated: number }>>('/insights/generate');
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['insights'] });
    },
  });

  const markReadMutation = useMutation({
    mutationFn: async (id: string) => api.patch(`/insights/${id}/read`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['insights'] });
      queryClient.invalidateQueries({ queryKey: ['insights', 'unread'] });
    },
  });

  const markAllReadMutation = useMutation({
    mutationFn: async () => api.patch('/insights/read-all'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['insights'] });
      queryClient.invalidateQueries({ queryKey: ['insights', 'unread'] });
    },
  });

  const unreadCount = insights?.filter((i) => !i.isRead).length ?? 0;

  return (
    <div className="flex flex-col h-full">
      <Topbar title="Insights IA" />

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-xl font-semibold">Insights inteligentes</h2>
            <p className="text-sm text-muted-foreground mt-0.5">
              Análisis automático de tu negocio
              {unreadCount > 0 && (
                <span className="ml-2 rounded-full bg-primary px-2 py-0.5 text-xs text-primary-foreground">
                  {unreadCount} nuevos
                </span>
              )}
            </p>
          </div>
          <div className="flex gap-2">
            {unreadCount > 0 && (
              <button
                onClick={() => markAllReadMutation.mutate()}
                className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted transition-colors"
              >
                <Check className="h-3.5 w-3.5" />
                Marcar todos leídos
              </button>
            )}
            <button
              onClick={() => generateMutation.mutate()}
              disabled={generateMutation.isPending}
              className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50"
            >
              <Cpu className="h-3.5 w-3.5" />
              {generateMutation.isPending ? 'Analizando...' : 'Generar nuevos'}
            </button>
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-24 rounded-xl bg-muted animate-pulse" />
            ))}
          </div>
        ) : !insights?.length ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-16 text-center">
            <Lightbulb className="h-10 w-10 text-muted-foreground/50 mb-3" />
            <p className="text-sm font-medium">No hay insights disponibles</p>
            <p className="text-xs text-muted-foreground mt-1">
              Genera nuevos insights para analizar tu negocio
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {insights.map((insight) => {
              const config = TYPE_CONFIG[insight.type];
              const Icon = config.icon;
              return (
                <div
                  key={insight.id}
                  className={cn(
                    'rounded-xl border bg-card p-4 transition-opacity',
                    !insight.isRead ? 'border-border' : 'border-border/50 opacity-70',
                  )}
                >
                  <div className="flex items-start gap-3">
                    <div className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border', config.style)}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          {!insight.isRead && (
                            <span className={cn('h-1.5 w-1.5 rounded-full shrink-0', SEVERITY_DOT[insight.severity])} />
                          )}
                          <p className="text-sm font-semibold">{insight.title}</p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-xs text-muted-foreground">
                            {format(new Date(insight.createdAt), "d MMM", { locale: es })}
                          </span>
                          {!insight.isRead && (
                            <button
                              onClick={() => markReadMutation.mutate(insight.id)}
                              className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">{insight.message}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
