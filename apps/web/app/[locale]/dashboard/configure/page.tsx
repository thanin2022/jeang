// Configure — Payment Terms per Partner (Step 8)
export const dynamic = 'force-dynamic';

import { getTranslations } from 'next-intl/server';
import { ConfigurePage } from '@/components/dashboard/configure/configure-page';

export default async function ConfigureRoute() {
  const t = await getTranslations('Configure');

  return (
    <div className="flex flex-col gap-4">
      {/* Page header */}
      <div>
        <h1 className="text-xl font-bold text-foreground">{t('pageTitle')}</h1>
        <p className="mt-0.5 text-sm text-muted-foreground">{t('pageSubtitle')}</p>
      </div>

      {/* Client shell */}
      <ConfigurePage />
    </div>
  );
}
