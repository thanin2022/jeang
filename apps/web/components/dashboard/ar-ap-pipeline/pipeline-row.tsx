import { useTranslations } from 'next-intl';
import { formatCompactTHB } from '@/lib/format';
import type { ForecastSummaryBySource } from '@cashflow/shared-types';

type PipelineRowProps = {
  row: ForecastSummaryBySource;
  locale: 'th' | 'en';
};

export function PipelineRow({ row, locale }: PipelineRowProps) {
  const t = useTranslations('Pipeline');
  const isInflow = row.direction === 'INFLOW';

  return (
    <div className="flex items-center justify-between py-2 border-b border-border/40 last:border-0">
      <div className="flex items-center gap-2 min-w-0">
        {/* direction badge */}
        <span
          className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
            isInflow
              ? 'bg-[hsl(var(--chart-2)/0.15)] text-[hsl(var(--chart-2))]'
              : 'bg-destructive/10 text-destructive'
          }`}
        >
          {isInflow ? t('inflow') : t('outflow')}
        </span>
        {/* source label */}
        <span className="text-sm text-foreground truncate">
          {t(`source_${row.source}` as Parameters<typeof t>[0])}
        </span>
      </div>

      <div className="flex items-center gap-3 shrink-0 ml-2">
        <span className="text-[11px] text-muted-foreground">
          {t('items', { n: row.count })}
        </span>
        <span className="text-sm font-semibold tabular-nums text-foreground">
          {formatCompactTHB(row.total_amount, locale)}
        </span>
      </div>
    </div>
  );
}
