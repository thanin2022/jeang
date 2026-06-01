'use client';

// Step 5: 4 risk/liquidity gauges
// bufferLow คำนวณจาก KPI query จริง — อีก 3 อัน เป็น placeholder สำหรับ Step 6
// Step 6+ จะเพิ่ม /liquidity endpoint และ join กับ /ar-ap/aging + /fx/latest
import { useTranslations } from 'next-intl';
import type { KpiStrip } from '@cashflow/shared-types';
import { useKpiStrip } from '@/lib/queries/useKpiStrip';
import { GaugeItem } from './gauge-item';
import { LiquiditySkeleton } from './liquidity-skeleton';
import { WidgetError } from '@/components/shared/widget-error';
import type { GaugeLevel } from './liquidity.types';

// นโยบาย buffer ขั้นต่ำ = 15M THB
const POLICY_BUFFER_THB = 15_000_000;

export function LiquidityGauges() {
  const t = useTranslations('Liquidity');
  const kpiQuery = useKpiStrip();

  if (kpiQuery.isLoading) return <LiquiditySkeleton />;
  if (kpiQuery.isError) {
    return <WidgetError onRetry={() => void kpiQuery.refetch()} />;
  }

  // คำนวณ bufferLow gauge จากข้อมูล KPI จริง
  const kpi = kpiQuery.data?.data as KpiStrip | undefined;
  const minBalance = kpi?.min_balance_12m?.value ?? 0;
  const bufferPct = (minBalance / POLICY_BUFFER_THB) * 100;
  const bufferLevel: GaugeLevel = bufferPct >= 100 ? 'low' : bufferPct >= 60 ? 'med' : 'high';
  // fillPct ยิ่งสูง = ยิ่งเสี่ยง (inverse of buffer adequacy)
  const bufferFillPct = Math.max(20, Math.min(95, 100 - bufferPct + 20));

  const gauges: Array<{
    name: string;
    level: GaugeLevel;
    levelKey: GaugeLevel;
    fillPct: number;
    description: string;
  }> = [
    {
      name: t('fxExposure'),
      level: 'high',
      levelKey: 'high',
      fillPct: 82,
      description: t('fxExposureDesc'),
    },
    {
      name: t('arDelay'),
      level: 'med',
      levelKey: 'med',
      fillPct: 55,
      description: t('arDelayDesc'),
    },
    {
      name: t('bufferLow'),
      level: bufferLevel,
      levelKey: bufferLevel,
      fillPct: bufferFillPct,
      description: `${t('bufferLowDesc')}: ${kpi?.min_balance_12m?.occurs_at ?? '—'}`,
    },
    {
      name: t('capexBudget'),
      level: 'low',
      levelKey: 'low',
      fillPct: 49,
      description: t('capexBudgetDesc'),
    },
  ];

  return (
    <div className="space-y-2">
      {gauges.map((g) => (
        <GaugeItem
          key={g.name}
          name={g.name}
          level={g.level}
          levelLabel={t(g.levelKey)}
          fillPct={g.fillPct}
          description={g.description}
        />
      ))}
    </div>
  );
}
