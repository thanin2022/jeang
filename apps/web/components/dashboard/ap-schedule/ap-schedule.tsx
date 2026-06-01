'use client';

import { useTranslations, useLocale } from 'next-intl';
import type { AgingResponse } from '@cashflow/shared-types';
import { useApAging } from '@/lib/queries/useArApAging';
import { formatCompactTHB, formatDate } from '@/lib/format';
import { AgingStackedBar } from '@/components/dashboard/ar-aging/aging-stacked-bar';
import { AgingSkeleton } from '@/components/dashboard/ar-aging/aging-skeleton';
import { WidgetError } from '@/components/shared/widget-error';

export function ApSchedule() {
  const t = useTranslations('Aging');
  const locale = useLocale() as 'th' | 'en';
  const query = useApAging();

  if (query.isLoading) return <AgingSkeleton />;
  if (query.isError || !query.data) {
    return <WidgetError onRetry={() => void query.refetch()} />;
  }

  const d = query.data.data as AgingResponse;
  const top3 = d.top_partners.slice(0, 3);

  return (
    <div className="space-y-3" aria-label={t('title_ap')}>
      {/* stacked bar — reuses shared component (D037) */}
      <AgingStackedBar buckets={d.buckets} totalAmount={d.total_amount} locale={locale} />

      {/* top partners table */}
      {top3.length > 0 && (
        <div className="space-y-1">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
            {t('partners')}
          </p>
          <div className="space-y-1">
            {top3.map((p) => (
              <div
                key={p.partner_no}
                className="flex items-center justify-between text-xs py-1 border-b border-border/40 last:border-0"
              >
                <span className="truncate text-foreground max-w-[50%]" title={p.partner_name}>
                  {p.partner_name}
                </span>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="tabular-nums text-muted-foreground">
                    {formatCompactTHB(p.open_amount, locale)}
                  </span>
                  {p.overdue_amount > 0 && (
                    <span className="tabular-nums text-destructive font-medium">
                      {formatCompactTHB(p.overdue_amount, locale)}
                    </span>
                  )}
                  {p.oldest_due_date && (
                    <span className="text-[10px] text-muted-foreground/70 hidden sm:inline">
                      {formatDate(p.oldest_due_date, locale === 'th' ? 'th-TH' : 'en-US')}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
