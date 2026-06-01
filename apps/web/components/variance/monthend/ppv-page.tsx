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

type PpvRow = {
  code: string;
  desc: string;
  vendor: string;
  stdPrice: number;
  actPrice: number;
  qty: number;
  unit: string;
  ppvThb: number;
  pct: number;
  status: 'U' | 'F';
};

// ── Mock data ──────────────────────────────────────────────────────────────────

const PPV_DATA: PpvRow[] = [
  { code: '7009KWP886-29', desc: 'Steel Sheet SS400',      vendor: 'บางไทร อุตสาหกรรม', stdPrice: 35.00, actPrice: 37.20, qty: 21500, unit: 'KG', ppvThb: 47300,  pct: 6.29,  status: 'U' },
  { code: '7009KWP886-20', desc: 'Steel Sheet AW (thick)', vendor: 'Thai Steel Cable',    stdPrice: 42.00, actPrice: 40.50, qty: 35000, unit: 'KG', ppvThb: -52500, pct: -3.57, status: 'F' },
  { code: '7004KWP945-2',  desc: 'Copper Wire Cu101',      vendor: 'Furukawa Electric',   stdPrice: 285.0, actPrice: 295.0, qty: 8400,  unit: 'KG', ppvThb: 84000,  pct: 3.51,  status: 'U' },
  { code: '7004KWP886-31', desc: 'Aluminum Coil 3mm',      vendor: 'Novelis Thailand',    stdPrice: 185.0, actPrice: 182.0, qty: 18500, unit: 'KG', ppvThb: -55500, pct: -1.62, status: 'F' },
  { code: '7004KWP886-21', desc: 'PCB Main Board AW',      vendor: 'Shindengen Thailand', stdPrice: 2100,  actPrice: 2280,  qty: 1200,  unit: 'PC', ppvThb: 216000, pct: 8.57,  status: 'U' },
  { code: '7004KWP886-10', desc: 'Rubber Seal Ring',       vendor: 'Thai Rubber Ind.',    stdPrice: 12.50, actPrice: 12.30, qty: 89000, unit: 'PC', ppvThb: -17800, pct: -1.60, status: 'F' },
  { code: '7004KWP945-8',  desc: 'NSK Bearing 6204',       vendor: 'NSK Thailand',        stdPrice: 2400,  actPrice: 2520,  qty: 350,   unit: 'PC', ppvThb: 42000,  pct: 5.00,  status: 'U' },
  { code: '7004KWP886-55', desc: 'Motor Winding Wire',     vendor: 'Phelps Dodge TH',     stdPrice: 310.0, actPrice: 298.0, qty: 4200,  unit: 'KG', ppvThb: -50400, pct: -3.87, status: 'F' },
];

const TREND_DATA = [
  { month: 'Jan', ppv: -2100000 },
  { month: 'Feb', ppv: -3800000 },
  { month: 'Mar', ppv: -5200000 },
  { month: 'Apr', ppv: -8500000 },
];

// ── Drill-down data ────────────────────────────────────────────────────────────

type PoReceipt = { po: string; grDate: string; qty: number; actPrice: number; variance: number };

const DRILL_DATA: Record<string, {
  receipts: PoReceipt[];
  rootCause: string[];
  actions: string[];
}> = {
  '7009KWP886-29': {
    receipts: [
      { po: '4500001234', grDate: 'Apr 05', qty: 8000,  actPrice: 36.50, variance: 12000  },
      { po: '4500001289', grDate: 'Apr 12', qty: 6500,  actPrice: 37.50, variance: 16250  },
      { po: '4500001305', grDate: 'Apr 22', qty: 7000,  actPrice: 37.80, variance: 19600  },
    ],
    rootCause: [
      'Global hot-rolled coil index (HRC) rose 6.3% in Q1 2026 — LME base price effect.',
      'บางไทร อุตสาหกรรม applied fuel surcharge effective Apr 1, 2026 (+฿1.20/KG).',
      'Emergency last-minute order on PO 4500001305 at spot rate — no blanket coverage.',
    ],
    actions: [
      'Renegotiate blanket PO with บางไทร for Q3 2026 with volume commitment (target ฿35.50/KG).',
      'Evaluate secondary supplier Thai Steel Cable as backup to reduce dependency.',
    ],
  },
  '7004KWP886-21': {
    receipts: [
      { po: '4500001401', grDate: 'Apr 03', qty: 400, actPrice: 2250, variance: 60000 },
      { po: '4500001438', grDate: 'Apr 14', qty: 500, actPrice: 2290, variance: 95000 },
      { po: '4500001472', grDate: 'Apr 25', qty: 300, actPrice: 2310, variance: 63000 },
    ],
    rootCause: [
      'PCB component shortage (IC shortage cycle) drove Shindengen to raise list prices by 8.6%.',
      'Engineering spec change: AW Series now requires PCB Rev.3 — higher BOM cost vs standard.',
      'No forward contracts in place — all procurement at spot.',
    ],
    actions: [
      'Initiate 6-month fixed-price agreement with Shindengen Thailand for 1,500 PC/month.',
      'Review BOM standard cost — update standard to ฿2,280 from Jul 2026.',
      'Evaluate alternate PCB supplier (Delta Electronics TH) for next qualification.',
    ],
  },
};

function getDrillData(code: string) {
  return DRILL_DATA[code] ?? {
    receipts: [
      { po: '4500001100', grDate: 'Apr 08', qty: 5000, actPrice: 0, variance: 0 },
      { po: '4500001101', grDate: 'Apr 18', qty: 4000, actPrice: 0, variance: 0 },
    ],
    rootCause: [
      'Market price movement in line with commodity index.',
      'Supplier terms adjustment — annual contract revision.',
    ],
    actions: [
      'Monitor monthly and re-evaluate at next contract renewal.',
      'Ensure standard cost review in June CostRun.',
    ],
  };
}

// ── DrilldownModal ─────────────────────────────────────────────────────────────

function DrilldownModal({ row, onClose }: { row: PpvRow; onClose: () => void }) {
  const t = useTranslations('MonthEnd');
  const drill = getDrillData(row.code);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div className="w-full max-w-2xl rounded-xl bg-white shadow-2xl dark:bg-gray-900 overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="border-b px-6 py-4 flex items-center justify-between">
          <div>
            <h2 className="font-semibold text-base">{row.code} — {row.desc}</h2>
            <p className="text-xs text-muted-foreground">{row.vendor} · PPV: {row.ppvThb >= 0 ? '+' : ''}{row.ppvThb.toLocaleString()} THB ({row.pct >= 0 ? '+' : ''}{row.pct.toFixed(2)}%)</p>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground text-lg leading-none">✕</button>
        </div>
        <div className="overflow-y-auto max-h-[70vh] px-6 py-4 space-y-5">
          {/* PO Receipts */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">{t('ppvDrillTitle')}</p>
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="border-b text-xs text-muted-foreground">
                    <th className="py-2 text-left">{t('ppvDrillPoNo')}</th>
                    <th className="py-2 text-left">{t('ppvDrillGrDate')}</th>
                    <th className="py-2 text-right">{t('ppvDrillQty')}</th>
                    <th className="py-2 text-right">{t('ppvDrillActPrice')}</th>
                    <th className="py-2 text-right">{t('ppvDrillVariance')}</th>
                  </tr>
                </thead>
                <tbody>
                  {drill.receipts.map((r, i) => (
                    <tr key={i} className="border-b">
                      <td className="py-2 font-mono text-xs">{r.po}</td>
                      <td className="py-2">{r.grDate}</td>
                      <td className="py-2 text-right">{r.qty.toLocaleString()} {row.unit}</td>
                      <td className="py-2 text-right">฿{r.actPrice.toLocaleString()}</td>
                      <td className={cn('py-2 text-right font-medium', r.variance > 0 ? 'text-red-600' : 'text-green-600')}>
                        {r.variance >= 0 ? '+' : ''}{r.variance.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Root Cause */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">{t('ppvDrillRootCause')}</p>
            <ul className="space-y-1">
              {drill.rootCause.map((c, i) => (
                <li key={i} className="flex items-start gap-2 text-sm">
                  <span className="mt-0.5 shrink-0 text-amber-500">•</span>
                  <span>{c}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Recommended Actions */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">{t('ppvDrillActions')}</p>
            <ul className="space-y-1">
              {drill.actions.map((a, i) => (
                <li key={i} className="flex items-start gap-2 text-sm">
                  <span className="mt-0.5 shrink-0 text-blue-500">→</span>
                  <span>{a}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="border-t px-6 py-3 flex justify-end">
          <Button variant="outline" size="sm" onClick={onClose}>{t('ppvClose')}</Button>
        </div>
      </div>
    </div>
  );
}

// ── Custom Tooltip ─────────────────────────────────────────────────────────────

function PpvTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ value: number }>; label?: string }) {
  if (!active || !payload?.length) return null;
  const val = payload[0]!.value;
  return (
    <div className="rounded-lg border bg-white px-3 py-2 shadow dark:bg-gray-800">
      <p className="text-xs font-medium">{label}</p>
      <p className={cn('text-sm font-bold', val < 0 ? 'text-green-600' : 'text-red-600')}>
        {val < 0 ? '' : '+'}฿{(Math.abs(val) / 1_000_000).toFixed(1)}M
      </p>
      <p className="text-xs text-muted-foreground">{val < 0 ? 'Favorable' : 'Unfavorable'}</p>
    </div>
  );
}

// ── Main Component ─────────────────────────────────────────────────────────────

export function PpvPage() {
  const [period, setPeriod] = useState<Period>('2026-04');
  const [loading, setLoading] = useState(true);
  const [drillRow, setDrillRow] = useState<PpvRow | null>(null);
  const [annotationRow, setAnnotationRow] = useState<PpvRow | null>(null);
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
          title={`${annotationRow.code} PPV`}
          varianceType="ppv"
          onClose={() => setAnnotationRow(null)}
        />
      )}

      <MonthendHeader
        title={t('ppvTitle')}
        subtitle={t('ppvSubtitle')}
        period={period}
        onPeriodChange={setPeriod}
        varianceType="ppv"
      />

      {/* Hero Stats */}
      <Card>
        <CardContent className="pt-6">
          <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
            <HeroStat label={t('ppvHeroReceipts')} value="฿245.6M" />
            <HeroStat label={t('ppvHeroStdCost')} value="฿254.1M" />
            <HeroStat label={t('ppvHeroPPV')} value="-฿8.5M (Favorable)" />
            <HeroStat label={t('ppvHeroVarPct')} value="-3.35% 🟢 Within tolerance" />
          </div>
        </CardContent>
      </Card>

      {/* Main Table */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Material PPV Detail — Apr 2026</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  <th className="py-3 text-left">{t('ppvColMaterial')}</th>
                  <th className="py-3 text-left">{t('ppvColDesc')}</th>
                  <th className="py-3 text-left">{t('ppvColVendor')}</th>
                  <th className="py-3 text-right">{t('ppvColStdPrice')}</th>
                  <th className="py-3 text-right">{t('ppvColActPrice')}</th>
                  <th className="py-3 text-right">{t('ppvColQty')}</th>
                  <th className="py-3 text-right">{t('ppvColPpv')}</th>
                  <th className="py-3 text-center">{t('ppvColStatus')}</th>
                  <th className="py-3 text-center">%</th>
                  <th className="py-3" />
                </tr>
              </thead>
              <tbody>
                {PPV_DATA.map((row) => {
                  const showAnnotate = Math.abs(row.pct) > 5;
                  return (
                    <tr
                      key={row.code}
                      className="cursor-pointer border-b transition-colors hover:bg-muted/40"
                      onClick={() => setDrillRow(row)}
                    >
                      <td className="py-3 font-mono text-xs">{row.code}</td>
                      <td className="py-3">{row.desc}</td>
                      <td className="py-3 text-muted-foreground">{row.vendor}</td>
                      <td className="py-3 text-right">฿{row.stdPrice.toLocaleString()}</td>
                      <td className="py-3 text-right">฿{row.actPrice.toLocaleString()}</td>
                      <td className="py-3 text-right">{row.qty.toLocaleString()} {row.unit}</td>
                      <td className={cn('py-3 text-right font-semibold', row.ppvThb > 0 ? 'text-red-600' : 'text-green-600')}>
                        {row.ppvThb >= 0 ? '+' : ''}{row.ppvThb.toLocaleString()}
                      </td>
                      <td className="py-3 text-center">
                        <span className={cn(
                          'rounded-full px-2 py-0.5 text-xs font-bold',
                          row.status === 'F' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700',
                        )}>
                          {row.status === 'F' ? 'FAV' : 'UNF'}
                        </span>
                      </td>
                      <td className="py-3 text-center">
                        <VarianceStatusBadge pct={row.pct} label={`${row.pct >= 0 ? '+' : ''}${row.pct.toFixed(2)}%`} />
                      </td>
                      <td className="py-3 text-right" onClick={(e) => e.stopPropagation()}>
                        {showAnnotate && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 text-xs"
                            onClick={() => setAnnotationRow(row)}
                          >
                            Annotate
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="border-t bg-muted/20 font-semibold">
                  <td className="py-3" colSpan={6}>Total</td>
                  <td className="py-3 text-right text-green-600">-8,500</td>
                  <td className="py-3 text-center">
                    <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-bold text-green-700">FAV</span>
                  </td>
                  <td className="py-3 text-center">
                    <VarianceStatusBadge pct={-3.35} label="-3.35%" />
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
          <CardTitle className="text-base">{t('ppvTrendTitle')}</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={TREND_DATA} margin={{ top: 10, right: 20, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} />
              <YAxis tickFormatter={(v) => `฿${(Math.abs(v) / 1_000_000).toFixed(1)}M`} tick={{ fontSize: 11 }} />
              <Tooltip content={<PpvTooltip />} />
              <ReferenceLine y={0} stroke="#888" />
              <Bar
                dataKey="ppv"
                radius={[4, 4, 0, 0]}
                fill="#22c55e"
                label={false}
                name="PPV"
              />
            </BarChart>
          </ResponsiveContainer>
          <p className="mt-1 text-center text-xs text-muted-foreground">Negative values = Favorable (actual &lt; standard)</p>
        </CardContent>
      </Card>
    </div>
  );
}
