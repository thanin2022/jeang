'use client';

import React, { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  Legend,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import {
  MonthendHeader,
  HeroStat,
  type Period,
} from './shared';

// ── Types ──────────────────────────────────────────────────────────────────────

type AgingItem = {
  code: string;
  desc: string;
  age: number;
  valuek: number;
  lastMov: string;
  action: string;
};

type AgingBucket = {
  label: string;
  value: number;
  pct: number;
  provision: number;
  provisionRate: string;
};

// ── Mock data ──────────────────────────────────────────────────────────────────

const AGING_BUCKETS: AgingBucket[] = [
  { label: '0–90 days',    value: 198500000, pct: 80.8, provision: 0,        provisionRate: '0%'   },
  { label: '91–180 days',  value: 32400000,  pct: 13.2, provision: 3240000,  provisionRate: '10%'  },
  { label: '181–365 days', value: 12800000,  pct: 5.2,  provision: 6400000,  provisionRate: '50%'  },
  { label: '>365 days',    value: 1900000,   pct: 0.7,  provision: 1900000,  provisionRate: '100%' },
];

const ACTION_ITEMS: AgingItem[] = [
  { code: 'Old-Part-A001', desc: 'Gearbox Shaft Type A',    age: 420, valuek: 850, lastMov: '2024-10-15', action: 'Write-off review' },
  { code: 'Slow-RM-205',   desc: 'Copper Sheet 2mm (old)',  age: 280, valuek: 520, lastMov: '2025-08-22', action: 'Salvage / Scrap'  },
  { code: 'Obs-FG-018',    desc: 'AW Series 30W (discnt)',  age: 195, valuek: 380, lastMov: '2025-10-18', action: 'Discount sale'    },
  { code: 'SLW-PKG-044',   desc: 'Packaging Box B2 (old)',  age: 310, valuek: 145, lastMov: '2025-07-10', action: 'Scrap / Dispose'  },
  { code: 'OBS-ENG-007',   desc: 'Engine Block (legacy)',   age: 485, valuek: 620, lastMov: '2024-08-20', action: 'Write-off review' },
  { code: 'SLW-CMP-115',   desc: 'Compressor Part C115',   age: 165, valuek: 290, lastMov: '2025-11-05', action: 'Sales promotion'  },
];

const STACKED_DATA = [
  { cat: 'Steel',  d0_90: 45.2, d91_180: 8.1, d181_365: 2.3, d365p: 0.4 },
  { cat: 'Copper', d0_90: 22.1, d91_180: 6.2, d181_365: 3.8, d365p: 0.8 },
  { cat: 'PCB',    d0_90: 38.4, d91_180: 7.4, d181_365: 2.1, d365p: 0.2 },
  { cat: 'Other',  d0_90: 55.8, d91_180: 7.9, d181_365: 2.5, d365p: 0.3 },
  { cat: 'FG',     d0_90: 37.0, d91_180: 2.8, d181_365: 2.1, d365p: 0.2 },
];

const TREND_DATA = [
  { month: 'Jan', provision: 8900000  },
  { month: 'Feb', provision: 9400000  },
  { month: 'Mar', provision: 10200000 },
  { month: 'Apr', provision: 11540000 },
];

// ── Row color by age ───────────────────────────────────────────────────────────

function ageRowColor(age: number): string {
  if (age > 365) return 'bg-red-50/50 dark:bg-red-950/10';
  if (age > 180) return 'bg-orange-50/50 dark:bg-orange-950/10';
  if (age > 90)  return 'bg-amber-50/50 dark:bg-amber-950/10';
  return 'bg-green-50/30 dark:bg-green-950/10';
}

function ageTextColor(age: number): string {
  if (age > 365) return 'text-red-600 font-bold';
  if (age > 180) return 'text-orange-600 font-semibold';
  if (age > 90)  return 'text-amber-600 font-semibold';
  return 'text-green-600';
}

// ── Movement history for drill-down ───────────────────────────────────────────

const ITEM_MOVEMENTS: Record<string, { date: string; type: string; qty: number; unit: string }[]> = {
  'Old-Part-A001': [
    { date: '2024-08-10', type: 'GR',  qty: 50,  unit: 'PC' },
    { date: '2024-10-15', type: 'GI',  qty: -12, unit: 'PC' },
    { date: '2024-10-15', type: 'GI',  qty: -8,  unit: 'PC' },
    { date: '(no moves)', type: '—',   qty: 0,   unit: ''   },
  ],
  'OBS-ENG-007': [
    { date: '2023-12-20', type: 'GR',  qty: 15, unit: 'PC' },
    { date: '2024-08-20', type: 'GI',  qty: -5, unit: 'PC' },
    { date: '(no moves)', type: '—',   qty: 0,  unit: ''   },
  ],
};

function getMovements(code: string) {
  return ITEM_MOVEMENTS[code] ?? [
    { date: '2025-06-01', type: 'GR',    qty: 100, unit: 'PC' },
    { date: '2025-09-15', type: 'GI',    qty: -30, unit: 'PC' },
    { date: '(last mov)', type: 'Count', qty: 0,   unit: ''   },
  ];
}

// ── Drilldown Modal ────────────────────────────────────────────────────────────

function DrilldownModal({ item, onClose }: { item: AgingItem; onClose: () => void }) {
  const t = useTranslations('MonthEnd');
  const movements = getMovements(item.code);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div className="w-full max-w-xl rounded-xl bg-white shadow-2xl dark:bg-gray-900 overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="border-b px-6 py-4 flex items-center justify-between">
          <div>
            <h2 className="font-semibold text-base">{item.code} — {item.desc}</h2>
            <p className="text-xs text-muted-foreground">
              Age: {item.age} days · Value: ฿{item.valuek}K · Last Move: {item.lastMov}
            </p>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground text-lg">✕</button>
        </div>
        <div className="overflow-y-auto max-h-[65vh] px-6 py-4 space-y-5">
          {/* Movement History */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">{t('agingDrillTitle')}</p>
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b text-xs text-muted-foreground">
                  <th className="py-2 text-left">{t('agingDrillDate')}</th>
                  <th className="py-2 text-center">{t('agingDrillMovType')}</th>
                  <th className="py-2 text-right">{t('agingDrillQty')}</th>
                </tr>
              </thead>
              <tbody>
                {movements.map((m, i) => (
                  <tr key={i} className="border-b">
                    <td className="py-2 font-mono text-xs">{m.date}</td>
                    <td className="py-2 text-center">
                      {m.type !== '—' && (
                        <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium',
                          m.type === 'GR' ? 'bg-green-100 text-green-700' :
                          m.type === 'Count' ? 'bg-blue-100 text-blue-700' :
                          'bg-red-100 text-red-700'
                        )}>
                          {m.type}
                        </span>
                      )}
                      {m.type === '—' && <span className="text-muted-foreground">—</span>}
                    </td>
                    <td className={cn('py-2 text-right', m.qty > 0 ? 'text-green-600' : m.qty < 0 ? 'text-red-600' : 'text-muted-foreground')}>
                      {m.qty !== 0 ? `${m.qty > 0 ? '+' : ''}${m.qty} ${m.unit}` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Recommended Action */}
          <div className={cn('rounded-lg border p-4', item.age > 365 ? 'border-red-200 bg-red-50 dark:bg-red-950/20' : 'border-amber-200 bg-amber-50 dark:bg-amber-950/20')}>
            <p className={cn('text-xs font-semibold uppercase tracking-wider mb-2', item.age > 365 ? 'text-red-700' : 'text-amber-700')}>
              Recommended Action
            </p>
            <div className="space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Action</span>
                <span className="font-semibold">{item.action}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Provision Rate</span>
                <span className="font-semibold">{item.age > 365 ? '100%' : item.age > 180 ? '50%' : '10%'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Provision Amount</span>
                <span className="font-bold text-red-600">
                  ฿{Math.round(item.valuek * (item.age > 365 ? 1 : item.age > 180 ? 0.5 : 0.1)).toLocaleString()}K
                </span>
              </div>
            </div>
          </div>
        </div>
        <div className="border-t px-6 py-3 flex justify-end">
          <Button variant="outline" size="sm" onClick={onClose}>{t('agingClose')}</Button>
        </div>
      </div>
    </div>
  );
}

// ── Tooltips ───────────────────────────────────────────────────────────────────

function TrendTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ value: number }>; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border bg-white px-3 py-2 shadow dark:bg-gray-800">
      <p className="text-xs font-medium">{label}</p>
      <p className="text-sm font-bold text-amber-600">฿{(payload[0]!.value / 1_000_000).toFixed(2)}M</p>
      <p className="text-xs text-muted-foreground">Total provision</p>
    </div>
  );
}

// ── Main Component ─────────────────────────────────────────────────────────────

export function InventoryAgingPage() {
  const [period, setPeriod] = useState<Period>('2026-04');
  const [loading, setLoading] = useState(true);
  const [drillItem, setDrillItem] = useState<AgingItem | null>(null);
  const t = useTranslations('MonthEnd');

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 500);
    return () => clearTimeout(timer);
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col gap-4 p-6">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-8 w-72" />
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-24 rounded-xl" />)}
        </div>
        <Skeleton className="h-64 rounded-xl" />
        <Skeleton className="h-48 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 p-6">
      {drillItem && <DrilldownModal item={drillItem} onClose={() => setDrillItem(null)} />}

      <MonthendHeader
        title={t('agingTitle')}
        subtitle={t('agingSubtitle')}
        period={period}
        onPeriodChange={setPeriod}
        varianceType="default"
      />

      {/* Age Bucket Cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {AGING_BUCKETS.map((bucket) => (
          <Card key={bucket.label} className={cn(
            bucket.label === '0–90 days' ? 'border-green-200 bg-green-50/30 dark:bg-green-950/10' :
            bucket.label === '91–180 days' ? 'border-amber-200 bg-amber-50/30 dark:bg-amber-950/10' :
            bucket.label === '181–365 days' ? 'border-orange-200 bg-orange-50/30 dark:bg-orange-950/10' :
            'border-red-200 bg-red-50/30 dark:bg-red-950/10'
          )}>
            <CardContent className="pt-4 space-y-1">
              <p className="text-xs font-semibold text-muted-foreground">{bucket.label}</p>
              <p className="text-lg font-bold">฿{(bucket.value / 1_000_000).toFixed(1)}M</p>
              <p className="text-xs text-muted-foreground">{bucket.pct}% of total</p>
              <div className="border-t pt-1">
                <p className="text-xs text-muted-foreground">Provision ({bucket.provisionRate})</p>
                <p className={cn('text-sm font-semibold', bucket.provision > 0 ? 'text-red-600' : 'text-muted-foreground')}>
                  {bucket.provision > 0 ? `฿${(bucket.provision / 1_000_000).toFixed(2)}M` : '—'}
                </p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Provision Summary */}
      <Card>
        <CardContent className="pt-6">
          <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
            <HeroStat label={t('agingHeroTotal')} value="฿245.6M" />
            <HeroStat label={t('agingHeroProvision')} value="฿11.54M (4.7%)" />
            <HeroStat label={t('agingHeroPrevProv')} value="฿9.85M" />
            <HeroStat label={t('agingHeroAddlProv')} value="+฿1.69M 🟡" />
          </div>
        </CardContent>
      </Card>

      {/* Action Items Table */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Items Requiring Action — Apr 2026</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  <th className="py-3 text-left">{t('agingColCode')}</th>
                  <th className="py-3 text-left">{t('agingColDesc')}</th>
                  <th className="py-3 text-right">{t('agingColAge')}</th>
                  <th className="py-3 text-right">{t('agingColValue')}</th>
                  <th className="py-3 text-center">{t('agingColLastMov')}</th>
                  <th className="py-3 text-left">{t('agingColAction')}</th>
                </tr>
              </thead>
              <tbody>
                {ACTION_ITEMS.map((item) => (
                  <tr
                    key={item.code}
                    className={cn('cursor-pointer border-b transition-colors hover:bg-muted/40', ageRowColor(item.age))}
                    onClick={() => setDrillItem(item)}
                  >
                    <td className="py-3 font-mono text-xs">{item.code}</td>
                    <td className="py-3">{item.desc}</td>
                    <td className={cn('py-3 text-right', ageTextColor(item.age))}>{item.age}d</td>
                    <td className="py-3 text-right font-medium">฿{item.valuek}K</td>
                    <td className="py-3 text-center text-xs text-muted-foreground">{item.lastMov}</td>
                    <td className="py-3">
                      <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium',
                        item.action.includes('Write-off') ? 'bg-red-100 text-red-700' :
                        item.action.includes('Scrap') ? 'bg-orange-100 text-orange-700' :
                        'bg-blue-100 text-blue-700'
                      )}>
                        {item.action}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Stacked Bar Chart */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Age Distribution by Category (฿M)</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={STACKED_DATA} margin={{ top: 10, right: 20, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="cat" tick={{ fontSize: 12 }} />
              <YAxis tickFormatter={(v) => `฿${v}M`} tick={{ fontSize: 11 }} />
              <Tooltip formatter={(value: number) => [`฿${value}M`, '']} />
              <Legend />
              <Bar dataKey="d0_90"    name="0–90d"    stackId="a" fill="#22c55e" />
              <Bar dataKey="d91_180"  name="91–180d"  stackId="a" fill="#f59e0b" />
              <Bar dataKey="d181_365" name="181–365d" stackId="a" fill="#f97316" />
              <Bar dataKey="d365p"    name=">365d"    stackId="a" fill="#ef4444" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Trend Chart */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">{t('agingTrendTitle')}</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={TREND_DATA} margin={{ top: 10, right: 20, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} />
              <YAxis tickFormatter={(v) => `฿${(v / 1_000_000).toFixed(1)}M`} tick={{ fontSize: 11 }} />
              <Tooltip content={<TrendTooltip />} />
              <Bar dataKey="provision" fill="#f59e0b" radius={[4, 4, 0, 0]} name="Total Provision" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
