// Dashboard หลัก — Step 6: 10 widgets จริงทั้งหมด
// force-dynamic เพราะ dashboard = real-time financial data + next-intl server API
export const dynamic = 'force-dynamic';

import { getTranslations } from 'next-intl/server';
import { WidgetCard } from '@/components/shared/widget-card';
import { KpiStrip } from '@/components/dashboard/kpi-strip/kpi-strip';
import { WaterfallChart } from '@/components/dashboard/waterfall/waterfall-chart';
import { ScenarioPicker } from '@/components/dashboard/scenario-picker/scenario-picker';
import { LiquidityGauges } from '@/components/dashboard/liquidity-gauges/liquidity-gauges';
import { FxRates } from '@/components/dashboard/fx-rates/fx-rates';
import { CccMetrics } from '@/components/dashboard/ccc-metrics/ccc-metrics';
import { ArApPipeline } from '@/components/dashboard/ar-ap-pipeline/ar-ap-pipeline';
import { ArAging } from '@/components/dashboard/ar-aging/ar-aging';
import { ApSchedule } from '@/components/dashboard/ap-schedule/ap-schedule';
import { PaymentCalendar } from '@/components/dashboard/payment-calendar/payment-calendar';
import { ScenarioProvider } from '@/contexts/scenario-context';

export default async function DashboardPage() {
  const t          = await getTranslations('DashboardShell');
  const tWaterfall = await getTranslations('Waterfall');
  const tScenario  = await getTranslations('Scenario');
  const tLiquidity = await getTranslations('Liquidity');
  const tFx        = await getTranslations('Fx');
  const tCcc       = await getTranslations('Ccc');
  const tPipeline  = await getTranslations('Pipeline');
  const tAging     = await getTranslations('Aging');
  const tCalendar  = await getTranslations('Calendar');

  return (
    // ScenarioProvider ห่อ client components ทั้งหมด — shared scenario state
    <ScenarioProvider>
      <div className="space-y-6">
        {/* Page header */}
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">{t('title')}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{t('subtitle')}</p>
        </div>

        {/* Row 1: KPI Strip — 5 cards spanning full width */}
        <KpiStrip />

        {/* Row 2: Waterfall (6) + Scenario Picker (3) + Liquidity (3) */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <WidgetCard
            title={tWaterfall('title')}
            className="lg:col-span-6"
            contentClassName="pt-2"
          >
            <WaterfallChart />
          </WidgetCard>

          <WidgetCard
            title={tScenario('title')}
            className="lg:col-span-3"
            contentClassName="pt-0"
          >
            <ScenarioPicker />
          </WidgetCard>

          <WidgetCard
            title={tLiquidity('title')}
            className="lg:col-span-3"
            contentClassName="pt-0"
          >
            <LiquidityGauges />
          </WidgetCard>
        </div>

        {/* Row 3: FX Rates (4) + CCC Metrics (4) + AR/AP Pipeline (4) */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-12">
          <WidgetCard
            title={tFx('title')}
            className="lg:col-span-4"
          >
            <FxRates />
          </WidgetCard>

          <WidgetCard
            title={tCcc('title')}
            className="lg:col-span-4"
          >
            <CccMetrics />
          </WidgetCard>

          <WidgetCard
            title={tPipeline('title')}
            className="md:col-span-2 lg:col-span-4"
          >
            <ArApPipeline />
          </WidgetCard>
        </div>

        {/* Row 4: AR Aging (6) + AP Schedule (6) */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <WidgetCard
            title={tAging('title_ar')}
            className="lg:col-span-6"
          >
            <ArAging />
          </WidgetCard>

          <WidgetCard
            title={tAging('title_ap')}
            className="lg:col-span-6"
          >
            <ApSchedule />
          </WidgetCard>
        </div>

        {/* Row 5: Payment Calendar — full width */}
        <WidgetCard
          title={tCalendar('title')}
          contentClassName="pt-2"
        >
          <PaymentCalendar />
        </WidgetCard>
      </div>
    </ScenarioProvider>
  );
}
