// Cashflow by GL Group — Step 7.3
// force-dynamic: real-time financial data + useSearchParams in client shell
export const dynamic = 'force-dynamic';

import { Suspense } from 'react';
import { getTranslations } from 'next-intl/server';
import { ScenarioProvider } from '@/contexts/scenario-context';
import { ShiftProvider } from '@/contexts/shift-context';
import { CashflowGlPage } from '@/components/dashboard/cashflow-gl/cashflow-gl-page';
import { GlMatrixSkeleton } from '@/components/dashboard/cashflow-gl/gl-matrix-skeleton';

export default async function CashflowGlRoute() {
  const t = await getTranslations('CashflowGL');

  return (
    <ShiftProvider>
    <ScenarioProvider>
      <div className="flex flex-col gap-4">
        {/* Page header */}
        <div>
          <h1 className="text-xl font-bold text-foreground">{t('pageTitle')}</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">{t('pageSubtitle')}</p>
        </div>

        {/* Client shell — wrapped in Suspense for useSearchParams */}
        <Suspense fallback={<GlMatrixSkeleton />}>
          <CashflowGlPage />
        </Suspense>
      </div>
    </ScenarioProvider>
    </ShiftProvider>
  );
}
