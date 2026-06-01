'use client';

import { ArrowUp, ArrowDown, Minus, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

type KpiCardProps = {
  label: string;
  value: string;
  subText?: string;
  trend?: 'up' | 'down' | 'flat';
  accent: 'info' | 'success' | 'danger' | 'neutral' | 'warning';
  icon?: LucideIcon;
};

// Border accent สีต่างกันตาม KPI type
const accentClasses: Record<KpiCardProps['accent'], string> = {
  info:    'border-l-4 border-l-[hsl(var(--chart-1))]',
  success: 'border-l-4 border-l-[hsl(var(--chart-2))]',
  danger:  'border-l-4 border-l-destructive',
  warning: 'border-l-4 border-l-[hsl(var(--chart-4))]',
  neutral: 'border-l-4 border-l-muted-foreground/30',
};

const valueColorClasses: Record<KpiCardProps['accent'], string> = {
  info:    'text-[hsl(var(--chart-1))]',
  success: 'text-[hsl(var(--chart-2))]',
  danger:  'text-destructive',
  warning: 'text-[hsl(var(--chart-4))]',
  neutral: 'text-foreground',
};

export function KpiCard({ label, value, subText, trend, accent, icon: Icon }: KpiCardProps) {
  return (
    <div className={cn('rounded-lg bg-card p-4 shadow-sm border', accentClasses[accent])}>
      <div className="flex items-center justify-between text-xs font-medium text-muted-foreground uppercase tracking-wide">
        <span>{label}</span>
        {Icon && <Icon className="h-3.5 w-3.5 opacity-60" />}
      </div>
      <div
        className={cn(
          'mt-2 text-2xl font-bold tabular-nums tracking-tight',
          valueColorClasses[accent],
        )}
      >
        {value}
      </div>
      {subText && (
        <div
          className={cn(
            'mt-1 flex items-center gap-1 text-xs',
            trend === 'up'
              ? 'text-[hsl(var(--chart-2))]'
              : trend === 'down'
                ? 'text-destructive'
                : 'text-muted-foreground',
          )}
        >
          {trend === 'up' && <ArrowUp className="h-3 w-3" />}
          {trend === 'down' && <ArrowDown className="h-3 w-3" />}
          {trend === 'flat' && <Minus className="h-3 w-3" />}
          <span>{subText}</span>
        </div>
      )}
    </div>
  );
}
