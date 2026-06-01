import { cn } from '@/lib/utils';
import type { GaugeLevel } from './liquidity.types';

type GaugeItemProps = {
  name: string;
  level: GaugeLevel;
  levelLabel: string;
  fillPct: number; // 0-100
  description?: string;
};

// สีแถบ gauge ตาม risk level
const fillBgByLevel: Record<GaugeLevel, string> = {
  high: 'bg-destructive',
  med:  'bg-[hsl(var(--chart-4))]',
  low:  'bg-[hsl(var(--chart-2))]',
};

const badgeBgByLevel: Record<GaugeLevel, string> = {
  high: 'bg-destructive/15 text-destructive',
  med:  'bg-[hsl(var(--chart-4))]/15 text-[hsl(var(--chart-4))]',
  low:  'bg-[hsl(var(--chart-2))]/15 text-[hsl(var(--chart-2))]',
};

export function GaugeItem({ name, level, levelLabel, fillPct, description }: GaugeItemProps) {
  const clampedPct = Math.min(100, Math.max(0, fillPct));

  return (
    <div
      className="rounded-lg border bg-card/50 p-3"
      role="meter"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={clampedPct}
      aria-label={name}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-foreground">{name}</span>
        <span className={cn('rounded px-1.5 py-0.5 text-[10px] font-bold uppercase', badgeBgByLevel[level])}>
          {levelLabel}
        </span>
      </div>
      <div className="mt-2 h-1 overflow-hidden rounded-full bg-muted">
        <div
          className={cn('h-full transition-all', fillBgByLevel[level])}
          style={{ width: `${clampedPct}%` }}
        />
      </div>
      {description && (
        <p className="mt-1.5 text-[10px] leading-snug text-muted-foreground">{description}</p>
      )}
    </div>
  );
}
