'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { GitCompare, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

// ── Component ─────────────────────────────────────────────────────────────────

export function VarianceDropdown() {
  const locale = useLocale();
  const pathname = usePathname();
  const t = useTranslations('nav_ext');
  const stripped = pathname.replace(/^\/(th|en)/, '') || '/';

  // ── Items derived from translations ──────────────────────────────────────────

  const VARIANCE_ITEMS = [
    { href: '/dashboard/variance/sales',      label: t('salesVariance'),      description: t('salesVarianceDesc')      },
    { href: '/dashboard/variance/production', label: t('productionVariance'), description: t('productionVarianceDesc') },
    { href: '/dashboard/variance/cost',       label: t('costVariance'),       description: t('costVarianceDesc')       },
    { href: '/dashboard/variance/cashflow',   label: t('cashflowVariance'),   description: t('cashflowVarianceDesc')   },
    { href: '/dashboard/variance/summary',    label: t('varianceSummary'),    description: t('varianceSummaryDesc')    },
  ];

  const MONTHEND_ITEMS = [
    { href: '/dashboard/variance/ppv',                 label: t('ppv'),             description: t('ppvDesc')             },
    { href: '/dashboard/variance/stock',               label: t('stockVariance'),   description: t('stockVarianceDesc')   },
    { href: '/dashboard/variance/material-usage',      label: t('materialUsage'),   description: t('materialUsageDesc')   },
    { href: '/dashboard/variance/production-order',    label: t('productionOrder'), description: t('productionOrderDesc') },
    { href: '/dashboard/variance/scrap-yield',         label: t('scrapYield'),      description: t('scrapYieldDesc')      },
    { href: '/dashboard/variance/overhead-absorption', label: t('ohAbsorption'),    description: t('ohAbsorptionDesc')    },
    { href: '/dashboard/variance/activity-rate',       label: t('activityRate'),    description: t('activityRateDesc')    },
    { href: '/dashboard/variance/settlement',          label: t('settlement'),      description: t('settlementDesc')      },
    { href: '/dashboard/variance/revaluation',         label: t('revaluation'),     description: t('revaluationDesc')     },
    { href: '/dashboard/variance/inventory-aging',     label: t('inventoryAging'),  description: t('inventoryAgingDesc')  },
  ];

  function isActive(href: string): boolean {
    return stripped === href || stripped.startsWith(href + '/');
  }

  const isParentActive =
    VARIANCE_ITEMS.some((i) => isActive(i.href)) ||
    MONTHEND_ITEMS.some((i) => isActive(i.href));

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
        <GitCompare className="h-4 w-4 shrink-0" aria-hidden="true" />
        {t('variance')}
        <ChevronDown className="h-3 w-3 opacity-70" aria-hidden="true" />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="start" className="w-72 max-h-[80vh] overflow-y-auto">
        {/* Section: Variance Analysis */}
        <DropdownMenuLabel className="text-[10px] uppercase tracking-wider text-muted-foreground">
          {t('varianceSection')}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />

        {VARIANCE_ITEMS.map((item) => {
          const active = isActive(item.href);
          return (
            <DropdownMenuItem key={item.href} asChild>
              <Link
                href={`/${locale}${item.href}`}
                className={cn(
                  'flex cursor-pointer items-start gap-2 rounded-sm px-2 py-2',
                  active && 'bg-primary/10 text-primary',
                )}
              >
                <div className="min-w-0 flex-1">
                  <div className={cn('text-sm font-medium', active && 'text-primary')}>
                    {item.label}
                  </div>
                  <div className="truncate text-xs text-muted-foreground">{item.description}</div>
                </div>
              </Link>
            </DropdownMenuItem>
          );
        })}

        {/* Section: Month-end Closing */}
        <DropdownMenuSeparator />
        <DropdownMenuLabel className="text-[10px] uppercase tracking-wider text-muted-foreground">
          📦 {t('monthEndSection')}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />

        {MONTHEND_ITEMS.map((item) => {
          const active = isActive(item.href);
          return (
            <DropdownMenuItem key={item.href} asChild>
              <Link
                href={`/${locale}${item.href}`}
                className={cn(
                  'flex cursor-pointer items-start gap-2 rounded-sm px-2 py-2',
                  active && 'bg-primary/10 text-primary',
                )}
              >
                <div className="min-w-0 flex-1">
                  <div className={cn('text-sm font-medium', active && 'text-primary')}>
                    {item.label}
                  </div>
                  <div className="truncate text-xs text-muted-foreground">{item.description}</div>
                </div>
              </Link>
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
