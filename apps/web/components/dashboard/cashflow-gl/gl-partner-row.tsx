'use client';

import { useTranslations } from 'next-intl';
import { GlMatrixCell } from './gl-matrix-cell';
import { Skeleton } from '@/components/ui/skeleton';
import { useCashflowPartners } from '@/lib/queries/useCashflowPartners';
import { useShiftContext } from '@/contexts/shift-context';
import { getCellForecastSources } from './forecast-enrichment';
import type { Granularity } from '@cashflow/shared-types';

type GlPartnerRowsProps = {
  glGroup: string;
  isInflow: boolean;
  periods: string[];
  type: 'actual' | 'forecast';
  scenario: string;
  from: string;
  to: string;
  granularity: Granularity;
  onPartnerClick: (partnerNo: string, partnerName: string, period: string | null) => void;
};

export function GlPartnerRows({
  glGroup,
  isInflow,
  periods,
  type,
  scenario,
  from,
  to,
  granularity,
  onPartnerClick,
}: GlPartnerRowsProps) {
  const t = useTranslations('CashflowGL');
  const { shiftedCellKeys } = useShiftContext();
  const q = useCashflowPartners({
    type,
    gl_group: glGroup,
    from,
    to,
    scenario,
    granularity,
    limit: 30,
  });

  const colSpan = periods.length + 2; // label col + period cols + total col

  if (q.isLoading) {
    return (
      <tr>
        <td colSpan={colSpan} className="py-2 pl-12 pr-2">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Skeleton className="h-3 w-36" />
            <span>{t('loadPartners')}</span>
          </div>
        </td>
      </tr>
    );
  }

  if (q.isError || !q.data) {
    return (
      <tr>
        <td colSpan={colSpan} className="py-2 pl-12 pr-2 text-xs text-destructive">
          {t('errorPartners')}
        </td>
      </tr>
    );
  }

  const partners = q.data.data.partners;

  if (partners.length === 0) {
    return (
      <tr>
        <td colSpan={colSpan} className="py-2 pl-12 pr-2 text-xs text-muted-foreground">
          {t('noPartners')}
        </td>
      </tr>
    );
  }

  return (
    <>
      {partners.map((p) => (
        <tr
          key={`${p.partner_no}-${p.direction}`}
          className="border-b border-border/20 bg-muted/10 hover:bg-accent/10"
        >
          {/* Partner name — sticky left; click opens popup for full range */}
          <td
            className="sticky left-0 z-10 cursor-pointer bg-inherit py-1 pl-12 pr-2 text-[11px] hover:bg-accent/30"
            onClick={() => onPartnerClick(p.partner_no, p.partner_name, null)}
          >
            <span className="text-foreground">{p.partner_name}</span>
            <span className="ml-1.5 text-muted-foreground">({p.partner_no})</span>
            <span className="ml-1.5 text-muted-foreground/60">· {t('items', { n: p.transaction_count })}</span>
          </td>

          {/* Per-period amounts — each cell click filters popup to that period */}
          {periods.map((period) => {
            const amt = p.amounts_by_period?.find((a) => a.period === period)?.amount ?? 0;
            const cellKey = `${p.partner_no}::${period}`;
            return (
              <GlMatrixCell
                key={period}
                amount={amt}
                isInflow={isInflow}
                isOutflow={!isInflow}
                level={2}
                isClickable
                isShifted={shiftedCellKeys.has(cellKey)}
                sourceTypes={
                  type === 'forecast'
                    ? getCellForecastSources({ glGroup, partnerNo: p.partner_no, period })
                    : undefined
                }
                onClick={() => onPartnerClick(p.partner_no, p.partner_name, period)}
              />
            );
          })}

          {/* Row total — click opens popup for full range */}
          <GlMatrixCell
            amount={p.total_amount}
            isInflow={isInflow}
            isOutflow={!isInflow}
            level={2}
            isClickable
            onClick={() => onPartnerClick(p.partner_no, p.partner_name, null)}
          />
        </tr>
      ))}
    </>
  );
}
