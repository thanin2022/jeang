// Cashflow by GL Group — Actual historical data (Step 7.4)
// Reuses all components from Step 7.3; differs by type="actual"
export const dynamic = 'force-dynamic';

import { Suspense } from 'react';
import { getTranslations } from 'next-intl/server';
import { ScenarioProvider } from '@/contexts/scenario-context';
import { CashflowGlPage } from '@/components/dashboard/cashflow-gl/cashflow-gl-page';
import { GlMatrixSkeleton } from '@/components/dashboard/cashflow-gl/gl-matrix-skeleton';

export default async function CashflowActualRoute() {
  const t = await getTranslations('CashflowGL');

  return (
    <ScenarioProvider>
      <div className="flex flex-col gap-4">
        {/* Page header */}
        <div>
          <h1 className="text-xl font-bold text-foreground">{t('pageTitleActual')}</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">{t('subtitle')}</p>
        </div>

        {/* Client shell — wrapped in Suspense for useSearchParams */}
        <Suspense fallback={<GlMatrixSkeleton />}>
          <CashflowGlPage type="actual" />
        </Suspense>
      </div>
    </ScenarioProvider>
  );
}
