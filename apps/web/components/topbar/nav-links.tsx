'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations, useLocale } from 'next-intl';
import {
  BarChart3,
  ChevronDown,
  DollarSign,
  Factory,
  GitCompare,
  LayoutDashboard,
  Settings2,
  TrendingUp,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { CashflowDropdown } from './cashflow-dropdown';
import { VarianceDropdown } from './variance-dropdown';

// ── Types ─────────────────────────────────────────────────────────────────────

type NavItem = {
  href: string;
  label: string;
  description?: string;
};

type NavGroup = {
  label: string;
  sectionLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  items: NavItem[];
};

// ── Nav groups definition ─────────────────────────────────────────────────────

function useNavGroups(): NavGroup[] {
  const t = useTranslations('nav_ext');
  return [
    {
      label: t('planning'),
      sectionLabel: t('planningSection'),
      icon: BarChart3,
      items: [
        { href: '/dashboard/planning/sales-forecast', label: t('salesForecast'), description: t('salesForecastDesc') },
        { href: '/dashboard/planning/plancost',       label: t('planCost'),       description: t('planCostDesc')       },
        { href: '/dashboard/planning/capacity',       label: t('capacity'),       description: t('capacityDesc')       },
      ],
    },
    {
      label: t('mrpOps'),
      sectionLabel: t('mrpOpsSection'),
      icon: Factory,
      items: [
        { href: '/dashboard/mrp/run-results',  label: t('mrpResults'),   description: t('mrpResultsDesc')   },
        { href: '/dashboard/mrp/materials',    label: t('materialNeeds'), description: t('materialNeedsDesc') },
        { href: '/dashboard/mrp/stock',        label: t('stockOverview'), description: t('stockOverviewDesc') },
        { href: '/dashboard/mrp/procurement',  label: t('procurement'),   description: t('procurementDesc')   },
      ],
    },
    {
      label: t('fxTrade'),
      sectionLabel: t('fxTradeSection'),
      icon: DollarSign,
      items: [
        { href: '/dashboard/fx/exposure', label: t('fxExposure'), description: t('fxExposureDesc') },
        { href: '/dashboard/fx/trend',    label: t('fxTrend'),    description: t('fxTrendDesc')    },
        { href: '/dashboard/fx/schedule', label: t('fxSchedule'), description: t('fxScheduleDesc') },
      ],
    },
    {
      label: t('variance'),
      sectionLabel: t('varianceSection'),
      icon: GitCompare,
      items: [
        { href: '/dashboard/variance/sales',       label: t('salesVariance'),      description: t('salesVarianceDesc')      },
        { href: '/dashboard/variance/production',  label: t('productionVariance'), description: t('productionVarianceDesc') },
        { href: '/dashboard/variance/cost',        label: t('costVariance'),       description: t('costVarianceDesc')       },
        { href: '/dashboard/variance/cashflow',    label: t('cashflowVariance'),   description: t('cashflowVarianceDesc')   },
        { href: '/dashboard/variance/summary',     label: t('varianceSummary'),    description: t('varianceSummaryDesc')    },
      ],
    },
    {
      label: 'Configure',
      sectionLabel: t('configureSection'),
      icon: Settings2,
      items: [
        { href: '/dashboard/configure/contracts', label: t('contractMaster'), description: t('contractMasterDesc') },
        { href: '/dashboard/configure',           label: 'Payment Terms',     description: 'Partner payment configuration' },
      ],
    },
  ];
}

// ── Generic NavDropdown component ─────────────────────────────────────────────

function NavDropdown({ group, stripped, locale }: {
  group: NavGroup;
  stripped: string;
  locale: string;
}) {
  const Icon = group.icon;
  const isParentActive = group.items.some(
    (item) => stripped === item.href || stripped.startsWith(`${item.href}/`),
  );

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
        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
        {group.label}
        <ChevronDown className="h-3 w-3 opacity-70" aria-hidden="true" />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="start" className="w-72">
        <DropdownMenuLabel className="text-[10px] uppercase tracking-wider text-muted-foreground">
          {group.sectionLabel}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />

        {group.items.map((item) => {
          const isActive = stripped === item.href || stripped.startsWith(`${item.href}/`);
          const fullHref = `/${locale}${item.href}`;

          return (
            <DropdownMenuItem key={item.href} asChild>
              <Link
                href={fullHref}
                className={cn(
                  'flex cursor-pointer items-start gap-2 rounded-sm px-2 py-2',
                  isActive && 'bg-primary/10 text-primary',
                )}
              >
                <div className="min-w-0 flex-1">
                  <div className={cn('text-sm font-medium', isActive && 'text-primary')}>
                    {item.label}
                  </div>
                  {item.description && (
                    <div className="truncate text-xs text-muted-foreground">
                      {item.description}
                    </div>
                  )}
                </div>
              </Link>
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// ── Cashflow mobile items ─────────────────────────────────────────────────────

const CASHFLOW_MOBILE = [
  { href: '/dashboard/cashflow',        label: 'Cashflow by Group' },
  { href: '/dashboard/cashflow-gl',     label: 'Cashflow by GL'    },
  { href: '/dashboard/cashflow-actual', label: 'Cashflow Actual'   },
] as const;

// ── Main NavLinks export ───────────────────────────────────────────────────────

export function NavLinks({ mobile = false }: { mobile?: boolean }) {
  const locale = useLocale();
  const pathname = usePathname();
  const t = useTranslations('nav_ext');
  const stripped = pathname.replace(/^\/(th|en)/, '') || '/';
  const navGroups = useNavGroups();

  const execHref = `/${locale}/dashboard/executive`;
  const isExecActive = stripped === '/dashboard/executive';

  // Month-end mobile items derived from translations
  const MONTHEND_MOBILE = [
    { href: '/dashboard/variance/ppv',                 label: t('ppv')             },
    { href: '/dashboard/variance/stock',               label: t('stockVariance')   },
    { href: '/dashboard/variance/material-usage',      label: t('materialUsage')   },
    { href: '/dashboard/variance/production-order',    label: t('productionOrder') },
    { href: '/dashboard/variance/scrap-yield',         label: t('scrapYield')      },
    { href: '/dashboard/variance/overhead-absorption', label: t('ohAbsorption')    },
    { href: '/dashboard/variance/activity-rate',       label: t('activityRate')    },
    { href: '/dashboard/variance/settlement',          label: t('settlement')      },
    { href: '/dashboard/variance/revaluation',         label: t('revaluation')     },
    { href: '/dashboard/variance/inventory-aging',     label: t('inventoryAging')  },
  ];

  // ── Desktop ────────────────────────────────────────────────────────────────
  if (!mobile) {
    return (
      <nav className="hidden md:flex items-center gap-1" aria-label="Main navigation">
        {/* Executive Dashboard */}
        <Link
          href={execHref}
          className={cn(
            'flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors',
            isExecActive
              ? 'bg-primary/10 text-primary dark:bg-primary/20'
              : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
          )}
        >
          <LayoutDashboard className="h-4 w-4 shrink-0" aria-hidden="true" />
          {t('executive')}
        </Link>

        {/* Planning */}
        <NavDropdown group={navGroups[0]!} stripped={stripped} locale={locale} />

        {/* MRP & Ops */}
        <NavDropdown group={navGroups[1]!} stripped={stripped} locale={locale} />

        {/* Cashflow — existing dropdown unchanged */}
        <CashflowDropdown />

        {/* FX & Trade */}
        <NavDropdown group={navGroups[2]!} stripped={stripped} locale={locale} />

        {/* Variance */}
        <VarianceDropdown />

        {/* Configure */}
        <NavDropdown group={navGroups[4]!} stripped={stripped} locale={locale} />
      </nav>
    );
  }

  // ── Mobile ─────────────────────────────────────────────────────────────────
  return (
    <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
      {/* Executive */}
      <Link
        href={execHref}
        className={cn(
          'flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors',
          isExecActive
            ? 'bg-primary/10 text-primary dark:bg-primary/20'
            : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
        )}
      >
        <LayoutDashboard className="h-4 w-4 shrink-0" aria-hidden="true" />
        {t('executive')}
      </Link>

      {/* Planning section */}
      <div className="px-3 pb-1 pt-3 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
        {navGroups[0]!.label}
      </div>
      {navGroups[0]!.items.map((item) => {
        const isActive = stripped === item.href || stripped.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={`/${locale}${item.href}`}
            className={cn(
              'rounded-md px-6 py-2 text-sm font-medium transition-colors',
              isActive
                ? 'bg-primary/10 text-primary dark:bg-primary/20'
                : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
            )}
          >
            {item.label}
          </Link>
        );
      })}

      {/* MRP & Ops section */}
      <div className="px-3 pb-1 pt-3 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
        {navGroups[1]!.label}
      </div>
      {navGroups[1]!.items.map((item) => {
        const isActive = stripped === item.href || stripped.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={`/${locale}${item.href}`}
            className={cn(
              'rounded-md px-6 py-2 text-sm font-medium transition-colors',
              isActive
                ? 'bg-primary/10 text-primary dark:bg-primary/20'
                : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
            )}
          >
            {item.label}
          </Link>
        );
      })}

      {/* Cashflow section */}
      <div className="px-3 pb-1 pt-3 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
        Cashflow
      </div>
      {CASHFLOW_MOBILE.map((item) => {
        const isActive = stripped === item.href || stripped.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={`/${locale}${item.href}`}
            className={cn(
              'rounded-md px-6 py-2 text-sm font-medium transition-colors',
              isActive
                ? 'bg-primary/10 text-primary dark:bg-primary/20'
                : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
            )}
          >
            {item.label}
          </Link>
        );
      })}

      {/* FX & Trade section */}
      <div className="px-3 pb-1 pt-3 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
        {navGroups[2]!.label}
      </div>
      {navGroups[2]!.items.map((item) => {
        const isActive = stripped === item.href || stripped.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={`/${locale}${item.href}`}
            className={cn(
              'rounded-md px-6 py-2 text-sm font-medium transition-colors',
              isActive
                ? 'bg-primary/10 text-primary dark:bg-primary/20'
                : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
            )}
          >
            {item.label}
          </Link>
        );
      })}

      {/* Variance section */}
      <div className="px-3 pb-1 pt-3 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
        {navGroups[3]!.label}
      </div>
      {navGroups[3]!.items.map((item) => {
        const isActive = stripped === item.href || stripped.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={`/${locale}${item.href}`}
            className={cn(
              'rounded-md px-6 py-2 text-sm font-medium transition-colors',
              isActive
                ? 'bg-primary/10 text-primary dark:bg-primary/20'
                : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
            )}
          >
            {item.label}
          </Link>
        );
      })}

      {/* Month-end Closing sub-section */}
      <div className="px-3 pb-1 pt-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
        📦 {t('monthEndSection')}
      </div>
      {MONTHEND_MOBILE.map((item) => {
        const isActive = stripped === item.href || stripped.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={`/${locale}${item.href}`}
            className={cn(
              'rounded-md px-6 py-2 text-sm font-medium transition-colors',
              isActive
                ? 'bg-primary/10 text-primary dark:bg-primary/20'
                : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
            )}
          >
            {item.label}
          </Link>
        );
      })}

      {/* Configure section */}
      <div className="px-3 pb-1 pt-3 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
        Configure
      </div>
      {navGroups[4]!.items.map((item) => {
        const isActive = stripped === item.href || stripped.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={`/${locale}${item.href}`}
            className={cn(
              'rounded-md px-6 py-2 text-sm font-medium transition-colors',
              isActive
                ? 'bg-primary/10 text-primary dark:bg-primary/20'
                : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
