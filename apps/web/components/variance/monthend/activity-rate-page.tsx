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
  AnnotationModal,
  HeroStat,
  type Period,
} from './shared';

// ── Types ──────────────────────────────────────────────────────────────────────

type ActivityRow = {
  type: string;
  name: string;
  planRate: number;
  actRate: number;
  actQty: number;
  varK: number;
  status: 'U' | 'F';
};

// ── Mock data ──────────────────────────────────────────────────────────────────

const ACTIVITY_DATA: ActivityRow[] = [
  { type: 'DLRATE', name: 'Direct Labor',    planRate: 380, actRate: 402, actQty: 8450, varK: 185.9,  status: 'U' },
  { type: 'MCH-AW', name: 'Machine AW Line', planRate: 520, actRate: 510, actQty: 2800, varK: -28.0,  status: 'F' },
  { type: 'MCH-WJ', name: 'Machine WJ Line', planRate: 485, actRate: 498, actQty: 3600, varK: 46.8,   status: 'U' },
  { type: 'SETUP',  name: 'Machine Setup',   planRate: 650, actRate: 720, actQty: 2650, varK: 185.5,  status: 'U' },
  { type: 'INSP',   name: 'QC Inspection',   planRate: 290, actRate: 295, actQty: 1800, varK: 9.0,    status: 'U' },
  { type: 'UTIL',   name: 'Utility/Energy',  planRate: 120, actRate: 108, actQty: 4200, varK: -50.4,  status: 'F' },
];

const TREND_DATA = [
  { month: 'Jan', var: 85000  },
  { month: 'Feb', var: 180000 },
  { month: 'Mar', var: 310000 },
  { month: 'Apr', var: 420000 },
];

const DLRATE_DETAIL = {
  rateBridge: [
    { item: 'Plan Cost',               value: '฿5,320,000 / 14,000 hrs = ฿380/hr' },
    { item: 'Actual Cost',             value: '฿5,628,000 / 14,000 hrs = ฿402/hr' },
    { item: 'Rate Variance',           value: '+฿22/hr × 8,450 hrs = +฿185,900' },
  ],
  drivers: [
    { driver: 'Overtime premium',  amount: 180000, pct: 43 },
    { driver: 'Bonus accrual',     amount: 85000,  pct: 20 },
    { driver: 'Headcount change',  amount: 43000,  pct: 10 },
    { driver: 'Social charges',    amount: 23000,  pct: 5  },
    { driver: 'Other',             amount: 15900,  pct: 4  },
  ],
};

// ── Drilldown Modal ────────────────────────────────────────────────────────────

function DrilldownModal({ row, onClose }: { row: ActivityRow; onClose: () => void }) {
  const t = useTranslations('MonthEnd');
  const isDL = row.type === 'DLRATE';
  const planCost = row.planRate * row.actQty;
  const actCost = row.actRate * row.actQty;
  const totalVar = actCost - planCost;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div className="w-full max-w-xl rounded-xl bg-white shadow-2xl dark:bg-gray-900 overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="border-b px-6 py-4 flex items-center justify-between">
          <div>
            <h2 className="font-semibold text-base">{row.type} — {row.name}</h2>
            <p className="text-xs text-muted-foreground">
              Plan: ฿{row.planRate}/hr · Actual: ฿{row.actRate}/hr · Qty: {row.actQty.toLocaleString()} hrs
            </p>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground text-lg">✕</button>
        </div>
        <div className="overflow-y-auto max-h-[65vh] px-6 py-4 space-y-5">
          {/* Rate Calculation */}
          <div className="rounded-lg border bg-muted/20 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Rate Calculation</p>
            <div className="space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Plan Rate</span>
                <span className="font-medium">฿{row.planRate}/hr</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Actual Rate</span>
                <span className={cn('font-medium', row.actRate > row.planRate ? 'text-red-600' : 'text-green-600')}>฿{row.actRate}/hr</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Rate Difference</span>
                <span className={cn('font-bold', row.actRate > row.planRate ? 'text-red-600' : 'text-green-600')}>
                  {row.actRate > row.planRate ? '+' : ''}฿{row.actRate - row.planRate}/hr
                </span>
              </div>
              <div className="flex justify-between border-t pt-1">
                <span className="text-muted-foreground">× Activity Qty</span>
                <span>{row.actQty.toLocaleString()} hrs</span>
              </div>
              <div className="flex justify-between border-t pt-1 font-semibold">
                <span>Total Rate Variance</span>
                <span className={totalVar > 0 ? 'text-red-600' : 'text-green-600'}>
                  {totalVar > 0 ? '+' : ''}฿{Math.abs(totalVar).toLocaleString()}
                </span>
              </div>
            </div>
          </div>

          {isDL && (
            <>
              {/* Bridge Calculation */}
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Rate Bridge</p>
                <div className="space-y-1">
                  {DLRATE_DETAIL.rateBridge.map((b, i) => (
                    <div key={i} className="flex justify-between text-sm">
                      <span className="text-muted-foreground">{b.item}</span>
                      <span className="font-mono text-xs">{b.value}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Drivers */}
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Cost Drivers</p>
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="border-b text-xs text-muted-foreground">
                      <th className="py-2 text-left">Driver</th>
                      <th className="py-2 text-right">Amount (฿)</th>
                      <th className="py-2 text-right">Share</th>
                    </tr>
                  </thead>
                  <tbody>
                    {DLRATE_DETAIL.drivers.map((d, i) => (
                      <tr key={i} className="border-b">
                        <td className="py-2">{d.driver}</td>
                        <td className="py-2 text-right font-medium text-red-600">+฿{d.amount.toLocaleString()}</td>
                        <td className="py-2 text-right text-muted-foreground">{d.pct}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
        <div className="border-t px-6 py-3 flex justify-end">
          <Button variant="outline" size="sm" onClick={onClose}>{t('arClose')}</Button>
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
      <p className="text-sm font-bold text-amber-600">+฿{(val / 1000).toFixed(0)}K</p>
    </div>
  );
}

// ── Main Component ─────────────────────────────────────────────────────────────

export function ActivityRatePage() {
  const [period, setPeriod] = useState<Period>('2026-04');
  const [loading, setLoading] = useState(true);
  const [drillRow, setDrillRow] = useState<ActivityRow | null>(null);
  const [annotationRow, setAnnotationRow] = useState<ActivityRow | null>(null);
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
        <Skeleton className="h-20 rounded-xl" />
        <Skeleton className="h-64 rounded-xl" />
        <Skeleton className="h-48 rounded-xl" />
      </div>
    );
  }

  const totalVarK = ACTIVITY_DATA.reduce((s, r) => s + r.varK, 0);

  return (
    <div className="flex flex-col gap-6 p-6">
      {drillRow && <DrilldownModal row={drillRow} onClose={() => setDrillRow(null)} />}
      {annotationRow && (
        <AnnotationModal
          title={`${annotationRow.type} Activity Rate`}
          varianceType="default"
          onClose={() => setAnnotationRow(null)}
        />
      )}

      <MonthendHeader
        title={t('arTitle')}
        subtitle={t('arSubtitle')}
        period={period}
        onPeriodChange={setPeriod}
        varianceType="default"
      />

      {/* Hero Stat */}
      <Card>
        <CardContent className="pt-6">
          <div className="grid grid-cols-2 gap-6 sm:grid-cols-3">
            <HeroStat label={t('arHeroTotal')} value="+฿420K (Unfavorable)" />
            <HeroStat label="Largest Driver" value="Machine Setup +฿185.5K" />
            <HeroStat label="Favorable Items" value="Machine AW -฿28K, Utility -฿50.4K" />
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Activity Rate Detail — Apr 2026</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  <th className="py-3 text-left">{t('arColType')}</th>
                  <th className="py-3 text-left">{t('arColName')}</th>
                  <th className="py-3 text-right">{t('arColPlanRate')}</th>
                  <th className="py-3 text-right">{t('arColActRate')}</th>
                  <th className="py-3 text-right">{t('arColQty')}</th>
                  <th className="py-3 text-right">{t('arColRateVar')}</th>
                  <th className="py-3 text-right">{t('arColTotalVar')}</th>
                  <th className="py-3 text-center">{t('arColFU')}</th>
                  <th className="py-3" />
                </tr>
              </thead>
              <tbody>
                {ACTIVITY_DATA.map((row) => {
                  const rateVar = row.actRate - row.planRate;
                  return (
                    <tr
                      key={row.type}
                      className="cursor-pointer border-b transition-colors hover:bg-muted/40"
                      onClick={() => setDrillRow(row)}
                    >
                      <td className="py-3 font-mono text-xs font-bold">{row.type}</td>
                      <td className="py-3">{row.name}</td>
                      <td className="py-3 text-right">฿{row.planRate}</td>
                      <td className={cn('py-3 text-right font-medium', row.actRate > row.planRate ? 'text-red-600' : 'text-green-600')}>
                        ฿{row.actRate}
                      </td>
                      <td className="py-3 text-right">{row.actQty.toLocaleString()}</td>
                      <td className={cn('py-3 text-right', rateVar > 0 ? 'text-red-600' : 'text-green-600')}>
                        {rateVar >= 0 ? '+' : ''}฿{rateVar}
                      </td>
                      <td className={cn('py-3 text-right font-semibold', row.varK > 0 ? 'text-red-600' : 'text-green-600')}>
                        {row.varK >= 0 ? '+' : ''}฿{row.varK.toFixed(1)}K
                      </td>
                      <td className="py-3 text-center">
                        <span className={cn('rounded-full px-2 py-0.5 text-xs font-bold',
                          row.status === 'F' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                        )}>
                          {row.status === 'F' ? 'FAV' : 'UNF'}
                        </span>
                      </td>
                      <td className="py-3 text-right" onClick={(e) => e.stopPropagation()}>
                        {row.status === 'U' && Math.abs(row.varK) > 100 && (
                          <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => setAnnotationRow(row)}>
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
                  <td className="py-3" colSpan={6}>Net Total</td>
                  <td className={cn('py-3 text-right', totalVarK > 0 ? 'text-red-600' : 'text-green-600')}>
                    {totalVarK >= 0 ? '+' : ''}฿{totalVarK.toFixed(1)}K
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
          <CardTitle className="text-base">{t('arTrendTitle')}</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={TREND_DATA} margin={{ top: 10, right: 20, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} />
              <YAxis tickFormatter={(v) => `฿${(v / 1000).toFixed(0)}K`} tick={{ fontSize: 11 }} />
              <Tooltip content={<TrendTooltip />} />
              <ReferenceLine y={0} stroke="#888" />
              <Bar dataKey="var" fill="#f59e0b" radius={[4, 4, 0, 0]} name="Rate Variance" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
