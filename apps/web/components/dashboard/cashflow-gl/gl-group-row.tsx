'use client';

import { ChevronDown, ChevronRight } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { cn } from '@/lib/utils';
import { GlMatrixCell } from './gl-matrix-cell';
import { getCellForecastSources } from './forecast-enrichment';
import type { GlGroupRow } from '@cashflow/shared-types';

type GroupRowProps = {
  group: GlGroupRow;
  periods: string[];
  expanded: boolean;
  onToggle: () => void;
  /** When 'forecast', cells receive source-type colouring */
  type?: 'actual' | 'forecast';
};

export function GlGroupRow({ group, periods, expanded, onToggle, type }: GroupRowProps) {
  const t = useTranslations('CashflowGL');
  const isInflow = group.direction === 'INFLOW';

  return (
    <tr
      className={cn(
        'cursor-pointer border-b border-border bg-muted/30 font-semibold hover:bg-muted/50',
        isInflow
          ? 'border-l-2 border-l-[hsl(var(--chart-2))]'
          : 'border-l-2 border-l-destructive',
      )}
      onClick={onToggle}
    >
      <td className="sticky left-0 z-10 bg-inherit px-2 py-1.5 text-xs">
        <button
          type="button"
          aria-expanded={expanded}
          aria-label={expanded ? t('collapseGroup') : t('expandGroup')}
          className="inline-flex items-center gap-1.5 text-left"
          style={{ color: group.color_hex }}
        >
          {expanded ? (
            <ChevronDown className="h-3.5 w-3.5 shrink-0" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5 shrink-0" />
          )}
          <span className="font-bold">{group.cf_group}</span>
          <span className="ml-1 font-medium text-foreground">{group.cf_group_name_th}</span>
        </button>
      </td>
      {periods.map((p) => {
        const v = group.amounts_by_period.find((a) => a.period === p)?.amount ?? 0;
        return (
          <GlMatrixCell
            key={p}
            amount={v}
            isInflow={isInflow}
            isOutflow={!isInflow}
            level={1}
            sourceTypes={
              type === 'forecast'
                ? getCellForecastSources({ glGroup: group.cf_group, period: p })
                : undefined
            }
          />
        );
      })}
      {/* Total column — no per-period source colour */}
      <GlMatrixCell amount={group.total} isInflow={isInflow} isOutflow={!isInflow} level={1} />
    </tr>
  );
}
