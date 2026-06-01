'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { ChevronRight, TrendingDown, AlertTriangle, Lightbulb, Package } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

// ── Helpers ───────────────────────────────────────────────────────────────────

function varianceColor(pct: number): string {
  const abs = Math.abs(pct);
  if (abs < 3) return 'text-green-600';
  if (abs < 7) return 'text-amber-500';
  return 'text-red-600';
}

function varianceBackground(pct: number): string {
  const abs = Math.abs(pct);
  if (abs < 3) return 'bg-green-50 dark:bg-green-950/20';
  if (abs < 7) return 'bg-amber-50 dark:bg-amber-950/20';
  return 'bg-red-50 dark:bg-red-950/20';
}

function varianceBadge(pct: number): string {
  const abs = Math.abs(pct);
  if (abs < 3) return '🟢';
  if (abs < 7) return '🟡';
  return '🔴';
}

// ── Quadrant Card ─────────────────────────────────────────────────────────────

function QuadCard({
  title,
  href,
  locale,
  overallPct,
  items,
  extras,
}: {
  title: string;
  href: string;
  locale: string;
  overallPct: number;
  items: { label: string; pct: number; pctStr: string }[];
  extras?: string[];
}) {
  const t = useTranslations('Variance');
  return (
    <Card className={cn('flex flex-col', varianceBackground(overallPct))}>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base">{title}</CardTitle>
          <span className={cn('text-lg font-bold', varianceColor(overallPct))}>
            {overallPct >= 0 ? '+' : ''}{overallPct.toFixed(1)}% {varianceBadge(overallPct)}
          </span>
        </div>
      </CardHeader>
      <CardContent className="flex-1 space-y-2">
        {items.map((item, i) => (
          <div key={i} className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">{item.label}</span>
            <span className={cn('font-semibold', varianceColor(item.pct))}>{item.pctStr}</span>
          </div>
        ))}
        {extras && extras.map((e, i) => (
          <div key={i} className="text-xs text-muted-foreground">{e}</div>
        ))}
        <div className="pt-2">
          <Link href={`/${locale}${href}`}>
            <Button variant="outline" size="sm" className="w-full gap-1">
              {t('summaryViewDetail')} <ChevronRight className="h-3 w-3" />
            </Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}

// ── Main Component ─────────────────────────────────────────────────────────────

export function VarianceSummaryPage() {
  const locale = useLocale();
  const t = useTranslations('Variance');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 500);
    return () => clearTimeout(timer);
  }, []);

  // ── Data derived from translations ─────────────────────────────────────────

  type Priority = 'Critical' | 'High' | 'Medium';

  const TOP_VARIANCES: { num: number; module: string; category: string; variance: string; impact: string; priority: Priority; action: string; href: string }[] = [
    { num: 1, module: 'Sales',      category: t('awFamily'),     variance: '-7.2%', impact: '-฿61.5M',       priority: 'Critical', action: t('actionInvestigate'),    href: '/dashboard/variance/sales'       },
    { num: 2, module: 'Cashflow',   category: 'Total Operating CF', variance: '-75%', impact: '-฿75M',        priority: 'Critical', action: t('actionAccelerate'),     href: '/dashboard/variance/cashflow'    },
    { num: 3, module: 'Cost',       category: 'Energy/Utility',  variance: '+8.9%', impact: '+฿1.6M',        priority: 'High',     action: t('actionReviewContract'), href: '/dashboard/variance/cost'        },
    { num: 4, module: 'Sales',      category: 'CDU KKC',         variance: '-9.9%', impact: '-฿2.8M',        priority: 'High',     action: t('actionCheckExport'),    href: '/dashboard/variance/sales'       },
    { num: 5, module: 'Production', category: 'Line 2 AW',       variance: '-4.7%', impact: '-11,500 units', priority: 'Medium',   action: t('actionCapacity'),       href: '/dashboard/variance/production'  },
  ];

  const RECOMMENDATIONS = [
    { icon: '📊', title: t('rec1Title'), body: t('rec1Body'), module: 'Sales'     },
    { icon: '⚡', title: t('rec2Title'), body: t('rec2Body'), module: 'Cost'      },
    { icon: '💰', title: t('rec3Title'), body: t('rec3Body'), module: 'Cashflow'  },
  ];

  const priorityLabel = (p: Priority) => {
    if (p === 'Critical') return t('summaryPriorityCritical');
    if (p === 'High') return t('summaryPriorityHigh');
    return t('summaryPriorityMedium');
  };

  if (loading) {
    return (
      <div className="flex flex-col gap-4 p-6">
        <Skeleton className="h-8 w-64" />
        <div className="grid grid-cols-2 gap-4">
          {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-48 rounded-xl" />)}
        </div>
        <Skeleton className="h-64 rounded-xl" />
        <Skeleton className="h-48 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t('summaryTitle')}</h1>
          <p className="text-sm text-muted-foreground">{t('summarySubtitle')}</p>
        </div>
        <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-medium text-blue-800 dark:bg-blue-900/30 dark:text-blue-300">
          {t('summaryPeriod')}
        </span>
      </div>

      {/* 4 Quadrant Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <QuadCard
          title={t('salesVarianceLabel')}
          href="/dashboard/variance/sales"
          locale={locale}
          overallPct={-5.39}
          items={[
            { label: t('awFamily'), pct: -7.2, pctStr: '-7.2%' },
            { label: 'CDU KKC',    pct: -9.9, pctStr: '-9.9%' },
            { label: 'WJ',         pct: 8.1,  pctStr: '+8.1% (F)' },
          ]}
          extras={['Forecast YTD: ฿1,156.8M', 'Actual YTD: ฿1,094.5M']}
        />
        <QuadCard
          title={t('productionVarianceLabel')}
          href="/dashboard/variance/production"
          locale={locale}
          overallPct={-4.1}
          items={[
            { label: t('outputLabel'), pct: -4.1, pctStr: '-4.1% (-11,500 units)' },
            { label: t('yieldRate'),   pct: -1.8, pctStr: '-1.8pp (96.2%)' },
            { label: t('dlHours'),     pct: 3.4,  pctStr: '+3.4% overrun' },
          ]}
          extras={[t('line2AW')]}
        />
        <QuadCard
          title={t('costVarianceLabel')}
          href="/dashboard/variance/cost"
          locale={locale}
          overallPct={1.2}
          items={[
            { label: t('energyLabel'),   pct: 8.9, pctStr: '+8.9% 🔴' },
            { label: t('laborLabel'),    pct: 5.0, pctStr: '+5.0% 🟡' },
            { label: t('materialLabel'), pct: 0.2, pctStr: '+0.2% 🟢' },
          ]}
          extras={['Total: ฿288.7M vs Plan ฿285.2M']}
        />
        <QuadCard
          title={t('cashflowVarianceLabel')}
          href="/dashboard/variance/cashflow"
          locale={locale}
          overallPct={-7.7}
          items={[
            { label: t('utilityLabel'),    pct: -8.2, pctStr: '-8.2% 🔴' },
            { label: t('vendorPayments'),  pct: -6.0, pctStr: '-6.0% 🟡' },
            { label: t('collections'),     pct: -4.5, pctStr: '-4.5% 🟡' },
          ]}
          extras={['Net Change: ฿227M vs Plan ฿246M', 'Forecast Accuracy: 92.3%']}
        />
      </div>

      {/* Top 5 Variances to Action */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-500" />
            {t('summaryTop5Title')}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  <th className="py-3 text-center w-8">#</th>
                  <th className="py-3 text-left">{t('summaryColModule')}</th>
                  <th className="py-3 text-left">{t('summaryColCategory')}</th>
                  <th className="py-3 text-right">{t('summaryColVariance')}</th>
                  <th className="py-3 text-right">{t('summaryColImpact')}</th>
                  <th className="py-3 text-center">{t('summaryColPriority')}</th>
                  <th className="py-3 text-left">{t('summaryColAction')}</th>
                  <th className="py-3" />
                </tr>
              </thead>
              <tbody>
                {TOP_VARIANCES.map((r) => (
                  <tr key={r.num} className="border-b">
                    <td className="py-3 text-center">
                      <span className={cn(
                        'inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold text-white',
                        r.priority === 'Critical' ? 'bg-red-500' : r.priority === 'High' ? 'bg-amber-500' : 'bg-blue-500',
                      )}>
                        {r.num}
                      </span>
                    </td>
                    <td className="py-3 font-medium">{r.module}</td>
                    <td className="py-3">{r.category}</td>
                    <td className={cn('py-3 text-right font-semibold', r.variance.startsWith('+') ? 'text-red-600' : 'text-red-600')}>
                      {r.variance}
                    </td>
                    <td className="py-3 text-right text-muted-foreground">{r.impact}</td>
                    <td className="py-3 text-center">
                      <span className={cn(
                        'rounded-full px-2 py-0.5 text-xs font-medium',
                        r.priority === 'Critical' ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300' :
                        r.priority === 'High' ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300' :
                        'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
                      )}>
                        {priorityLabel(r.priority)}
                      </span>
                    </td>
                    <td className="py-3 text-muted-foreground">{r.action}</td>
                    <td className="py-3">
                      <Link href={`/${locale}${r.href}`}>
                        <Button variant="ghost" size="sm" className="gap-1 text-xs">
                          {t('summaryDetail')} <ChevronRight className="h-3 w-3" />
                        </Button>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* AI Recommendations */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Lightbulb className="h-5 w-5 text-yellow-500" />
            {t('summaryAITitle')}
          </CardTitle>
          <p className="text-xs text-muted-foreground">{t('summaryAISubtitle')}</p>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {RECOMMENDATIONS.map((r, i) => (
              <div key={i} className="rounded-xl border bg-muted/20 p-4 space-y-2">
                <div className="flex items-center gap-2">
                  <span className="text-xl">{r.icon}</span>
                  <p className="font-semibold text-sm">{r.title}</p>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">{r.body}</p>
                <span className="inline-block rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                  {r.module}
                </span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Month-end Closing Summary */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Package className="h-5 w-5 text-blue-500" />
            {t('meTitle')}
          </CardTitle>
          <p className="text-xs text-muted-foreground">{t('meSubtitle')}</p>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* 2×5 grid of mini cards */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {[
              { labelKey: 'mePpv',         value: '-฿8.5M',  emoji: '🟢', href: '/dashboard/variance/ppv'                 },
              { labelKey: 'meStock',        value: '-฿2.4M',  emoji: '🟡', href: '/dashboard/variance/stock'               },
              { labelKey: 'meMatUsage',     value: '+฿2.8M',  emoji: '🟡', href: '/dashboard/variance/material-usage'      },
              { labelKey: 'meProdOrder',    value: '+฿2.8M',  emoji: '🟡', href: '/dashboard/variance/production-order'    },
              { labelKey: 'meYield',        value: '+฿850K',  emoji: '🟡', href: '/dashboard/variance/scrap-yield'         },
              { labelKey: 'meOhAbsorb',     value: '-฿670K',  emoji: '🟡', href: '/dashboard/variance/overhead-absorption' },
              { labelKey: 'meActRate',      value: '+฿420K',  emoji: '🟢', href: '/dashboard/variance/activity-rate'       },
              { labelKey: 'meSettlement',   value: '฿1.85M',  emoji: '—',  href: '/dashboard/variance/settlement'          },
              { labelKey: 'meRevaluation',  value: '-฿2.05M', emoji: '—',  href: '/dashboard/variance/revaluation'         },
              { labelKey: 'meInvAging',     value: '+฿1.69M', emoji: '🟡', href: '/dashboard/variance/inventory-aging'     },
            ].map((item) => (
              <Link key={item.href} href={`/${locale}${item.href}`}>
                <div className="rounded-lg border bg-muted/10 p-3 text-center transition-colors hover:bg-muted/30 cursor-pointer">
                  <p className="text-[10px] font-medium text-muted-foreground truncate">
                    {t(item.labelKey as Parameters<typeof t>[0])}
                  </p>
                  <p className="text-sm font-bold mt-0.5">{item.value}</p>
                  <p className="text-xs">{item.emoji}</p>
                </div>
              </Link>
            ))}
          </div>

          {/* Summary line */}
          <div className="flex flex-col gap-2 rounded-lg border bg-green-50 p-4 dark:bg-green-950/20 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-green-800 dark:text-green-300">
                {t('meNetTotal')} <span className="text-green-700">{t('meNetValue')}</span>
              </p>
              <p className="text-xs text-green-700 dark:text-green-400 mt-0.5">
                {t('meMarginImpact')}
              </p>
            </div>
            <Link href={`/${locale}/dashboard/variance/ppv`}>
              <div className="flex items-center gap-1 text-sm font-medium text-green-700 hover:text-green-900 dark:text-green-400 whitespace-nowrap">
                {t('meViewDetails')} <ChevronRight className="h-4 w-4" />
              </div>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
