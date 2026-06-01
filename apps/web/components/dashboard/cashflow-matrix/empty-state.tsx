'use client';

import { Inbox } from 'lucide-react';
import { useTranslations } from 'next-intl';

export function EmptyState() {
  const t = useTranslations('Matrix');
  return (
    <div className="flex h-64 flex-col items-center justify-center gap-2 rounded-lg border bg-card/50">
      <Inbox className="h-10 w-10 text-muted-foreground/40" />
      <h3 className="text-sm font-semibold text-foreground">{t('emptyTitle')}</h3>
      <p className="text-xs text-muted-foreground">{t('emptyDesc')}</p>
    </div>
  );
}
