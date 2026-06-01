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

type OrderRow = {
  order: string;
  material: string;
  desc: string;
  qty: number;
  targetThb: number;
  actThb: number;
  varThb: number;
  pct: number;
  status: 'Settled' | 'WIP';
};

// ── Mock data ──────────────────────────────────────────────────────────────────

const ORDER_DATA: OrderRow[] = [
  { order: 'PR-2026-04-0123', material: '1SAE12X', desc: 'AW Series 12kW', qty: 1200, targetThb: 845000,  actThb: 876000,  varThb: 31000,  pct: 3.67,  status: 'Settled' },
  { order: 'PR-2026-04-0145', material: '1SAW65B', desc: 'AW Series 65W',  qty: 1800, targetThb: 1320000, actThb: 1278000, varThb: -42000, pct: -3.18, status: 'Settled' },
  { order: 'PR-2026-04-0178', material: '1SWJ84S', desc: 'WJ 2440ZK',      qty: 2184, targetThb: 1950000, actThb: 2080000, varThb: 130000, pct: 6.67,  status: 'WIP'     },
  { order: 'PR-2026-04-0201', material: '1SKA55P', desc: 'KA Series 55kW', qty: 480,  targetThb: 2160000, actThb: 2095000, varThb: -65000, pct: -3.01, status: 'Settled' },
  { order: 'PR-2026-04-0215', material: '1SAE08X', desc: 'AW Series 8kW',  qty: 960,  targetThb: 614400,  actThb: 638000,  varThb: 23600,  pct: 3.84,  status: 'Settled' },
  { order: 'PR-2026-04-0230', material: '1SWJ55S', desc: 'WJ 1855ZK',      qty: 1560, targetThb: 1248000, actThb: 1220000, varThb: -28000, pct: -2.24, status: 'Settled' },
  { order: 'PR-2026-04-0245', material: '1SCDU22', desc: 'CDU KKC 22kW',   qty: 320,  targetThb: 1120000, actThb: 1185000, varThb: 65000,  pct: 5.80,  status: 'Settled' },
  { order: 'PR-2026-04-0260', material: '1SAW45B', desc: 'AW Series 45W',  qty: 720,  targetThb: 720000,  actThb: 742000,  varThb: 22000,  pct: 3.06,  status: 'Settled' },
];

const TREND_DATA = [
  { month: 'Jan', var: 800000  },
  { month: 'Feb', var: 1500000 },
  { month: 'Mar', var: 2100000 },
  { month: 'Apr', var: 2800000 },
];

// ── Drilldown Modal ────────────────────────────────────────────────────────────

const WJ_DECOMP = [
  { category: 'Input Price Variance',    varThb: 42000,  pct: 2.2, note: 'Steel sheet price increase — LME driven' },
  { category: 'Input Quantity Variance', varThb: 65000,  pct: 3.3, note: 'Bearing over-consumption (see Material Usage)' },
  { category: 'Resource-Usage Variance', varThb: 18000,  pct: 0.9, note: 'Direct labor hours +5% vs standard' },
  { category: 'Lot Size Variance',       varThb: 5000,   pct: 0.3, note: 'Order qty below minimum batch — setup dilution' },
  { category: 'Total',                   varThb: 130000, pct: 6.7, note: '' },
];

function DrilldownModal({ row, onClose }: { row: OrderRow; onClose: () => void }) {
  const t = useTranslations('MonthEnd');
  const isWJ = row.order === 'PR-2026-04-0178';

  const decomp = isWJ ? WJ_DECOMP : [
    { category: 'Material Variance',  varThb: Math.round(row.varThb * 0.6),  pct: +(row.pct * 0.6).toFixed(1),  note: 'Price movement vs standard cost' },
    { category: 'Labor / OH Variance',varThb: Math.round(row.varThb * 0.3),  pct: +(row.pct * 0.3).toFixed(1),  note: 'Overhead absorption delta' },
    { category: 'Other',              varThb: Math.round(row.varThb * 0.1),  pct: +(row.pct * 0.1).toFixed(1),  note: 'Rounding / miscellaneous' },
    { category: 'Total',              varThb: row.varThb,                    pct: +row.pct.toFixed(1),           note: '' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div className="w-full max-w-2xl rounded-xl bg-white shadow-2xl dark:bg-gray-900 overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="border-b px-6 py-4 flex items-center justify-between">
          <div>
            <h2 className="font-semibold text-base">{row.order} — {row.desc}</h2>
            <p className="text-xs text-muted-foreground">
              Material: {row.material} · Qty: {row.qty.toLocaleString()} PC · Status:
              <span className={cn('ml-1 rounded-full px-1.5 py-0.5 text-[11px] font-semibold',
                row.status === 'Settled' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'
              )}>
                {row.status}
              </span>
            </p>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground text-lg">✕</button>
        </div>
        <div className="overflow-y-auto max-h-[70vh] px-6 py-4 space-y-5">
          {/* Financial Summary */}
          <div className="grid grid-cols-3 gap-4">
            {[
              { label: 'Target Cost', value: `฿${(row.targetThb / 1000).toFixed(0)}K` },
              { label: 'Actual Cost', value: `฿${(row.actThb / 1000).toFixed(0)}K` },
              { label: 'Variance', value: `${row.varThb >= 0 ? '+' : ''}฿${(Math.abs(row.varThb) / 1000).toFixed(0)}K (${row.pct >= 0 ? '+' : ''}${row.pct.toFixed(2)}%)` },
            ].map((s) => (
              <div key={s.label} className="rounded-lg border bg-muted/20 p-3 text-center">
                <p className="text-xs text-muted-foreground">{s.label}</p>
                <p className="font-bold text-sm mt-0.5">{s.value}</p>
              </div>
            ))}
          </div>

          {/* Variance Decomposition */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">{t('prodDrillTitle')}</p>
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b text-xs text-muted-foreground">
                  <th className="py-2 text-left">{t('prodDrillCategory')}</th>
                  <th className="py-2 text-right">{t('prodDrillAmount')}</th>
                  <th className="py-2 text-right">{t('prodDrillPct')}</th>
                  <th className="py-2 text-left">{t('prodDrillNote')}</th>
                </tr>
              </thead>
              <tbody>
                {decomp.map((d, i) => {
                  const isTotal = d.category === 'Total';
                  return (
                    <tr key={i} className={cn('border-b', isTotal && 'font-semibold bg-muted/20')}>
                      <td className="py-2">{d.category}</td>
                      <td className={cn('py-2 text-right', d.varThb > 0 ? 'text-red-600' : 'text-green-600')}>
                        {d.varThb > 0 ? '+' : ''}฿{Math.abs(d.varThb).toLocaleString()}
                      </td>
                      <td className={cn('py-2 text-right', d.pct > 0 ? 'text-red-600' : 'text-green-600')}>
                        {d.pct > 0 ? '+' : ''}{d.pct}%
                      </td>
                      <td className="py-2 text-xs text-muted-foreground">{d.note}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* WIP Settlement Plan */}
          {row.status === 'WIP' && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 dark:border-amber-700 dark:bg-amber-950/20">
              <p className="text-xs font-semibold uppercase tracking-wider text-amber-700 mb-2">{t('prodDrillWipPlan')}</p>
              <ul className="space-y-1 text-sm text-amber-800 dark:text-amber-300">
                <li>• Order expected to TECO (technically complete) by <strong>May 10, 2026</strong></li>
                <li>• Settlement rule: PRD → GL 5180100 (Price Difference)</li>
                <li>• Estimated settlement amount: ฿130,000 (unfavorable)</li>
                <li>• Requires Plant Controller sign-off before posting</li>
              </ul>
            </div>
          )}
        </div>
        <div className="border-t px-6 py-3 flex justify-end">
          <Button variant="outline" size="sm" onClick={onClose}>{t('prodClose')}</Button>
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
    </div>
  );
}

// ── Main Component ─────────────────────────────────────────────────────────────

export function ProductionOrderPage() {
  const [period, setPeriod] = useState<Period>('2026-04');
  const [loading, setLoading] = useState(true);
  const [drillRow, setDrillRow] = useState<OrderRow | null>(null);
  const [annotationRow, setAnnotationRow] = useState<OrderRow | null>(null);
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
          title={`${annotationRow.order} Production Order`}
          varianceType="production-order"
          onClose={() => setAnnotationRow(null)}
        />
      )}

      <MonthendHeader
        title={t('prodTitle')}
        subtitle={t('prodSubtitle')}
        period={period}
        onPeriodChange={setPeriod}
        varianceType="production-order"
      />

      {/* Hero Stats */}
      <Card>
        <CardContent className="pt-6">
          <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
            <HeroStat label={t('prodHeroOrders')} value="138" />
            <HeroStat label={t('prodHeroTarget')} value="฿89.5M" />
            <HeroStat label={t('prodHeroActual')} value="฿92.3M" />
            <HeroStat label={t('prodHeroVar')} value="+฿2.8M (+3.1%) 🟡" />
          </div>
        </CardContent>
      </Card>

      {/* Main Table */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Production Orders — Top Variances — Apr 2026</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  <th className="py-3 text-left">{t('prodColOrder')}</th>
                  <th className="py-3 text-left">{t('prodColMaterial')}</th>
                  <th className="py-3 text-left">{t('prodColDesc')}</th>
                  <th className="py-3 text-right">{t('prodColQty')}</th>
                  <th className="py-3 text-right">{t('prodColTarget')}</th>
                  <th className="py-3 text-right">{t('prodColActual')}</th>
                  <th className="py-3 text-right">{t('prodColVar')}</th>
                  <th className="py-3 text-center">{t('prodColPct')}</th>
                  <th className="py-3 text-center">{t('prodColStatus')}</th>
                  <th className="py-3" />
                </tr>
              </thead>
              <tbody>
                {ORDER_DATA.map((row) => (
                  <tr
                    key={row.order}
                    className="cursor-pointer border-b transition-colors hover:bg-muted/40"
                    onClick={() => setDrillRow(row)}
                  >
                    <td className="py-3 font-mono text-xs">{row.order}</td>
                    <td className="py-3 font-mono text-xs">{row.material}</td>
                    <td className="py-3">{row.desc}</td>
                    <td className="py-3 text-right">{row.qty.toLocaleString()}</td>
                    <td className="py-3 text-right">{row.targetThb.toLocaleString()}</td>
                    <td className="py-3 text-right">{row.actThb.toLocaleString()}</td>
                    <td className={cn('py-3 text-right font-semibold', row.varThb > 0 ? 'text-red-600' : 'text-green-600')}>
                      {row.varThb >= 0 ? '+' : ''}{row.varThb.toLocaleString()}
                    </td>
                    <td className="py-3 text-center">
                      <VarianceStatusBadge pct={row.pct} label={`${row.pct >= 0 ? '+' : ''}${row.pct.toFixed(2)}%`} />
                    </td>
                    <td className="py-3 text-center">
                      <span className={cn(
                        'rounded-full px-2 py-0.5 text-xs font-semibold',
                        row.status === 'Settled' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700',
                      )}>
                        {row.status === 'Settled' ? t('prodStatusSettled') : t('prodStatusWip')}
                      </span>
                    </td>
                    <td className="py-3 text-right" onClick={(e) => e.stopPropagation()}>
                      {Math.abs(row.pct) > 5 && (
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
                  <td className="py-3" colSpan={4}>8 shown of 138 orders</td>
                  <td className="py-3 text-right">89,977,400</td>
                  <td className="py-3 text-right">92,714,000</td>
                  <td className="py-3 text-right text-red-600">+136,600</td>
                  <td className="py-3 text-center">
                    <VarianceStatusBadge pct={3.1} label="+3.10%" />
                  </td>
                  <td colSpan={2} />
                </tr>
              </tfoot>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Trend Chart */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">{t('prodTrendTitle')}</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={TREND_DATA} margin={{ top: 10, right: 20, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} />
              <YAxis tickFormatter={(v) => `฿${(v / 1_000_000).toFixed(1)}M`} tick={{ fontSize: 11 }} />
              <Tooltip content={<TrendTooltip />} />
              <ReferenceLine y={0} stroke="#888" />
              <Bar dataKey="var" fill="#f59e0b" radius={[4, 4, 0, 0]} name="Order Variance" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
