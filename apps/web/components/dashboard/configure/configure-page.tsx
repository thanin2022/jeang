'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { PartnerConfigTable } from './partner-config-table';

const BTN_BASE = 'rounded-md border px-4 py-2 text-sm font-medium transition-colors';
const BTN_ACTIVE = 'border-primary bg-primary/10 font-bold text-primary';
const BTN_INACTIVE = 'border-input bg-background text-muted-foreground hover:bg-muted';

type Tab = 'C' | 'V';

export function ConfigurePage() {
  const t = useTranslations('Configure');
  const [tab, setTab] = useState<Tab>('C');

  return (
    <div className="flex flex-col gap-4">
      {/* Tab switcher */}
      <div className="flex gap-2 rounded-lg border bg-card p-3">
        <button
          type="button"
          className={`${BTN_BASE} ${tab === 'C' ? BTN_ACTIVE : BTN_INACTIVE}`}
          onClick={() => setTab('C')}
        >
          {t('tabCustomers')}
        </button>
        <button
          type="button"
          className={`${BTN_BASE} ${tab === 'V' ? BTN_ACTIVE : BTN_INACTIVE}`}
          onClick={() => setTab('V')}
        >
          {t('tabVendors')}
        </button>
      </div>

      {/* Table */}
      <PartnerConfigTable key={tab} partnerType={tab} />
    </div>
  );
}
