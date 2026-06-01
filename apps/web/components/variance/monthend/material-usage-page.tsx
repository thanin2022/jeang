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
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import {
  MonthendHeader,
  VarianceStatusBadge,
  AnnotationModal,
  HeroStat,
  type Period,
} from './shared';

// ── Types ──────────────────────────────────────────────────────────────────────

type UsageRow = {
  product: string;
  material: string;
  stdPerUnit: string;
  stdTotal: number;
  actTotal: number;
  unit: string;
  stdPrice: number;
  varQty: number;
  varValue: number;
  pct: number;
};

// ── Mock data ──────────────────────────────────────────────────────────────────

const USAGE_DATA: UsageRow[] = [
  { product: 'AW', material: 'Steel Sheet AW',   stdPerUnit: '0.85 KG', stdTotal: 40375, actTotal: 42100, unit: 'KG', stdPrice: 42.0,  varQty: 1725,  varValue: 72450,   pct: 4.27  },
  { product: 'AW', material: 'Copper Wire',       stdPerUnit: '0.32 KG', stdTotal: 15200, actTotal: 15580, unit: 'KG', stdPrice: 285.0, varQty: 380,   varValue: 108300,  pct: 2.50  },
  { product: 'AW', material: 'PCB Main Board',    stdPerUnit: '1 PC',    stdTotal: 47500, actTotal: 49200, unit: 'PC', stdPrice: 2100,  varQty: 1700,  varValue: 3570000, pct: 3.58  },
  { product: 'WJ', material: 'Steel Sheet SS400', stdPerUnit: '1.20 KG', stdTotal: 6461,  actTotal: 6400,  unit: 'KG', stdPrice: 35.0,  varQty: -61,   varValue: -2135,   pct: -0.94 },
  { product: 'WJ', material: 'NSK Bearing 6204',  stdPerUnit: '2 PC',    stdTotal: 10768, actTotal: 11200, unit: 'PC', stdPrice: 2400,  varQty: 432,   varValue: 1036800, pct: 4.01  },
  { product: 'WJ', material: 'Aluminum Coil',     stdPerUnit: '0.60 KG', stdTotal: 3230,  actTotal: 3180,  unit: 'KG', stdPrice: 185.0, varQty: -50,   varValue: -9250,   pct: -1.55 },
  { product: 'KA', material: 'Motor Winding',     stdPerUnit: '1.5 KG',  stdTotal: 7875,  actTotal: 8100,  unit: 'KG', stdPrice: 310.0, varQty: 225,   varValue: 69750,   pct: 2.86  },
  { product: 'KA', material: 'Rubber Seal Ring',  stdPerUnit: '4 PC',    stdTotal: 21000, actTotal: 21400, unit: 'PC', stdPrice: 12.5,  varQty: 400,   varValue: 5000,    pct: 1.90  },
];

const TREND_DATA = [
  { month: 'Jan', var: 800000  },
  { month: 'Feb', var: 1500000 },
  { month: 'Mar', var: 2200000 },
  { month: 'Apr', var: 2800000 },
];

const PRODUCT_COLORS: Record<string, string> = {
  AW: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
  WJ: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300',
  KA: 'bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-300',
};

// ── Drilldown Modal ────────────────────────────────────────────────────────────

const NSK_ORDERS = [
  { order: 'PR-2026-04-0178', stdQty: 4368, actQty: 4560, variance: 192, reason: 'Quality issue — batch BAT-NSK-0405 defect rate 4.2%' },
  { order: 'PR-2026-04-0195', stdQty: 3800, actQty: 3940, variance: 140, reason: 'New operator training — Line 1, efficiency -3.7%' },
  { order: 'PR-2026-04-0212', stdQty: 2600, actQty: 2700, variance: 100, reason: 'Machine recalibration scheduled May 5 — interim manual setup' },
];

function DrilldownModal({ row, onClose }: { row: UsageRow; onClose: () => void }) {
  const t = useTranslations('MonthEnd');
  const isNSK = row.material === 'NSK Bearing 6204';

  const orders = isNSK ? NSK_ORDERS : [
    { order: 'PR-2026-04-0110', stdQty: Math.round(row.stdTotal * 0.4), actQty: Math.round(row.actTotal * 0.4), variance: Math.round((row.actTotal - row.stdTotal) * 0.4), reason: 'Standard process deviation' },
    { order: 'PR-2026-04-0125', stdQty: Math.round(row.stdTotal * 0.35), actQty: Math.round(row.actTotal * 0.35), variance: Math.round((row.actTotal - row.stdTotal) * 0.35), reason: 'BOM revision pending engineering sign-off' },
    { order: 'PR-2026-04-0140', stdQty: Math.round(row.stdTotal * 0.25), actQty: Math.round(row.actTotal * 0.25), variance: Math.round((row.actTotal - row.stdTotal) * 0.25), reason: 'Yield improvement vs standard' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div className="w-full max-w-2xl rounded-xl bg-white shadow-2xl dark:bg-gray-900 overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="border-b px-6 py-4 flex items-center justify-between">
          <div>
            <h2 className="font-semibold text-base">{row.product} — {row.material}</h2>
            <p className="text-xs text-muted-foreground">
              Std/Unit: {row.stdPerUnit} · Std Price: ฿{row.stdPrice.toLocaleString()} · Usage Var: {row.varQty > 0 ? '+' : ''}{row.varQty.toLocaleString()} {row.unit}
            </p>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground text-lg">✕</button>
        </div>
        <div className="overflow-y-auto max-h-[70vh] px-6 py-4 space-y-5">
          {/* Production Orders */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Production Orders — {row.product} Family</p>
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b text-xs text-muted-foreground">
                  <th className="py-2 text-left">{t('matDrillOrder')}</th>
                  <th className="py-2 text-right">{t('matDrillStdUsage')}</th>
                  <th className="py-2 text-right">{t('matDrillActUsage')}</th>
                  <th className="py-2 text-right">{t('matDrillVariance')}</th>
                  <th className="py-2 text-left">{t('matDrillReasons')}</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o, i) => (
                  <tr key={i} className="border-b">
                    <td className="py-2 font-mono text-xs">{o.order}</td>
                    <td className="py-2 text-right">{o.stdQty.toLocaleString()} {row.unit}</td>
                    <td className="py-2 text-right">{o.actQty.toLocaleString()} {row.unit}</td>
                    <td className={cn('py-2 text-right font-medium', o.variance > 0 ? 'text-red-600' : 'text-green-600')}>
                      {o.variance > 0 ? '+' : ''}{o.variance.toLocaleString()}
                    </td>
                    <td className="py-2 text-xs text-muted-foreground">{o.reason}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t font-semibold">
                  <td className="py-2">Total</td>
                  <td className="py-2 text-right">{row.stdTotal.toLocaleString()}</td>
                  <td className="py-2 text-right">{row.actTotal.toLocaleString()}</td>
                  <td className={cn('py-2 text-right', row.varQty > 0 ? 'text-red-600' : 'text-green-600')}>
                    {row.varQty > 0 ? '+' : ''}{row.varQty.toLocaleString()}
                  </td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Value Impact */}
          <div className="rounded-lg border bg-muted/20 p-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Value Impact @ Std Price</p>
            <div className="flex items-center justify-between text-sm">
              <span>Qty Variance × ฿{row.stdPrice.toLocaleString()}/unit</span>
              <span className={cn('font-bold', row.varValue > 0 ? 'text-red-600' : 'text-green-600')}>
                {row.varValue > 0 ? '+' : ''}฿{row.varValue.toLocaleString()}
              </span>
            </div>
          </div>
        </div>
        <div className="border-t px-6 py-3 flex justify-end">
          <Button variant="outline" size="sm" onClick={onClose}>{t('matClose')}</Button>
        </div>
      </div>
    </div>
  );
}

// ── Tooltip ────────────────────────────────────────────────────────────────────

function TrendTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ value: number }>; label?: string }) {
  if (!active || !payload?.length) return null;
  const val = payload[0]!.value;
  return (
    <div className="rounded-lg border bg-white px-3 py-2 shadow dark:bg-gray-800">
      <p className="text-xs font-medium">{label}</p>
      <p className="text-sm font-bold text-amber-600">+฿{(val / 1_000_000).toFixed(1)}M</p>
      <p className="text-xs text-muted-foreground">Unfavorable (over-consumption)</p>
    </div>
  );
}

// ── Main Component ─────────────────────────────────────────────────────────────

export function MaterialUsagePage() {
  const [period, setPeriod] = useState<Period>('2026-04');
  const [loading, setLoading] = useState(true);
  const [drillRow, setDrillRow] = useState<UsageRow | null>(null);
  const [annotationRow, setAnnotationRow] = useState<UsageRow | null>(null);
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
          {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-20 rounded-xl" />)}
        </div>
        <Skeleton className="h-64 rounded-xl" />
        <Skeleton className="h-48 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 p-6">
      {drillRow && <DrilldownModal row={drillRow} onClose={() => setDrillRow(null)} />}
      {annotationRow && (
        <AnnotationModal
          title={`${annotationRow.product} — ${annotationRow.material}`}
          varianceType="material-usage"
          onClose={() => setAnnotationRow(null)}
        />
      )}

      <MonthendHeader
        title={t('matTitle')}
        subtitle={t('matSubtitle')}
        period={period}
        onPeriodChange={setPeriod}
        varianceType="material-usage"
      />

      {/* Hero Stats */}
      <Card>
        <CardContent className="pt-6">
          <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
            <HeroStat label={t('matHeroOutput')} value="47,250 units (Plan 48,000)" />
            <HeroStat label={t('matHeroStdCost')} value="฿95.4M" />
            <HeroStat label={t('matHeroActCost')} value="฿98.2M" />
            <HeroStat label={t('matHeroVar')} value="+฿2.8M 🟡" />
          </div>
        </CardContent>
      </Card>

      {/* Main Table */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Material Usage Detail — Apr 2026</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  <th className="py-3 text-left">{t('matColProduct')}</th>
                  <th className="py-3 text-left">{t('matColMaterial')}</th>
                  <th className="py-3 text-center">{t('matColStdPerUnit')}</th>
                  <th className="py-3 text-right">{t('matColStdTotal')}</th>
                  <th className="py-3 text-right">{t('matColActTotal')}</th>
                  <th className="py-3 text-right">{t('matColVarQty')}</th>
                  <th className="py-3 text-right">{t('matColValueVar')}</th>
                  <th className="py-3 text-center">{t('matColPct')}</th>
                  <th className="py-3" />
                </tr>
              </thead>
              <tbody>
                {USAGE_DATA.map((row, idx) => (
                  <tr
                    key={idx}
                    className="cursor-pointer border-b transition-colors hover:bg-muted/40"
                    onClick={() => setDrillRow(row)}
                  >
                    <td className="py-3">
                      <span className={cn('rounded-full px-2 py-0.5 text-xs font-bold', PRODUCT_COLORS[row.product] ?? 'bg-muted text-muted-foreground')}>
                        {row.product}
                      </span>
                    </td>
                    <td className="py-3">{row.material}</td>
                    <td className="py-3 text-center text-xs text-muted-foreground">{row.stdPerUnit}</td>
                    <td className="py-3 text-right">{row.stdTotal.toLocaleString()} {row.unit}</td>
                    <td className="py-3 text-right">{row.actTotal.toLocaleString()} {row.unit}</td>
                    <td className={cn('py-3 text-right font-medium', row.varQty > 0 ? 'text-red-600' : 'text-green-600')}>
                      {row.varQty > 0 ? '+' : ''}{row.varQty.toLocaleString()}
                    </td>
                    <td className={cn('py-3 text-right font-semibold', row.varValue > 0 ? 'text-red-600' : 'text-green-600')}>
                      {row.varValue > 0 ? '+' : ''}฿{Math.abs(row.varValue) >= 1000000
                        ? `${(row.varValue / 1000000).toFixed(2)}M`
                        : row.varValue.toLocaleString()}
                    </td>
                    <td className="py-3 text-center">
                      <VarianceStatusBadge pct={row.pct} label={`${row.pct >= 0 ? '+' : ''}${row.pct.toFixed(2)}%`} />
                    </td>
                    <td className="py-3 text-right" onClick={(e) => e.stopPropagation()}>
                      {Math.abs(row.pct) > 3 && (
                        <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => setAnnotationRow(row)}>
                          Annotate
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t bg-muted/20 font-semibold">
                  <td className="py-3" colSpan={6}>Total Usage Variance</td>
                  <td className="py-3 text-right text-red-600">+฿2.80M</td>
                  <td className="py-3 text-center">
                    <VarianceStatusBadge pct={2.93} label="+2.93%" />
                  </td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Trend Chart */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">{t('matTrendTitle')}</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={TREND_DATA} margin={{ top: 10, right: 20, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} />
              <YAxis tickFormatter={(v) => `+฿${(v / 1_000_000).toFixed(1)}M`} tick={{ fontSize: 11 }} />
              <Tooltip content={<TrendTooltip />} />
              <ReferenceLine y={0} stroke="#888" />
              <Bar dataKey="var" fill="#f59e0b" radius={[4, 4, 0, 0]} name="Usage Variance" />
            </BarChart>
          </ResponsiveContainer>
          <p className="mt-1 text-center text-xs text-muted-foreground">Positive = Unfavorable (actual consumption exceeds standard)</p>
        </CardContent>
      </Card>
    </div>
  );
}
