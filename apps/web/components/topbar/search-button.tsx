'use client';

import { Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';

export function SearchButton() {
  const t = useTranslations('topbar');

  return (
    <Button
      variant="outline"
      className="hidden md:flex items-center gap-2 text-muted-foreground text-sm w-48 justify-start px-3"
      aria-label={t('search')}
    >
      <Search className="h-4 w-4 shrink-0" />
      <span>{t('search')}</span>
      <kbd className="ml-auto pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium opacity-100">
        <span className="text-xs">⌘</span>K
      </kbd>
    </Button>
  );
}
