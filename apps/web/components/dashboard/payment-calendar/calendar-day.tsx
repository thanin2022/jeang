import { formatCompactTHB } from '@/lib/format';
import type { CalendarDayData } from './calendar.types';

type CalendarDayProps = {
  dayNum: number;
  data?: CalendarDayData;
  isToday: boolean;
  locale: 'th' | 'en';
  maxAmount: number; // used for proportional bar widths
};

export function CalendarDay({ dayNum, data, isToday, locale, maxAmount }: CalendarDayProps) {
  const hasData = data && (data.inflow > 0 || data.outflow > 0);
  const inflowPct  = maxAmount > 0 && data ? Math.max(8, (data.inflow  / maxAmount) * 100) : 0;
  const outflowPct = maxAmount > 0 && data ? Math.max(8, (data.outflow / maxAmount) * 100) : 0;

  const titleParts: string[] = [];
  if (data?.inflow)   titleParts.push(`+${formatCompactTHB(data.inflow, locale)}`);
  if (data?.outflow)  titleParts.push(`-${formatCompactTHB(data.outflow, locale)}`);
  const titleAttr = titleParts.join(' / ');

  return (
    <div
      className={`relative flex flex-col justify-between rounded-md border p-1.5 h-14 text-[11px] transition-colors
        ${isToday ? 'ring-2 ring-primary border-primary/50 bg-primary/5' : 'bg-card border-border/50'}
        ${hasData ? 'cursor-default' : 'opacity-50'}`}
      title={titleAttr || undefined}
    >
      {/* day number */}
      <span
        className={`self-end font-semibold leading-none ${
          isToday ? 'text-primary' : 'text-muted-foreground'
        }`}
      >
        {dayNum}
      </span>

      {/* amount bars */}
      {hasData && (
        <div className="space-y-0.5">
          {data!.inflow > 0 && (
            <div
              className="h-1 rounded-full bg-[hsl(var(--chart-2))]"
              style={{ width: `${inflowPct}%` }}
            />
          )}
          {data!.outflow > 0 && (
            <div
              className="h-1 rounded-full bg-destructive"
              style={{ width: `${outflowPct}%` }}
            />
          )}
        </div>
      )}
    </div>
  );
}

// Empty placeholder cell (before first day of month)
export function CalendarEmpty() {
  return <div className="h-14 rounded-md bg-muted/20 border border-dashed border-border/30" />;
}
