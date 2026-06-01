'use client';

import { useMemo } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import type { ForecastPipeline } from '@cashflow/shared-types';
import { useForecastPipeline } from '@/lib/queries/useForecast';
import { toBkkDateKey, formatMonthYear } from '@/lib/format';
import { CalendarDay, CalendarEmpty } from './calendar-day';
import { CalendarSkeleton } from './calendar-skeleton';
import { WidgetError } from '@/components/shared/widget-error';
import type { CalendarDayData } from './calendar.types';

export function PaymentCalendar() {
  const t = useTranslations('Calendar');
  const locale = useLocale() as 'th' | 'en';
  // D038: reuses useForecastPipeline — React Query deduplication = zero extra network call
  const query = useForecastPipeline();

  // Build day map from pipeline rows — memoised to avoid re-running on render
  const { dayMap, todayKey, year, month, daysInMonth, firstDow, maxAmount } = useMemo(() => {
    const today = new Date();
    const todayKey = toBkkDateKey(today);

    // Bangkok "today" year/month
    const bkkParts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Bangkok',
      year: 'numeric',
      month: '2-digit',
    }).formatToParts(today);
    const bkkMap: Record<string, string> = {};
    for (const { type, value } of bkkParts) bkkMap[type] = value;
    const year  = Number(bkkMap.year);
    const month = Number(bkkMap.month); // 1-based

    // days in this month
    const daysInMonth = new Date(year, month, 0).getDate();

    // day-of-week for 1st of month (0=Sun ... 6=Sat), resolved in Bangkok TZ
    const firstDow = new Date(
      Number(toBkkDateKey(new Date(year, month - 1, 1)).split('-')[0]),
      month - 1,
      1,
    ).getDay();

    // aggregate pipeline rows by forecast_date
    const dayMap: Record<string, CalendarDayData> = {};

    if (query.data) {
      const data = query.data.data as ForecastPipeline;
      for (const row of data.rows) {
        const key = row.forecast_date.substring(0, 10); // normalise to YYYY-MM-DD
        // only current month
        if (!key.startsWith(`${bkkMap.year}-${bkkMap.month}`)) continue;

        if (!dayMap[key]) dayMap[key] = { dateKey: key, inflow: 0, outflow: 0, count: 0 };
        if (row.direction === 'INFLOW')  dayMap[key].inflow  += row.amount;
        else                              dayMap[key].outflow += row.amount;
        dayMap[key].count++;
      }
    }

    // max single-day amount for proportional bars
    let maxAmount = 0;
    for (const d of Object.values(dayMap)) {
      maxAmount = Math.max(maxAmount, d.inflow, d.outflow);
    }

    return { dayMap, todayKey, year, month, daysInMonth, firstDow, maxAmount };
  }, [query.data]);

  if (query.isLoading) return <CalendarSkeleton />;
  if (query.isError || !query.data) {
    return <WidgetError onRetry={() => void query.refetch()} />;
  }

  const dayNames = t.raw('days') as string[];

  // month heading
  const monthHeading = formatMonthYear(
    `${year}-${String(month).padStart(2, '0')}-01`,
    locale,
  );

  // build grid cells: firstDow empties + 1..daysInMonth
  const cells: Array<{ type: 'empty'; key: string } | { type: 'day'; dayNum: number; key: string }> = [];
  for (let i = 0; i < firstDow; i++) {
    cells.push({ type: 'empty', key: `empty-${i}` });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({ type: 'day', dayNum: d, key: `day-${d}` });
  }

  return (
    <div className="space-y-3" aria-label={t('title')}>
      {/* month heading + legend */}
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold text-foreground">{monthHeading}</span>
        <div className="flex items-center gap-3 text-[10px] text-muted-foreground">
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-[hsl(var(--chart-2))]" />
            {t('inflow')}
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-destructive" />
            {t('outflow')}
          </span>
        </div>
      </div>

      {/* 7-col grid */}
      <div className="grid grid-cols-7 gap-1">
        {/* day name headers */}
        {dayNames.map((name) => (
          <div
            key={name}
            className="text-center text-[10px] font-medium text-muted-foreground py-1"
          >
            {name}
          </div>
        ))}

        {/* day cells */}
        {cells.map((cell) => {
          if (cell.type === 'empty') return <CalendarEmpty key={cell.key} />;
          const dayStr = String(cell.dayNum).padStart(2, '0');
          const monthStr = String(month).padStart(2, '0');
          const dateKey = `${year}-${monthStr}-${dayStr}`;
          return (
            <CalendarDay
              key={cell.key}
              dayNum={cell.dayNum}
              data={dayMap[dateKey]}
              isToday={dateKey === todayKey}
              locale={locale}
              maxAmount={maxAmount}
            />
          );
        })}
      </div>
    </div>
  );
}
