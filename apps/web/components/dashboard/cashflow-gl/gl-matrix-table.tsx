'use client';

import { Fragment } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { cn } from '@/lib/utils';
import { formatMonthYear, isCurrentPeriod } from '@/lib/format';
import { GlGroupRow } from './gl-group-row';
import { GlPartnerRows } from './gl-partner-row';
import { GlSummaryRows } from './gl-summary-rows';
import { computeSummary } from './gl-matrix.types';
import type { ByGlGroupResponse } from '@cashflow/shared-types';
import type { ExpansionState, SelectedPartner, Granularity } from './gl-matrix.types';

type GlMatrixTableProps = {
  data: ByGlGroupResponse;
  expansion: ExpansionState;
  onToggleGroup: (groupCode: string) => void;
  onPartnerClick: (partner: SelectedPartner) => void;
  type: 'actual' | 'forecast';
  scenario: string;
  from: string;
  to: string;
  granularity: Granularity;
};

function formatPeriodHeader(
  period: string,
  granularity: Granularity,
  locale: 'th' | 'en',
): string {
  if (granularity === 'day') {
    // period = 'YYYY-MM-DD' → show day number only
    return period.split('-')[2] ?? period;
  }
  if (granularity === 'month') {
    // period = 'YYYY-MM' → 'มี.ค. 2569' / 'Mar 2026'
    return formatMonthYear(`${period}-01`, locale);
  }
  // year → 'YYYY'
  return period;
}

export function GlMatrixTable({
  data,
  expansion,
  onToggleGroup,
  onPartnerClick,
  type,
  scenario,
  from,
  to,
  granularity,
}: GlMatrixTableProps) {
  const t = useTranslations('CashflowGL');
  const locale = useLocale() as 'th' | 'en';

  const { periods, groups } = data;
  const summary = computeSummary(groups, periods);

  return (
    <div className="overflow-x-auto rounded-lg border bg-card">
      <table
        className="w-full border-collapse text-xs"
        role="grid"
        aria-label={t('tableAriaLabel')}
      >
        {/* ── Column group for sticky first col ── */}
        <colgroup>
          <col style={{ minWidth: '180px', maxWidth: '260px' }} />
          {periods.map((p) => (
            <col key={p} style={{ minWidth: '72px' }} />
          ))}
          <col style={{ minWidth: '88px' }} />
        </colgroup>

        {/* ── Header ── */}
        <thead>
          <tr className="border-b-2 border-border bg-muted/50">
            <th
              scope="col"
              className="sticky left-0 z-20 bg-muted/50 px-2 py-2 text-left text-[10px] font-bold uppercase tracking-wider text-muted-foreground"
            >
              {t('colGroup')}
            </th>
            {periods.map((p) => {
              const isCurrent = isCurrentPeriod(p, granularity);
              return (
                <th
                  key={p}
                  scope="col"
                  className={cn(
                    'px-2 py-2 text-right text-[10px] font-semibold uppercase tracking-wider',
                    granularity === 'day' && 'min-w-[48px]',
                    isCurrent
                      ? 'bg-primary/10 text-primary ring-1 ring-inset ring-primary/30'
                      : 'text-muted-foreground',
                  )}
                  title={isCurrent ? 'ปัจจุบัน / Current' : undefined}
                >
                  {isCurrent && (
                    <span className="mr-0.5 text-primary">▸</span>
                  )}
                  {formatPeriodHeader(p, granularity, locale)}
                </th>
              );
            })}
            <th
              scope="col"
              className="px-2 py-2 text-right text-[10px] font-bold uppercase tracking-wider text-muted-foreground"
            >
              {t('colTotal')}
            </th>
          </tr>
        </thead>

        {/* ── Body ── */}
        <tbody>
          {groups.map((group) => {
            const isExpanded = expansion.groups[group.cf_group] ?? false;

            return (
              <Fragment key={group.cf_group}>
                {/* Level 1 — GL group row */}
                <GlGroupRow
                  group={group}
                  periods={periods}
                  expanded={isExpanded}
                  onToggle={() => onToggleGroup(group.cf_group)}
                  type={type}
                />

                {/* Level 2 — Partner rows (lazy-loaded on expand) */}
                {isExpanded && (
                  <GlPartnerRows
                    glGroup={group.cf_group}
                    isInflow={group.direction === 'INFLOW'}
                    periods={periods}
                    type={type}
                    scenario={scenario}
                    from={from}
                    to={to}
                    granularity={granularity}
                    onPartnerClick={(partnerNo, partnerName, period) =>
                      onPartnerClick({
                        partner_no: partnerNo,
                        partner_name: partnerName,
                        gl_group: group.cf_group,
                        period,
                      })
                    }
                  />
                )}
              </Fragment>
            );
          })}

          {/* ── Summary rows ── */}
          <GlSummaryRows summary={summary} periods={periods} />
        </tbody>
      </table>
    </div>
  );
}
