'use client';

import { useTranslations, useLocale } from 'next-intl';
import type { ForecastPipeline } from '@cashflow/shared-types';
import { useForecastPipeline } from '@/lib/queries/useForecast';
import { formatCompactTHB } from '@/lib/format';
import { PipelineRow } from './pipeline-row';
import { PipelineSkeleton } from './pipeline-skeleton';
import { WidgetError } from '@/components/shared/widget-error';

export function ArApPipeline() {
  const t = useTranslations('Pipeline');
  const locale = useLocale() as 'th' | 'en';
  const query = useForecastPipeline();

  if (query.isLoading) return <PipelineSkeleton />;
  if (query.isError || !query.data) {
    return <WidgetError onRetry={() => void query.refetch()} />;
  }

  const data = query.data.data as ForecastPipeline;

  // compute totals from summary_by_source
  let totalInflow = 0;
  let totalOutflow = 0;
  for (const s of data.summary_by_source) {
    if (s.direction === 'INFLOW') totalInflow += s.total_amount;
    else totalOutflow += s.total_amount;
  }

  // fixed display order: AR sources first, then AP sources
  const ORDER = ['OPEN_AR', 'SO_SCHEDULE', 'OPEN_AP', 'PO_SCHEDULE'];
  const sorted = [...data.summary_by_source].sort(
    (a, b) => ORDER.indexOf(a.source) - ORDER.indexOf(b.source),
  );

  return (
    <div className="space-y-1" aria-label={t('title')}>
      {sorted.map((row) => (
        <PipelineRow key={`${row.source}-${row.direction}`} row={row} locale={locale} />
      ))}

      {/* totals summary */}
      <div className="flex items-center justify-between pt-2 border-t border-border mt-1">
        <span className="text-xs text-muted-foreground">{t('totalInflow')}</span>
        <span className="text-sm font-bold tabular-nums text-[hsl(var(--chart-2))]">
          {formatCompactTHB(totalInflow, locale)}
        </span>
      </div>
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted-foreground">{t('totalOutflow')}</span>
        <span className="text-sm font-bold tabular-nums text-destructive">
          {formatCompactTHB(totalOutflow, locale)}
        </span>
      </div>
    </div>
  );
}
