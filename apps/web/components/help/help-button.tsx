'use client';

import { useHelp } from '@/contexts/help-context';
import { cn } from '@/lib/utils';

/**
 * HelpButton — ❓ button shown in the topbar.
 * Triggers the contextual help panel for the current page.
 */
export function HelpButton() {
  const { toggleHelp, isOpen } = useHelp();

  return (
    <button
      onClick={toggleHelp}
      aria-label="คู่มือการใช้งาน"
      aria-expanded={isOpen}
      title="คู่มือการใช้งาน"
      className={cn(
        'relative inline-flex h-9 w-9 items-center justify-center rounded-full',
        'text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        isOpen
          ? 'bg-primary text-primary-foreground'
          : 'bg-primary/10 text-primary hover:bg-primary/20 dark:bg-primary/20 dark:hover:bg-primary/30',
      )}
    >
      ❓
    </button>
  );
}
