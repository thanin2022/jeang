'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations, useLocale } from 'next-intl';
import { ChevronDown, TrendingUp, LineChart, History } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';

const SUB_ITEMS = [
  {
    href: '/dashboard/cashflow',
    labelKey: 'cashflowByGroup' as const,
    descKey:  'cashflowByGroupDesc' as const,
    icon: TrendingUp,
    // Exact match — avoid `/dashboard/cashflow-gl` being treated as active
    exact: true,
  },
  {
    href: '/dashboard/cashflow-gl',
    labelKey: 'cashflowByGl' as const,
    descKey:  'cashflowByGlDesc' as const,
    icon: LineChart,
    exact: false,
  },
  {
    href: '/dashboard/cashflow-actual',
    labelKey: 'cashflowActual' as const,
    descKey:  'cashflowActualDesc' as const,
    icon: History,
    exact: false,
  },
] as const;

export function CashflowDropdown() {
  const t = useTranslations('nav');
  const locale = useLocale();
  const pathname = usePathname();

  // Strip locale prefix to get the path segment we care about
  const stripped = pathname.replace(/^\/(th|en)/, '') || '/';

  // Parent is active when any cashflow sub-route is current
  const isParentActive = stripped === '/dashboard/cashflow' ||
    stripped.startsWith('/dashboard/cashflow-gl') ||
    stripped.startsWith('/dashboard/cashflow-actual');

  function isSubActive(href: string, exact: boolean): boolean {
    if (exact) return stripped === href;
    return stripped === href || stripped.startsWith(`${href}/`);
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-haspopup="menu"
        className={cn(
          'flex items-center gap-1 rounded-md px-3 py-2 text-sm font-medium transition-colors',
          'focus:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          isParentActive
            ? 'bg-primary/10 text-primary dark:bg-primary/20'
            : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
        )}
      >
        {t('cashflow')}
        <ChevronDown className="h-3 w-3 opacity-70" aria-hidden="true" />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="start" className="w-72">
        <DropdownMenuLabel className="text-[10px] uppercase tracking-wider text-muted-foreground">
          {t('cashflowSectionLabel')}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />

        {SUB_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = isSubActive(item.href, item.exact);
          const fullHref = `/${locale}${item.href}`;

          return (
            <DropdownMenuItem key={item.href} asChild>
              <Link
                href={fullHref}
                className={cn(
                  'flex cursor-pointer items-start gap-2 rounded-sm px-2 py-2',
                  active && 'bg-primary/10 text-primary',
                )}
              >
                <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <div className={cn('text-sm font-medium', active && 'text-primary')}>
                    {t(item.labelKey)}
                  </div>
                  <div className="truncate text-xs text-muted-foreground">
                    {t(item.descKey)}
                  </div>
                </div>
              </Link>
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
