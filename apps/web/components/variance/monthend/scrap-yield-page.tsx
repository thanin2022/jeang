'use client';

import React, { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import {
  LineChart,
  Line,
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
  AnnotationModal,
  HeroStat,
  type Period,
} from './shared';

// ── Types ──────────────────────────────────────────────────────────────────────

type LineRow = {
  line: string;
  actYield: number;
  stdYield: number;
  gap: number;
  scrapCost: number;
};

// ── Mock data ──────────────────────────────────────────────────────────────────

const LINE_DATA: LineRow[] = [
  { line: 'Line 1 (WJ)',    actYield: 97.5, stdYield: 98.0, gap: -0.5, scrapCost: 180000  },
  { line: 'Line 2 (AW)',    actYield: 95.2, stdYield: 98.0, gap: -2.8, scrapCost: 520000  },
  { line: 'Line 3 (CQ)',    actYield: 97.8, stdYield: 98.0, gap: -0.2, scrapCost: 55000   },
  { line: 'Line 4 (Other)', actYield: 96.1, stdYield: 98.0, gap: -1.9, scrapCost: 95000   },
];

const TOTAL_SCRAP_COST = LINE_DATA.reduce((s, l) => s + l.scrapCost, 0);

const YIELD_TREND = [
  { month: 'Jan', yield: 97.8 },
  { month: 'Feb', yield: 97.2 },
  { month: 'Mar', yield: 97.0 },
  { month: 'Apr', yield: 96.2 },
];

const PARETO_DATA = [
  { reason: 'Material defect', pct: 35, cost: 672000  },
  { reason: 'Operator error',  pct: 28, cost: 537600  },
  { reason: 'Machine setup',   pct: 18, cost: 345600  },
  { reason: 'Tooling wear',    pct: 12, cost: 230400  },
  { reason: 'Other',           pct: 7,  cost: 134400  },
];

// ── Drill-down data ────────────────────────────────────────────────────────────

const LINE2_ORDERS = [
  { order: 'PR-2026-04-0145', product: 'AW Series 65W',  scrapQty: 38, unit: 'PC', reason: 'PCB solder bridge defect — incoming batch' },
  { order: 'PR-2026-04-0215', product: 'AW Series 8kW',  scrapQty: 24, unit: 'PC', reason: 'Sheet metal punch misalign — die wear >50K cycles' },
  { order: 'PR-2026-04-0260', product: 'AW Series 45W',  scrapQty: 19, unit: 'PC', reason: 'Winding insulation failure — new operator training' },
];

// ── Drilldown Modal ────────────────────────────────────────────────────────────

function DrilldownModal({ line, onClose }: { line: LineRow; onClose: () => void }) {
  const t = useTranslations('MonthEnd');
  const isLine2 = line.line === 'Line 2 (AW)';
  const orders = isLine2 ? LINE2_ORDERS : [
    { order: 'PR-2026-04-0178', product: line.line.split(' ')[1] ?? 'Series', scrapQty: Math.round(line.scrapCost / 2000), unit: 'PC', reason: 'Minor setup deviation at shift start' },
    { order: 'PR-2026-04-0195', product: line.line.split(' ')[1] ?? 'Series', scrapQty: Math.round(line.scrapCost / 3000), unit: 'PC', reason: 'Material batch variation — within spec' },
    { order: 'PR-2026-04-0210', product: line.line.split(' ')[1] ?? 'Series', scrapQty: Math.round(line.scrapCost / 4000), unit: 'PC', reason: 'End-of-shift inspection catch — cosmetic defect' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div className="w-full max-w-xl rounded-xl bg-white shadow-2xl dark:bg-gray-900 overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="border-b px-6 py-4 flex items-center justify-between">
          <div>
            <h2 className="font-semibold text-base">{line.line} — Scrap Detail</h2>
            <p className="text-xs text-muted-foreground">
              Yield: {line.actYield}% (Std: {line.stdYield}%) · Scrap Cost: ฿{line.scrapCost.toLocaleString()}
            </p>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground text-lg">✕</button>
        </div>
        <div className="overflow-y-auto max-h-[65vh] px-6 py-4 space-y-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{t('scrapDrillTitle')}</p>
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b text-xs text-muted-foreground">
                <th className="py-2 text-left">{t('scrapDrillOrder')}</th>
                <th className="py-2 text-left">Product</th>
                <th className="py-2 text-right">{t('scrapDrillScrap')}</th>
                <th className="py-2 text-left">{t('scrapDrillReason')}</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o, i) => (
                <tr key={i} className="border-b">
                  <td className="py-2 font-mono text-xs">{o.order}</td>
                  <td className="py-2">{o.product}</td>
                  <td className="py-2 text-right font-medium text-red-600">{o.scrapQty} {o.unit}</td>
                  <td className="py-2 text-xs text-muted-foreground">{o.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Yield gap analysis */}
          <div className="rounded-lg border bg-muted/20 p-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Yield Gap Analysis</p>
            <div className="space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Standard Yield</span>
                <span className="font-medium">{line.stdYield}%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Actual Yield</span>
                <span className="font-medium text-red-600">{line.actYield}%</span>
              </div>
              <div className="flex justify-between border-t pt-1">
                <span className="font-semibold">Gap</span>
                <span className="font-bold text-red-600">{line.gap.toFixed(1)}pp</span>
              </div>
            </div>
          </div>
        </div>
        <div className="border-t px-6 py-3 flex justify-end">
          <Button variant="outline" size="sm" onClick={onClose}>{t('scrapClose')}</Button>
        </div>
      </div>
    </div>
  );
}

// ── Custom Tooltips ────────────────────────────────────────────────────────────

function YieldTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ value: number }>; label?: string }) {
  if (!active || !payload?.length) return null;
  const val = payload[0]!.value;
  return (
    <div className="rounded-lg border bg-white px-3 py-2 shadow dark:bg-gray-800">
      <p className="text-xs font-medium">{label}</p>
      <p className={cn('text-sm font-bold', val >= 98 ? 'text-green-600' : val >= 97 ? 'text-amber-600' : 'text-red-600')}>{val}%</p>
    </div>
  );
}

function ParetoTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ value: number; name: string }>; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border bg-white px-3 py-2 shadow dark:bg-gray-800">
      <p className="text-xs font-medium">{label}</p>
      {payload.map((p, i) => (
        <p key={i} className="text-sm font-bold">{p.value}%</p>
      ))}
    </div>
  );
}

// ── Main Component ─────────────────────────────────────────────────────────────

export function ScrapYieldPage() {
  const [period, setPeriod] = useState<Period>('2026-04');
  const [loading, setLoading] = useState(true);
  const [drillLine, setDrillLine] = useState<LineRow | null>(null);
  const [annotationLine, setAnnotationLine] = useState<LineRow | null>(null);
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
      {drillLine && <DrilldownModal line={drillLine} onClose={() => setDrillLine(null)} />}
      {annotationLine && (
        <AnnotationModal
          title={`${annotationLine.line} Scrap/Yield`}
          varianceType="scrap-yield"
          onClose={() => setAnnotationLine(null)}
        />
      )}

      <MonthendHeader
        title={t('scrapTitle')}
        subtitle={t('scrapSubtitle')}
        period={period}
        onPeriodChange={setPeriod}
        varianceType="scrap-yield"
      />

      {/* Hero Stats */}
      <Card>
        <CardContent className="pt-6">
          <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
            <HeroStat label={t('scrapHeroStdYield')} value="98.0%" />
            <HeroStat label={t('scrapHeroActYield')} value="96.2% (-1.8pp)" />
            <HeroStat label={t('scrapHeroScrapCost')} value="฿1.92M (Plan ฿1.07M)" />
            <HeroStat label={t('scrapHeroVar')} value="+฿850K 🟡" />
          </div>
        </CardContent>
      </Card>

      {/* Production Lines Table */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Yield by Production Line — Apr 2026</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  <th className="py-3 text-left">{t('scrapColLine')}</th>
                  <th className="py-3 text-right">{t('scrapColStdYield')}</th>
                  <th className="py-3 text-right">{t('scrapColActYield')}</th>
                  <th className="py-3 text-right">{t('scrapColGap')}</th>
                  <th className="py-3 text-right">{t('scrapColScrapCost')}</th>
                  <th className="py-3" />
                </tr>
              </thead>
              <tbody>
                {LINE_DATA.map((row) => (
                  <tr
                    key={row.line}
                    className="cursor-pointer border-b transition-colors hover:bg-muted/40"
                    onClick={() => setDrillLine(row)}
                  >
                    <td className="py-3 font-medium">{row.line}</td>
                    <td className="py-3 text-right">{row.stdYield}%</td>
                    <td className={cn('py-3 text-right font-semibold', row.actYield < 97 ? 'text-red-600' : row.actYield < 97.5 ? 'text-amber-600' : 'text-green-600')}>
                      {row.actYield}%
                    </td>
                    <td className={cn('py-3 text-right font-medium', row.gap < -2 ? 'text-red-600' : row.gap < -1 ? 'text-amber-600' : 'text-green-600')}>
                      {row.gap.toFixed(1)}pp
                    </td>
                    <td className="py-3 text-right">฿{row.scrapCost.toLocaleString()}</td>
                    <td className="py-3 text-right" onClick={(e) => e.stopPropagation()}>
                      {Math.abs(row.gap) > 1 && (
                        <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => setAnnotationLine(row)}>
                          Annotate
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t bg-muted/20 font-semibold">
                  <td className="py-3">Total / Average</td>
                  <td className="py-3 text-right">98.0%</td>
                  <td className="py-3 text-right text-red-600">96.2%</td>
                  <td className="py-3 text-right text-red-600">-1.8pp</td>
                  <td className="py-3 text-right">฿{TOTAL_SCRAP_COST.toLocaleString()}</td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* Pareto Chart */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">{t('scrapParetoTitle')}</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={PARETO_DATA} margin={{ top: 10, right: 10, left: 10, bottom: 40 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="reason" tick={{ fontSize: 10 }} angle={-25} textAnchor="end" />
                <YAxis tickFormatter={(v) => `${v}%`} tick={{ fontSize: 11 }} />
                <Tooltip content={<ParetoTooltip />} />
                <Bar dataKey="pct" fill="#f59e0b" radius={[4, 4, 0, 0]} name="% of Scrap" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Yield Trend */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">{t('scrapTrendTitle')}</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={YIELD_TREND} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis domain={[95.5, 98.5]} tickFormatter={(v) => `${v}%`} tick={{ fontSize: 11 }} />
                <Tooltip content={<YieldTooltip />} />
                <ReferenceLine y={98.0} stroke="#22c55e" strokeDasharray="4 4" label={{ value: 'UCL 98%', fill: '#22c55e', fontSize: 11 }} />
                <ReferenceLine y={97.0} stroke="#f59e0b" strokeDasharray="4 4" label={{ value: 'LCL 97%', fill: '#f59e0b', fontSize: 11 }} />
                <Line type="monotone" dataKey="yield" stroke="#3b82f6" strokeWidth={2} dot={{ fill: '#3b82f6', r: 4 }} name="Actual Yield %" />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
