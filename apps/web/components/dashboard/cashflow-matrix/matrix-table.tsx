'use client';

import { useState, Fragment } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { cn } from '@/lib/utils';
import { isCurrentPeriod } from '@/lib/format';
import { GroupHeaderRow, CategoryRow } from './matrix-row';
import { MatrixSummaryRows } from './matrix-summary-rows';
import type { CashflowMatrix, CfGroupCode, SelectedCell } from './matrix.types';
import type { Granularity } from '@cashflow/shared-types';

type MatrixTableProps = {
  data: CashflowMatrix;
  granularity: Granularity;
  openingBalance: number;
  from: string;
  to: string;
  selected: SelectedCell | null;
  onSelectCell: (cell: SelectedCell) => void;
};

const GROUP_ORDER: CfGroupCode[] = ['OPERATING', 'INVESTING', 'FINANCING'];

function formatPeriodHeader(p: string, granularity: Granularity, locale: 'th' | 'en'): string {
  if (granularity === 'year') {
    return p; // 'YYYY'
  }
  if (granularity === 'day') {
    // 'YYYY-MM-DD' → day number only: '01', '15', etc.
    return p.split('-')[2] ?? p;
  }
  // month: 'YYYY-MM' → 'May 25' (en) / 'พ.ค. 68' (th)
  const [yr, mo] = p.split('-');
  const date = new Date(Date.UTC(Number(yr), Number(mo) - 1, 1));
  return new Intl.DateTimeFormat(locale === 'th' ? 'th-TH' : 'en-US', {
    timeZone: 'Asia/Bangkok',
    month: 'short',
    year: '2-digit',
  }).format(date);
}

export function MatrixTable({
  data,
  granularity,
  openingBalance,
  from,
  to,
  selected,
  onSelectCell,
}: MatrixTableProps) {
  const t = useTranslations('Matrix');
  const locale = useLocale() as 'th' | 'en';

  // Each group has independent expand state — default all expanded
  const [expanded, setExpanded] = useState<Record<string, boolean>>({
    OPERATING: true,
    INVESTING: true,
    FINANCING: true,
  });

  // Sort groups per canonical order; skip any missing groups
  const sortedGroups = GROUP_ORDER
    .map((g) => data.groups.find((grp) => grp.cf_group === g))
    .filter((g): g is NonNullable<typeof g> => g !== undefined);

  return (
    <div className="overflow-x-auto rounded-lg border bg-card">
      <table className="min-w-full border-collapse text-sm" role="grid">
        <thead className="sticky top-0 z-10 bg-muted/60 backdrop-blur">
          <tr className="border-b border-border">
            <th
              scope="col"
              className="sticky left-0 z-20 w-48 min-w-[12rem] bg-muted/60 px-2 py-2 text-left text-[10px] font-bold uppercase tracking-wider text-muted-foreground"
            >
              {t('colCategory')}
            </th>
            {data.periods.map((period) => {
              const isCurrent = isCurrentPeriod(period, granularity);
              return (
                <th
                  key={period}
                  scope="col"
                  className={cn(
                    'whitespace-nowrap px-2 py-2 text-right text-[10px] font-bold uppercase tracking-wider',
                    isCurrent
                      ? 'bg-primary/10 text-primary ring-1 ring-inset ring-primary/30'
                      : 'text-muted-foreground',
                  )}
                  title={isCurrent ? 'ปัจจุบัน / Current' : undefined}
                >
                  {isCurrent && <span className="mr-0.5 text-primary">▸</span>}
                  {formatPeriodHeader(period, granularity, locale)}
                </th>
              );
            })}
            <th
              scope="col"
              className="border-l border-border px-2 py-2 text-right text-[10px] font-bold uppercase tracking-wider text-muted-foreground"
            >
              {t('colTotal')}
            </th>
          </tr>
        </thead>

        <tbody>
          {sortedGroups.map((group) => {
            const code = group.cf_group as CfGroupCode;
            const isExpanded = expanded[code] ?? true;
            return (
              <Fragment key={`grp-${code}`}>
                <GroupHeaderRow
                  cfGroup={code}
                  subtotalByPeriod={group.subtotal_by_period}
                  periods={data.periods}
                  expanded={isExpanded}
                  onToggle={() =>
                    setExpanded((prev) => ({ ...prev, [code]: !isExpanded }))
                  }
                  selected={selected}
                  onSelectCell={onSelectCell}
                />
                {isExpanded &&
                  group.rows.map((row) => (
                    <CategoryRow
                      key={`row-${code}-${row.cf_category}`}
                      cfGroup={code}
                      row={row}
                      periods={data.periods}
                      from={from}
                      to={to}
                      scenario={data.scenario}
                      granularity={granularity}
                      selected={selected}
                      onSelectCell={onSelectCell}
                    />
                  ))}
              </Fragment>
            );
          })}

          {/* 5-row summary: Cash In / Out / Opening / Net / Closing */}
          <MatrixSummaryRows data={data} openingBalance={openingBalance} />
        </tbody>
      </table>
    </div>
  );
}
