import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { cn } from '@/lib/utils';

interface KpiCardProps {
  title: string;
  value: string;
  growth?: number;
  subtitle?: string;
  icon: React.ReactNode;
}

export function KpiCard({ title, value, growth, subtitle, icon }: KpiCardProps) {
  const isPositive = (growth ?? 0) > 0;
  const isNeutral = growth === 0 || growth === undefined;

  return (
    <div className="rounded-xl border border-border bg-card p-5 space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-sm text-muted-foreground font-medium">{title}</span>
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted text-muted-foreground">
          {icon}
        </div>
      </div>

      <div className="space-y-1">
        <div className="text-2xl font-semibold tracking-tight">{value}</div>
        {subtitle && (
          <div className="text-xs text-muted-foreground">{subtitle}</div>
        )}
      </div>

      {growth !== undefined && (
        <div className={cn(
          'inline-flex items-center gap-1 text-xs font-medium rounded-full px-2 py-0.5',
          isNeutral ? 'bg-muted text-muted-foreground' :
          isPositive ? 'bg-emerald-500/10 text-emerald-500' : 'bg-red-500/10 text-red-500',
        )}>
          {isNeutral ? <Minus className="h-3 w-3" /> :
           isPositive ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
          {isNeutral ? '0%' : `${isPositive ? '+' : ''}${growth}%`}
          <span className="text-muted-foreground font-normal ml-0.5">vs mes anterior</span>
        </div>
      )}
    </div>
  );
}
