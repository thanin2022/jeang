// Cashflow Matrix — Step 7 (enhanced in Step 7.5 with granularity + summary)
// force-dynamic: real-time financial data
export const dynamic = 'force-dynamic';

import { Suspense } from 'react';
import { ScenarioProvider } from '@/contexts/scenario-context';
import { ShiftProvider } from '@/contexts/shift-context';
import { CashflowMatrixPage } from '@/components/dashboard/cashflow-matrix/cashflow-matrix-page';
import { MatrixSkeleton } from '@/components/dashboard/cashflow-matrix/matrix-skeleton';

export default function CashflowPage() {
  return (
    <ShiftProvider>
      <ScenarioProvider>
        {/* Suspense required because CashflowMatrixPage uses useSearchParams */}
        <Suspense fallback={<MatrixSkeleton />}>
          <CashflowMatrixPage />
        </Suspense>
      </ScenarioProvider>
    </ShiftProvider>
  );
}
