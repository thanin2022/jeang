'use client';

import { useTranslations, useLocale } from 'next-intl';
import { Wallet, TrendingUp, TrendingDown, Coins, AlertTriangle } from 'lucide-react';
import type { KpiStrip } from '@cashflow/shared-types';
import { useKpiStrip } from '@/lib/queries/useKpiStrip';
import { formatCompactTHB } from '@/lib/format';
import { KpiCard } from './kpi-card';
import { KpiStripSkeleton } from './kpi-strip-skeleton';
import { WidgetError } from '@/components/shared/widget-error';

export function KpiStrip() {
  const t = useTranslations('Kpi');
  const locale = useLocale() as 'th' | 'en';
  const query = useKpiStrip();

  if (query.isLoading) return <KpiStripSkeleton />;
  if (query.isError || !query.data) {
    return <WidgetError onRetry={() => void query.refetch()} />;
  }

  // shape ตรงกับ KpiStrip จาก @cashflow/shared-types
  const d = query.data.data as KpiStrip;
  const net = d.closing_balance.value - d.opening_balance.value;

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
      <KpiCard
        label={t('openingBalance')}
        value={formatCompactTHB(d.opening_balance.value, locale)}
        accent="info"
        icon={Wallet}
      />
      <KpiCard
        label={t('totalInflow12m')}
        value={formatCompactTHB(d.total_inflow_12m.value, locale)}
        accent="success"
        icon={TrendingUp}
      />
      <KpiCard
        label={t('totalOutflow12m')}
        value={formatCompactTHB(d.total_outflow_12m.value, locale)}
        accent="danger"
        icon={TrendingDown}
      />
      <KpiCard
        label={t('closingBalance')}
        value={formatCompactTHB(d.closing_balance.value, locale)}
        subText={`${t('netDelta')}: ${net >= 0 ? '+' : ''}${formatCompactTHB(net, locale)}`}
        trend={net >= 0 ? 'up' : 'down'}
        accent="info"
        icon={Coins}
      />
      <KpiCard
        label={t('minBalance')}
        value={d.min_balance_12m.occurs_at}
        subText={formatCompactTHB(d.min_balance_12m.value, locale)}
        accent="warning"
        icon={AlertTriangle}
      />
    </div>
  );
}
