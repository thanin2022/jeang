'use client';

import { useTranslations, useLocale } from 'next-intl';
import type { CccMetrics as CccMetricsData } from '@cashflow/shared-types';
import { useCcc } from '@/lib/queries/useCcc';
import { formatDate } from '@/lib/format';
import { CccCard } from './ccc-card';
import { CccSkeleton } from './ccc-skeleton';
import { WidgetError } from '@/components/shared/widget-error';

type Accent = 'success' | 'warning' | 'danger' | 'neutral';

function cccAccent(ccc: number): Accent {
  if (ccc > 60) return 'danger';
  if (ccc > 30) return 'warning';
  return 'success';
}

export function CccMetrics() {
  const t = useTranslations('Ccc');
  const locale = useLocale() as 'th' | 'en';
  const query = useCcc();

  if (query.isLoading) return <CccSkeleton />;
  if (query.isError || !query.data) {
    return <WidgetError onRetry={() => void query.refetch()} />;
  }

  const d = query.data.data as CccMetricsData;
  const asOfDate = formatDate(d.as_of_date, locale === 'th' ? 'th-TH' : 'en-US');

  const cards = [
    { key: 'dso', label: t('dso'), value: d.dso, description: t('dsoDesc'), accent: 'neutral' as Accent },
    { key: 'dpo', label: t('dpo'), value: d.dpo, description: t('dpoDesc'), accent: 'neutral' as Accent },
    { key: 'dio', label: t('dio'), value: d.dio, description: t('dioDesc'), accent: 'neutral' as Accent },
    { key: 'ccc', label: t('ccc'), value: d.ccc, description: t('cccDesc'), accent: cccAccent(d.ccc) },
  ];

  return (
    <div className="space-y-2" aria-label={t('title')}>
      <p className="text-[11px] text-muted-foreground">
        {t('asOf', { date: asOfDate })}
      </p>
      <div className="grid grid-cols-2 gap-2">
        {cards.map((c) => (
          <CccCard
            key={c.key}
            label={c.label}
            value={c.value}
            description={c.description}
            accent={c.accent}
          />
        ))}
      </div>
    </div>
  );
}
