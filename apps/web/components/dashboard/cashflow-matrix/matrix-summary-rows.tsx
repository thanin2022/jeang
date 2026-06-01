'use client';

import { useTranslations, useLocale } from 'next-intl';
import { cn } from '@/lib/utils';
import { formatCompactTHB } from '@/lib/format';
import type { CashflowMatrix } from './matrix.types';

type MatrixSummaryRowsProps = {
  data: CashflowMatrix;
  openingBalance: number;
};

type SummaryRow = {
  label: string;
  values: Record<string, number>;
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

export function MatrixSummaryRows({ data, openingBalance }: MatrixSummaryRowsProps) {
  const t = useTranslations('Matrix');
  const locale = useLocale() as 'th' | 'en';

  // ── Compute Cash In / Cash Out per period ────────────────────────────────
  // Split group subtotals by sign: positive → inflow, negative → outflow
  const inflowByPeriod: Record<string, number> = {};
  const outflowByPeriod: Record<string, number> = {};

  for (const g of data.groups) {
    for (const s of g.subtotal_by_period) {
      if (s.amount > 0) {
        inflowByPeriod[s.period] = (inflowByPeriod[s.period] ?? 0) + s.amount;
      } else if (s.amount < 0) {
        outflowByPeriod[s.period] = (outflowByPeriod[s.period] ?? 0) + s.amount;
      }
    }
  }

  // ── Running balance ───────────────────────────────────────────────────────
  // Use server-computed net (totals_by_period) for accuracy
  let running = openingBalance;
  const openingByPeriod: Record<string, number> = {};
  const netByPeriod: Record<string, number> = {};
  const closingByPeriod: Record<string, number> = {};

  for (const period of data.periods) {
    openingByPeriod[period] = running;
    const net = data.totals_by_period.find((p) => p.period === period)?.net ?? 0;
    netByPeriod[period] = net;
    running += net;
    closingByPeriod[period] = running;
  }

  const grandIn  = Object.values(inflowByPeriod).reduce((s, v) => s + v, 0);
  const grandOut = Object.values(outflowByPeriod).reduce((s, v) => s + v, 0);
  const grandNet = grandIn + grandOut;  // outflow is negative

  const rows: SummaryRow[] = [
    {
      label:  t('summaryInflow'),
      values: inflowByPeriod,
      total:  grandIn,
      color:  'in',
      bold:   true,
    },
    {
      label:  t('summaryOutflow'),
      values: outflowByPeriod,
      total:  grandOut,
      color:  'out',
      bold:   true,
    },
    {
      label:  t('summaryOpening'),
      values: openingByPeriod,
      total:  openingBalance,
      color:  'neutral',
    },
    {
      label:  t('summaryNet'),
      values: netByPeriod,
      total:  grandNet,
      color:  grandNet >= 0 ? 'in' : 'out',
      bold:   true,
    },
    {
      label:  t('summaryClosing'),
      values: closingByPeriod,
      total:  running,
      color:  'primary',
      bold:   true,
    },
  ];

  return (
    <>
      {rows.map((row, idx) => (
        <tr
          key={row.label}
          className={cn(
            'border-t',
            idx === 0 && 'border-t-2 border-t-foreground/30',
            idx === rows.length - 1 && 'border-b-2 border-b-foreground/30 bg-primary/5',
            row.bold && 'bg-muted/20',
          )}
        >
          <td
            className={cn(
              'sticky left-0 z-[1] bg-inherit px-2 py-1.5 text-xs',
              row.bold && 'font-bold',
              colorClass(row.color),
            )}
          >
            {row.label}
          </td>
          {data.periods.map((p) => {
            const v = row.values[p] ?? 0;
            if (v === 0) {
              return (
                <td key={p} className="px-2 py-1 text-right text-xs text-muted-foreground/40">
                  —
                </td>
              );
            }
            return (
              <td
                key={p}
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
            className={cn(
              'border-l border-border px-2 py-1 text-right tabular-nums',
              row.bold ? 'text-sm font-bold' : 'text-xs',
              colorClass(row.color),
            )}
          >
            {formatCompactTHB(row.total, locale).replace('฿', '')}
          </td>
        </tr>
      ))}
    </>
  );
}
