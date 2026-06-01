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
  HeroStat,
  type Period,
} from './shared';

// ── Types ──────────────────────────────────────────────────────────────────────

type RevalRow = {
  code: string;
  desc: string;
  oldStd: number;
  newStd: number;
  qty: number;
  unit: string;
  impact: number;
};

// ── Mock data ──────────────────────────────────────────────────────────────────

const REVAL_DATA: RevalRow[] = [
  { code: '7009KWP886-29', desc: 'Steel Sheet SS400',  oldStd: 35.0,  newStd: 37.0,  qty: 8500,  unit: 'KG', impact: 17000   },
  { code: 'Bearing-NSK-1', desc: 'NSK Bearing 6204',   oldStd: 2400,  newStd: 2200,  qty: 350,   unit: 'PC', impact: -70000  },
  { code: '7004KWP945-2',  desc: 'Copper Wire Cu101',  oldStd: 285.0, newStd: 298.0, qty: 1200,  unit: 'KG', impact: 15600   },
  { code: '7004KWP886-31', desc: 'Aluminum Coil 3mm',  oldStd: 185.0, newStd: 180.0, qty: 5400,  unit: 'KG', impact: -27000  },
  { code: '7004KWP886-21', desc: 'PCB Main Board AW',  oldStd: 2100,  newStd: 2280,  qty: 280,   unit: 'PC', impact: 50400   },
  { code: '7004KWP886-55', desc: 'Motor Winding Wire', oldStd: 310.0, newStd: 298.0, qty: 2800,  unit: 'KG', impact: -33600  },
];

const FX_POSITIONS = [
  {
    currency: 'USD',
    pos: 'Import POs × 12',
    value: 18500000,
    rateChange: -0.8,
    impact: -148000,
    description: 'USD/THB moved from 34.85 → 34.57 — 12 open import POs affected',
  },
  {
    currency: 'CNY',
    pos: 'Import POs × 8',
    value: 7800000,
    rateChange: -1.5,
    impact: -117000,
    description: 'CNY/THB moved from 4.82 → 4.75 — 8 open import POs from China suppliers',
  },
];

const TREND_DATA = [
  { month: 'Jan', impact: -300000  },
  { month: 'Feb', impact: -800000  },
  { month: 'Mar', impact: -1400000 },
  { month: 'Apr', impact: -2050000 },
];

// ── Standard Price History ─────────────────────────────────────────────────────

const PRICE_HISTORY: Record<string, { date: string; price: number; note: string }[]> = {
  '7009KWP886-29': [
    { date: '2025-01-01', price: 32.0,  note: 'Initial standard cost 2025' },
    { date: '2025-07-01', price: 35.0,  note: 'Mid-year revision — HRC index Q2' },
    { date: '2026-05-01', price: 37.0,  note: 'Apr 2026 revaluation — Q1 market' },
  ],
  'Bearing-NSK-1': [
    { date: '2025-01-01', price: 2600, note: 'Initial standard cost 2025' },
    { date: '2025-10-01', price: 2400, note: 'NSK global price reduction Oct 2025' },
    { date: '2026-05-01', price: 2200, note: 'Apr 2026 revaluation — further reduction' },
  ],
};

function getPriceHistory(code: string) {
  return PRICE_HISTORY[code] ?? [
    { date: '2025-01-01', price: 0, note: 'Initial standard' },
    { date: '2026-05-01', price: 0, note: 'Apr 2026 revaluation' },
  ];
}

// ── Drilldown Modal ────────────────────────────────────────────────────────────

function DrilldownModal({ row, onClose }: { row: RevalRow; onClose: () => void }) {
  const t = useTranslations('MonthEnd');
  const history = getPriceHistory(row.code);
  const priceChange = row.newStd - row.oldStd;
  const pctChange = (priceChange / row.oldStd) * 100;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div className="w-full max-w-xl rounded-xl bg-white shadow-2xl dark:bg-gray-900 overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="border-b px-6 py-4 flex items-center justify-between">
          <div>
            <h2 className="font-semibold text-base">{row.code} — {row.desc}</h2>
            <p className="text-xs text-muted-foreground">
              Standard: ฿{row.oldStd} → ฿{row.newStd} ({pctChange >= 0 ? '+' : ''}{pctChange.toFixed(1)}%) · Impact: {row.impact >= 0 ? '+' : ''}฿{Math.abs(row.impact).toLocaleString()}
            </p>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground text-lg">✕</button>
        </div>
        <div className="overflow-y-auto max-h-[65vh] px-6 py-4 space-y-5">
          {/* Price History */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">{t('revDrillTitle')}</p>
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b text-xs text-muted-foreground">
                  <th className="py-2 text-left">{t('revDrillDate')}</th>
                  <th className="py-2 text-right">{t('revDrillPrice')}</th>
                  <th className="py-2 text-left">Note</th>
                </tr>
              </thead>
              <tbody>
                {history.map((h, i) => (
                  <tr key={i} className={cn('border-b', i === history.length - 1 && 'bg-blue-50/50 dark:bg-blue-950/10')}>
                    <td className="py-2 font-mono text-xs">{h.date}</td>
                    <td className="py-2 text-right font-medium">฿{(h.price || (i === 0 ? row.oldStd : row.newStd)).toLocaleString()}</td>
                    <td className="py-2 text-xs text-muted-foreground">{h.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Impact Calculation */}
          <div className="rounded-lg border bg-muted/20 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Impact Calculation</p>
            <div className="space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Price Change</span>
                <span className={cn('font-medium', priceChange >= 0 ? 'text-red-600' : 'text-green-600')}>
                  {priceChange >= 0 ? '+' : ''}฿{priceChange} / {row.unit}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Stock Qty (at revaluation date)</span>
                <span>{row.qty.toLocaleString()} {row.unit}</span>
              </div>
              <div className="flex justify-between border-t pt-1 font-semibold">
                <span>Inventory Revaluation Impact</span>
                <span className={row.impact >= 0 ? 'text-red-600' : 'text-green-600'}>
                  {row.impact >= 0 ? '+' : ''}฿{Math.abs(row.impact).toLocaleString()}
                </span>
              </div>
            </div>
          </div>
        </div>
        <div className="border-t px-6 py-3 flex justify-end">
          <Button variant="outline" size="sm" onClick={onClose}>{t('revClose')}</Button>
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
      <p className="text-sm font-bold text-red-600">-฿{(Math.abs(val) / 1_000_000).toFixed(2)}M</p>
      <p className="text-xs text-muted-foreground">Inventory decrease</p>
    </div>
  );
}

// ── Main Component ─────────────────────────────────────────────────────────────

export function RevaluationPage() {
  const [period, setPeriod] = useState<Period>('2026-04');
  const [loading, setLoading] = useState(true);
  const [drillRow, setDrillRow] = useState<RevalRow | null>(null);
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
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {[0, 1, 2].map((i) => <Skeleton key={i} className="h-24 rounded-xl" />)}
        </div>
        <Skeleton className="h-64 rounded-xl" />
        <Skeleton className="h-48 rounded-xl" />
      </div>
    );
  }

  const stdRevalTotal = REVAL_DATA.reduce((s, r) => s + r.impact, 0);

  return (
    <div className="flex flex-col gap-6 p-6">
      {drillRow && <DrilldownModal row={drillRow} onClose={() => setDrillRow(null)} />}

      <MonthendHeader
        title={t('revTitle')}
        subtitle={t('revSubtitle')}
        period={period}
        onPeriodChange={setPeriod}
        varianceType="default"
      />

      {/* Hero Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="bg-blue-50/40 dark:bg-blue-950/10">
          <CardContent className="pt-5 space-y-1">
            <p className="text-xs text-muted-foreground">{t('revHeroStdReval')}</p>
            <p className="text-xl font-bold text-red-600">-฿1.2M</p>
            <p className="text-xs text-muted-foreground">24 materials revalued</p>
          </CardContent>
        </Card>
        <Card className="bg-purple-50/40 dark:bg-purple-950/10">
          <CardContent className="pt-5 space-y-2">
            <p className="text-xs text-muted-foreground">{t('revHeroFxReval')}</p>
            <p className="text-xl font-bold text-red-600">-฿850K</p>
            <div className="space-y-0.5 text-xs text-muted-foreground">
              <div>USD -฿620K</div>
              <div>CNY -฿230K</div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-red-50/40 dark:bg-red-950/10">
          <CardContent className="pt-5 space-y-1">
            <p className="text-xs text-muted-foreground">{t('revHeroTotal')}</p>
            <p className="text-xl font-bold text-red-600">-฿2.05M</p>
            <p className="text-xs text-muted-foreground">Inventory ↓</p>
          </CardContent>
        </Card>
      </div>

      {/* Standard Cost Revaluation Table */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Standard Cost Revaluation — Selected Materials</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  <th className="py-3 text-left">{t('revColCode')}</th>
                  <th className="py-3 text-left">{t('revColDesc')}</th>
                  <th className="py-3 text-right">{t('revColOldStd')}</th>
                  <th className="py-3 text-right">{t('revColNewStd')}</th>
                  <th className="py-3 text-right">{t('revColQty')}</th>
                  <th className="py-3 text-right">{t('revColImpact')}</th>
                </tr>
              </thead>
              <tbody>
                {REVAL_DATA.map((row) => {
                  const chg = row.newStd - row.oldStd;
                  return (
                    <tr
                      key={row.code}
                      className="cursor-pointer border-b transition-colors hover:bg-muted/40"
                      onClick={() => setDrillRow(row)}
                    >
                      <td className="py-3 font-mono text-xs">{row.code}</td>
                      <td className="py-3">{row.desc}</td>
                      <td className="py-3 text-right">฿{row.oldStd.toLocaleString()}</td>
                      <td className="py-3 text-right">
                        <span className={cn('font-medium', chg >= 0 ? 'text-red-600' : 'text-green-600')}>
                          ฿{row.newStd.toLocaleString()}
                        </span>
                        <span className="ml-1 text-xs text-muted-foreground">
                          ({chg >= 0 ? '+' : ''}฿{chg})
                        </span>
                      </td>
                      <td className="py-3 text-right">{row.qty.toLocaleString()} {row.unit}</td>
                      <td className={cn('py-3 text-right font-semibold', row.impact < 0 ? 'text-green-600' : 'text-red-600')}>
                        {row.impact >= 0 ? '+' : ''}฿{Math.abs(row.impact).toLocaleString()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="border-t bg-muted/20 font-semibold">
                  <td className="py-3" colSpan={5}>Net Std Cost Revaluation (6 of 24 shown)</td>
                  <td className={cn('py-3 text-right', stdRevalTotal < 0 ? 'text-green-600' : 'text-red-600')}>
                    {stdRevalTotal >= 0 ? '+' : ''}฿{Math.abs(stdRevalTotal).toLocaleString()}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* FX Revaluation */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">{t('revFxTitle')}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {FX_POSITIONS.map((fx) => (
              <div key={fx.currency} className="rounded-lg border bg-muted/10 p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-base">{fx.currency}</span>
                  <span className="font-bold text-red-600">฿{Math.abs(fx.impact / 1000).toFixed(0)}K</span>
                </div>
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Positions</span>
                    <span>{fx.pos}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Book Value</span>
                    <span>฿{(fx.value / 1_000_000).toFixed(1)}M</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Rate Change</span>
                    <span className="text-red-600">{fx.rateChange}%</span>
                  </div>
                </div>
                <p className="mt-2 text-xs text-muted-foreground">{fx.description}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Trend Chart */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">{t('revTrendTitle')}</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={TREND_DATA} margin={{ top: 10, right: 20, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} />
              <YAxis tickFormatter={(v) => `-฿${(Math.abs(v) / 1_000_000).toFixed(1)}M`} tick={{ fontSize: 11 }} />
              <Tooltip content={<TrendTooltip />} />
              <ReferenceLine y={0} stroke="#888" />
              <Bar dataKey="impact" fill="#ef4444" radius={[4, 4, 0, 0]} name="Revaluation Impact" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
