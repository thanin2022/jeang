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
  AnnotationModal,
  HeroStat,
  type Period,
} from './shared';

// ── Types ──────────────────────────────────────────────────────────────────────

type CostCenterRow = {
  cc: string;
  name: string;
  varK: number;
  driver: string;
};

// ── Mock data ──────────────────────────────────────────────────────────────────

const CC_DATA: CostCenterRow[] = [
  { cc: '10040301', name: 'Raw Material Store', varK: -185, driver: 'Energy +12%'        },
  { cc: '10040501', name: 'Production Line',    varK: -320, driver: 'Overtime cost'       },
  { cc: '10061112', name: 'MCS Crank',          varK: -165, driver: 'Machine maintenance' },
];

const TREND_DATA = [
  { month: 'Jan', var: -180000  },
  { month: 'Feb', var: -310000  },
  { month: 'Mar', var: -450000  },
  { month: 'Apr', var: -670000  },
];

const OH_CATEGORIES = [
  { name: 'Variable OH',     total: -420000, breakdown: [
    { label: 'Indirect material', val: -180000 },
    { label: 'Indirect labor OT', val: -240000 },
  ]},
  { name: 'Fixed OH',        total: -250000, breakdown: [
    { label: 'Depreciation', val: 0        },
    { label: 'Utility',      val: -180000  },
    { label: 'Maintenance',  val: -70000   },
  ]},
];

// ── CC Detail data ─────────────────────────────────────────────────────────────

type MonthDetail = { month: string; absorbed: number; actual: number };

const CC_DETAIL: Record<string, { months: MonthDetail[]; factors: string[] }> = {
  '10040501': {
    months: [
      { month: 'Jan', absorbed: 1580000, actual: 1650000 },
      { month: 'Feb', absorbed: 1620000, actual: 1740000 },
      { month: 'Mar', absorbed: 1650000, actual: 1830000 },
      { month: 'Apr', absorbed: 1720000, actual: 2040000 },
    ],
    factors: [
      'Overtime hours surged Apr due to AW backlog catch-up (+320 hrs)',
      'Bonus provision (April merit round) ฿85K above plan',
      'Contract labor supplement — 3 temp workers added Line 2',
    ],
  },
  '10040301': {
    months: [
      { month: 'Jan', absorbed: 380000, actual: 420000  },
      { month: 'Feb', absorbed: 390000, actual: 440000  },
      { month: 'Mar', absorbed: 400000, actual: 455000  },
      { month: 'Apr', absorbed: 415000, actual: 600000  },
    ],
    factors: [
      'Electricity tariff increase effective Apr 1 — +12% vs plan rate',
      'Cold storage unit repair cost ฿45K — expensed not capitalized',
      'Forklift fuel cost +18% (diesel price movement)',
    ],
  },
  '10061112': {
    months: [
      { month: 'Jan', absorbed: 210000, actual: 240000  },
      { month: 'Feb', absorbed: 215000, actual: 255000  },
      { month: 'Mar', absorbed: 220000, actual: 270000  },
      { month: 'Apr', absorbed: 225000, actual: 390000  },
    ],
    factors: [
      'CNC machine #3 major maintenance (scheduled 5-year service) ฿95K',
      'Spare parts for press die replacement consumed from indirect material stock',
    ],
  },
};

function getDetail(cc: string) {
  return CC_DETAIL[cc] ?? {
    months: TREND_DATA.map(d => ({ month: d.month, absorbed: Math.abs(d.var) * 0.4, actual: Math.abs(d.var) * 0.6 })),
    factors: ['Cost driver details unavailable for this cost center.'],
  };
}

// ── Drilldown Modal ────────────────────────────────────────────────────────────

function DrilldownModal({ row, onClose }: { row: CostCenterRow; onClose: () => void }) {
  const t = useTranslations('MonthEnd');
  const detail = getDetail(row.cc);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div className="w-full max-w-2xl rounded-xl bg-white shadow-2xl dark:bg-gray-900 overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="border-b px-6 py-4 flex items-center justify-between">
          <div>
            <h2 className="font-semibold text-base">{row.cc} — {row.name}</h2>
            <p className="text-xs text-muted-foreground">Driver: {row.driver} · Variance: ฿{Math.abs(row.varK)}K (Under-absorbed)</p>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground text-lg">✕</button>
        </div>
        <div className="overflow-y-auto max-h-[70vh] px-6 py-4 space-y-5">
          {/* Monthly Absorbed vs Actual */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">{t('ohDrillTitle')}</p>
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b text-xs text-muted-foreground">
                  <th className="py-2 text-left">Month</th>
                  <th className="py-2 text-right">Absorbed (฿)</th>
                  <th className="py-2 text-right">Actual (฿)</th>
                  <th className="py-2 text-right">Variance (฿)</th>
                </tr>
              </thead>
              <tbody>
                {detail.months.map((m, i) => {
                  const v = m.absorbed - m.actual;
                  return (
                    <tr key={i} className="border-b">
                      <td className="py-2">{m.month}</td>
                      <td className="py-2 text-right">{m.absorbed.toLocaleString()}</td>
                      <td className="py-2 text-right">{m.actual.toLocaleString()}</td>
                      <td className={cn('py-2 text-right font-medium', v < 0 ? 'text-red-600' : 'text-green-600')}>
                        {v >= 0 ? '+' : ''}{v.toLocaleString()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Contributing Factors */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Contributing Factors</p>
            <ul className="space-y-1">
              {detail.factors.map((f, i) => (
                <li key={i} className="flex items-start gap-2 text-sm">
                  <span className="mt-0.5 text-amber-500 shrink-0">•</span>
                  <span>{f}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="border-t px-6 py-3 flex justify-end">
          <Button variant="outline" size="sm" onClick={onClose}>{t('ohClose')}</Button>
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
      <p className="text-sm font-bold text-red-600">-฿{(Math.abs(val) / 1000).toFixed(0)}K</p>
      <p className="text-xs text-muted-foreground">Under-absorbed</p>
    </div>
  );
}

// ── Main Component ─────────────────────────────────────────────────────────────

export function OverheadAbsorptionPage() {
  const [period, setPeriod] = useState<Period>('2026-04');
  const [loading, setLoading] = useState(true);
  const [drillRow, setDrillRow] = useState<CostCenterRow | null>(null);
  const [annotationRow, setAnnotationRow] = useState<CostCenterRow | null>(null);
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
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
          {[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-20 rounded-xl" />)}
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
          title={`${annotationRow.cc} ${annotationRow.name}`}
          varianceType="default"
          onClose={() => setAnnotationRow(null)}
        />
      )}

      <MonthendHeader
        title={t('ohTitle')}
        subtitle={t('ohSubtitle')}
        period={period}
        onPeriodChange={setPeriod}
        varianceType="default"
      />

      {/* Hero Stats */}
      <Card>
        <CardContent className="pt-6">
          <div className="grid grid-cols-2 gap-6 sm:grid-cols-5">
            <HeroStat label={t('ohHeroProdHours')} value="8,450 hrs" />
            <HeroStat label={t('ohHeroRate')} value="฿850/hr" />
            <HeroStat label={t('ohHeroAbsorbed')} value="฿7.18M" />
            <HeroStat label={t('ohHeroActual')} value="฿7.85M" />
            <HeroStat label={t('ohHeroVar')} value="-฿670K (Under-absorbed) 🟡" />
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {/* Cost Center Table */}
        <Card className="md:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Cost Center Breakdown — Apr 2026</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="border-b text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    <th className="py-3 text-left">{t('ohColCC')}</th>
                    <th className="py-3 text-left">{t('ohColName')}</th>
                    <th className="py-3 text-left">{t('ohColDriver')}</th>
                    <th className="py-3 text-right">{t('ohColVar')}</th>
                    <th className="py-3 text-center">{t('ohColPct')}</th>
                    <th className="py-3" />
                  </tr>
                </thead>
                <tbody>
                  {CC_DATA.map((row) => (
                    <tr
                      key={row.cc}
                      className="cursor-pointer border-b transition-colors hover:bg-muted/40"
                      onClick={() => setDrillRow(row)}
                    >
                      <td className="py-3 font-mono text-xs">{row.cc}</td>
                      <td className="py-3">{row.name}</td>
                      <td className="py-3 text-muted-foreground text-xs">{row.driver}</td>
                      <td className="py-3 text-right font-semibold text-red-600">
                        ฿{Math.abs(row.varK)}K
                      </td>
                      <td className="py-3 text-center">
                        <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700">Under</span>
                      </td>
                      <td className="py-3 text-right" onClick={(e) => e.stopPropagation()}>
                        <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => setAnnotationRow(row)}>
                          Annotate
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t bg-muted/20 font-semibold">
                    <td className="py-3" colSpan={3}>Total Under-absorption</td>
                    <td className="py-3 text-right text-red-600">฿670K</td>
                    <td colSpan={2} />
                  </tr>
                </tfoot>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* OH Category Breakdown */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">OH Category Breakdown</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {OH_CATEGORIES.map((cat) => (
              <div key={cat.name} className="space-y-2">
                <div className="flex justify-between text-sm font-semibold">
                  <span>{cat.name}</span>
                  <span className="text-red-600">฿{Math.abs(cat.total / 1000).toFixed(0)}K</span>
                </div>
                {cat.breakdown.map((b) => (
                  <div key={b.label} className="flex justify-between text-xs text-muted-foreground pl-3">
                    <span>{b.label}</span>
                    <span className={b.val < 0 ? 'text-red-500' : 'text-muted-foreground'}>
                      {b.val === 0 ? '฿0' : `฿${Math.abs(b.val / 1000).toFixed(0)}K`}
                    </span>
                  </div>
                ))}
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Trend Chart */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">{t('ohTrendTitle')}</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={TREND_DATA} margin={{ top: 10, right: 20, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} />
              <YAxis tickFormatter={(v) => `-฿${(Math.abs(v) / 1000).toFixed(0)}K`} tick={{ fontSize: 11 }} />
              <Tooltip content={<TrendTooltip />} />
              <ReferenceLine y={0} stroke="#888" />
              <Bar dataKey="var" fill="#ef4444" radius={[4, 4, 0, 0]} name="OH Variance" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
