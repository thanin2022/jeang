'use client';

import { useTranslations, useLocale } from 'next-intl';
import { cn } from '@/lib/utils';
import { formatCompactTHB } from '@/lib/format';
import type { GlSummaryData } from './gl-matrix.types';

type SummaryRowsProps = {
  summary: GlSummaryData;
  periods: string[];
};

type SummaryRow = {
  label: string;
  byPeriod: Record<string, number>;
  total: number;
  color: 'in' | 'out' | 'neutral' | 'primary';
  bold?: boolean;
};

function colorClass(c: SummaryRow['color']): string {
  switch (c) {
    case 'in':      return 'text-[hsl(var(--chart-2))]';
    case 'out':     return 'text-destructive';
    case 'primary': return 'text-primary';
    default:        return 'text-foreground';
  }
}

export function GlSummaryRows({ summary, periods }: SummaryRowsProps) {
  const t = useTranslations('CashflowGL');
  const locale = useLocale() as 'th' | 'en';

  // Compute running opening/closing balance from net by period
  let running = 0; // opening balance (unknown from API — starts at 0)
  const openingByPeriod: Record<string, number> = {};
  const closingByPeriod: Record<string, number> = {};
  for (const p of periods) {
    openingByPeriod[p] = running;
    running += summary.netByPeriod[p] ?? 0;
    closingByPeriod[p] = running;
  }
  const closingTotal = running;

  const rows: SummaryRow[] = [
    {
      label: t('sumInflow'),
      byPeriod: summary.inflowByPeriod,
      total: summary.grandTotalInflow,
      color: 'in',
      bold: true,
    },
    {
      label: t('sumOutflow'),
      byPeriod: summary.outflowByPeriod,
      total: summary.grandTotalOutflow,
      color: 'out',
      bold: true,
    },
    {
      label: t('sumOpening'),
      byPeriod: openingByPeriod,
      total: 0,
      color: 'neutral',
    },
    {
      label: t('sumNet'),
      byPeriod: summary.netByPeriod,
      total: summary.grandNet,
      color: summary.grandNet >= 0 ? 'in' : 'out',
      bold: true,
    },
    {
      label: t('sumClosing'),
      byPeriod: closingByPeriod,
      total: closingTotal,
      color: 'primary',
      bold: true,
    },
  ];

  return (
    <>
      {rows.map((row, idx) => (
        <tr
          key={idx}
          className={cn(
            'border-t',
            idx === 0 && 'border-t-2 border-t-foreground/30',
            idx === rows.length - 1 && 'border-b-2 border-b-foreground/30 bg-primary/5',
            row.bold && 'bg-muted/20',
          )}
        >
          <td
            className={cn(
              'sticky left-0 z-10 bg-inherit px-2 py-1.5 text-xs',
              row.bold && 'font-bold',
              colorClass(row.color),
            )}
          >
            {row.label}
          </td>
          {periods.map((p) => {
            const v = row.byPeriod[p] ?? 0;
            if (v === 0) {
              return (
                <td
                  key={p}
                  role="gridcell"
                  className="px-2 py-1 text-right text-xs text-muted-foreground/40"
                >
                  —
                </td>
              );
            }
            return (
              <td
                key={p}
                role="gridcell"
                className={cn(
                  'px-2 py-1 text-right text-xs tabular-nums',
                  row.bold && 'font-bold',
                  colorClass(row.color),
                )}
              >
                {formatCompactTHB(v, locale).replace('฿', '')}
              </td>
            );
          })}
          <td
            role="gridcell"
            className={cn(
              'px-2 py-1 text-right tabular-nums',
              row.bold ? 'text-sm font-bold' : 'text-xs',
              colorClass(row.color),
            )}
          >
            {row.total !== 0 ? formatCompactTHB(row.total, locale).replace('฿', '') : '—'}
          </td>
        </tr>
      ))}
    </>
  );
}
