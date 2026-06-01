'use client';

import { useTranslations, useLocale } from 'next-intl';
import type { FxRates as FxRatesData } from '@cashflow/shared-types';
import { useFxLatest } from '@/lib/queries/useFxRates';
import { formatDate } from '@/lib/format';
import { FxRow } from './fx-row';
import { FxSkeleton } from './fx-skeleton';
import { WidgetError } from '@/components/shared/widget-error';

const DISPLAY_CURRENCIES = ['USD', 'EUR', 'JPY', 'CNY'];

export function FxRates() {
  const t = useTranslations('Fx');
  const locale = useLocale() as 'th' | 'en';
  const query = useFxLatest();

  if (query.isLoading) return <FxSkeleton />;
  if (query.isError || !query.data) {
    return <WidgetError onRetry={() => void query.refetch()} />;
  }

  const data = query.data.data as FxRatesData;
  // keep only the 4 display currencies in a fixed order
  const rows = DISPLAY_CURRENCIES
    .map((cur) => data.rates.find((r) => r.from_currency === cur))
    .filter(Boolean) as FxRatesData['rates'];

  const asOfDate = formatDate(data.as_of_date, locale === 'th' ? 'th-TH' : 'en-US');

  return (
    <div className="space-y-1" aria-label={t('title')}>
      {/* date header */}
      <p className="text-[11px] text-muted-foreground mb-1">
        {t('asOf', { date: asOfDate })}
      </p>

      {/* currency rows */}
      <div>
        {rows.map((item) => (
          <FxRow key={item.from_currency} item={item} locale={locale} />
        ))}
      </div>
    </div>
  );
}
