'use client';

// Step 5 Scenario Picker:
// - ดึง scenario list จาก /forecast/scenarios
// - แสดง 3 cards (Bear/Base/Bull) พร้อม closing balance ที่ปรับด้วย adjustment_factor
// - runway bars แบบ placeholder (Step 6 จะคำนวณจาก outflow rate จริง)
import { useTranslations, useLocale } from 'next-intl';
import type { ScenarioList, ForecastScenario } from '@cashflow/shared-types';
import { useForecastScenarios } from '@/lib/queries/useForecast';
import { useKpiStrip } from '@/lib/queries/useKpiStrip';
import { useScenario, type ScenarioCode } from '@/contexts/scenario-context';
import { formatCompactTHB } from '@/lib/format';
import { ScenarioCard } from './scenario-card';
import { ScenarioSkeleton } from './scenario-skeleton';
import { WidgetError } from '@/components/shared/widget-error';

// ลำดับแสดง: Bear → Base → Bull
const ORDER: ScenarioCode[] = ['PESSIMISTIC', 'BASE', 'OPTIMISTIC'];

// Runway placeholder (Step 6 จะคำนวณจาก projected outflow rate จริง)
const RUNWAY_MONTHS: Record<ScenarioCode, number> = {
  PESSIMISTIC: 9.2,
  BASE: 13.6,
  OPTIMISTIC: 18.7,
};

export function ScenarioPicker() {
  const t = useTranslations('Scenario');
  const locale = useLocale() as 'th' | 'en';
  const { scenario, setScenario } = useScenario();
  const scenariosQuery = useForecastScenarios();
  const kpiQuery = useKpiStrip();

  const isLoading = scenariosQuery.isLoading || kpiQuery.isLoading;
  const isError = scenariosQuery.isError || kpiQuery.isError;

  if (isLoading) return <ScenarioSkeleton />;
  if (isError) {
    return (
      <WidgetError
        onRetry={() => {
          void scenariosQuery.refetch();
          void kpiQuery.refetch();
        }}
      />
    );
  }

  const scenarioList = scenariosQuery.data?.data as ScenarioList | undefined;
  const scenarios = scenarioList?.scenarios ?? [];

  // Closing balance ของ BASE เป็น baseline สำหรับปรับด้วย adjustment_factor
  const baseClosing = kpiQuery.data?.data?.closing_balance?.value ?? 0;

  // สร้าง card data สำหรับแต่ละ scenario
  const cards = ORDER.map((code) => {
    const scn: ForecastScenario | undefined = scenarios.find((s) => s.code === code);
    if (!scn) return null;
    const adjustedClosing = baseClosing * scn.adjustment_factor;
    const deltaPct = ((scn.adjustment_factor - 1) * 100).toFixed(0);
    const deltaText =
      code === 'BASE'
        ? t('current')
        : `${Number(deltaPct) >= 0 ? '↑' : '↓'} ${Math.abs(Number(deltaPct))}%`;
    return { code, scn, adjustedClosing, deltaText };
  }).filter((x): x is NonNullable<typeof x> => x !== null);

  const maxRunway = Math.max(...Object.values(RUNWAY_MONTHS));

  const colorByCode: Record<ScenarioCode, string> = {
    PESSIMISTIC: 'bg-destructive',
    BASE:        'bg-[hsl(var(--chart-1))]',
    OPTIMISTIC:  'bg-[hsl(var(--chart-2))]',
  };

  return (
    <div className="space-y-4">
      {/* Scenario selection cards */}
      <div className="grid grid-cols-3 gap-2">
        {cards.map((c) => (
          <ScenarioCard
            key={c.code}
            code={c.code}
            label={t(c.code)}
            value={formatCompactTHB(c.adjustedClosing, locale)}
            delta={c.deltaText}
            active={scenario === c.code}
            onSelect={() => setScenario(c.code)}
          />
        ))}
      </div>

      {/* Cash runway bars */}
      <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
        {t('cashRunway')}
      </div>
      <div className="space-y-2">
        {ORDER.map((code) => {
          const months = RUNWAY_MONTHS[code];
          const pct = (months / maxRunway) * 100;
          return (
            <div key={code} className="flex items-center gap-2">
              <span className="w-10 shrink-0 text-[10px] font-medium text-muted-foreground">
                {t(code)}
              </span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                <div
                  className={`h-full transition-all ${colorByCode[code]}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              <span className="w-14 shrink-0 text-right text-[10px] tabular-nums text-muted-foreground">
                {months.toFixed(1)} {locale === 'th' ? 'ด.' : 'mo'}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
