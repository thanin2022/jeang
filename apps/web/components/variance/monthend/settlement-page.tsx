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

type SettlementRow = {
  order: string;
  varThb: number;
  rule: string;
  glAcct: string;
  status: 'Settled' | 'Pending May';
};

// ── Mock data ──────────────────────────────────────────────────────────────────

const SETTLEMENT_DATA: SettlementRow[] = [
  { order: 'PR-2026-04-0123', varThb: 31000,  rule: 'PRD', glAcct: '5180100', status: 'Settled'     },
  { order: 'PR-2026-04-0145', varThb: -42000, rule: 'PRD', glAcct: '5180100', status: 'Settled'     },
  { order: 'PR-2026-04-0178', varThb: 130000, rule: 'WIP', glAcct: 'WIP',     status: 'Pending May' },
  { order: 'PR-2026-04-0201', varThb: -65000, rule: 'PRD', glAcct: '5180100', status: 'Settled'     },
  { order: 'PR-2026-04-0215', varThb: 23600,  rule: 'PRD', glAcct: '5180100', status: 'Settled'     },
  { order: 'PR-2026-04-0230', varThb: -28000, rule: 'VAR', glAcct: '5190200', status: 'Settled'     },
  { order: 'PR-2026-04-0245', varThb: 65000,  rule: 'VAR', glAcct: '5190200', status: 'Settled'     },
  { order: 'PR-2026-04-0260', varThb: 22000,  rule: 'PRD', glAcct: '5180100', status: 'Settled'     },
];

const TREND_DATA = [
  { month: 'Jan', settled: 520000  },
  { month: 'Feb', settled: 980000  },
  { month: 'Mar', settled: 1420000 },
  { month: 'Apr', settled: 1850000 },
];

const RULE_SUMMARY = [
  { rule: 'PRD (Price Difference)', orders: 95, amount: 1420000, gl: '5180100' },
  { rule: 'VAR (Variance Category)', orders: 33, amount: 430000,  gl: '5190200' },
];

// ── GL entries per order ───────────────────────────────────────────────────────

const GL_ENTRIES: Record<string, { dr: string; cr: string; drAcct: string; crAcct: string; amount: number }> = {
  'PR-2026-04-0123': { dr: 'Price Difference',       cr: 'WIP Account',   drAcct: '5180100', crAcct: '1500000', amount: 31000  },
  'PR-2026-04-0145': { dr: 'WIP Account',            cr: 'Price Diff. (FAV)', drAcct: '1500000', crAcct: '5180100', amount: 42000  },
  'PR-2026-04-0178': { dr: 'WIP — Pending',          cr: 'To be settled May', drAcct: '1500000', crAcct: 'WIP',    amount: 130000 },
  'PR-2026-04-0201': { dr: 'WIP Account',            cr: 'Price Diff. (FAV)', drAcct: '1500000', crAcct: '5180100', amount: 65000  },
  'PR-2026-04-0215': { dr: 'Price Difference',       cr: 'WIP Account',   drAcct: '5180100', crAcct: '1500000', amount: 23600  },
  'PR-2026-04-0230': { dr: 'WIP Account',            cr: 'Var Category (FAV)', drAcct: '1500000', crAcct: '5190200', amount: 28000 },
  'PR-2026-04-0245': { dr: 'Variance Category',      cr: 'WIP Account',   drAcct: '5190200', crAcct: '1500000', amount: 65000  },
  'PR-2026-04-0260': { dr: 'Price Difference',       cr: 'WIP Account',   drAcct: '5180100', crAcct: '1500000', amount: 22000  },
};

// ── Drilldown Modal ────────────────────────────────────────────────────────────

function DrilldownModal({ row, onClose }: { row: SettlementRow; onClose: () => void }) {
  const t = useTranslations('MonthEnd');
  const gl = GL_ENTRIES[row.order];
  const isFav = row.varThb < 0;
  const amount = Math.abs(row.varThb);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div className="w-full max-w-xl rounded-xl bg-white shadow-2xl dark:bg-gray-900 overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="border-b px-6 py-4 flex items-center justify-between">
          <div>
            <h2 className="font-semibold text-base">{row.order}</h2>
            <p className="text-xs text-muted-foreground">
              Rule: {row.rule} · GL: {row.glAcct} · Status:
              <span className={cn('ml-1 rounded-full px-1.5 py-0.5 text-[11px] font-semibold',
                row.status === 'Settled' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'
              )}>
                {row.status}
              </span>
            </p>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground text-lg">✕</button>
        </div>
        <div className="overflow-y-auto max-h-[65vh] px-6 py-4 space-y-5">
          {/* GL Entries */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">{t('settDrillTitle')}</p>
            <div className="rounded-lg border divide-y">
              {gl ? (
                <>
                  <div className="flex items-center justify-between px-4 py-3 text-sm">
                    <div>
                      <span className="rounded bg-green-100 px-1.5 py-0.5 text-xs font-bold text-green-700 mr-2">Dr</span>
                      <span>{gl.dr}</span>
                      <span className="ml-2 font-mono text-xs text-muted-foreground">({gl.drAcct})</span>
                    </div>
                    <span className="font-semibold">฿{gl.amount.toLocaleString()}</span>
                  </div>
                  <div className="flex items-center justify-between px-4 py-3 text-sm">
                    <div>
                      <span className="rounded bg-blue-100 px-1.5 py-0.5 text-xs font-bold text-blue-700 mr-2">Cr</span>
                      <span>{gl.cr}</span>
                      <span className="ml-2 font-mono text-xs text-muted-foreground">({gl.crAcct})</span>
                    </div>
                    <span className="font-semibold">฿{gl.amount.toLocaleString()}</span>
                  </div>
                </>
              ) : (
                <div className="px-4 py-3 text-sm text-muted-foreground">GL detail not available.</div>
              )}
            </div>
          </div>

          {/* Settlement Summary */}
          <div className="rounded-lg border bg-muted/20 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Settlement Summary</p>
            <div className="space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Settlement Rule</span>
                <span className="font-medium">{row.rule}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Settlement Amount</span>
                <span className={cn('font-bold', isFav ? 'text-green-600' : 'text-red-600')}>
                  {row.varThb >= 0 ? '+' : ''}฿{row.varThb.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Direction</span>
                <span className="font-medium">{isFav ? 'Favorable — Credit to P&L' : 'Unfavorable — Debit to P&L'}</span>
              </div>
              {row.status === 'Pending May' && (
                <div className="mt-2 rounded bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:bg-amber-950/20 dark:text-amber-300">
                  ⚠ WIP order — settlement deferred to May 2026 after TECO confirmation.
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="border-t px-6 py-3 flex justify-end">
          <Button variant="outline" size="sm" onClick={onClose}>{t('settClose')}</Button>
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
      <p className="text-sm font-bold text-blue-600">฿{(val / 1_000_000).toFixed(2)}M</p>
      <p className="text-xs text-muted-foreground">Cumulative YTD settled</p>
    </div>
  );
}

// ── Main Component ─────────────────────────────────────────────────────────────

export function SettlementPage() {
  const [period, setPeriod] = useState<Period>('2026-04');
  const [loading, setLoading] = useState(true);
  const [drillRow, setDrillRow] = useState<SettlementRow | null>(null);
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
          {[0, 1, 2].map((i) => <Skeleton key={i} className="h-20 rounded-xl" />)}
        </div>
        <Skeleton className="h-64 rounded-xl" />
        <Skeleton className="h-48 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 p-6">
      {drillRow && <DrilldownModal row={drillRow} onClose={() => setDrillRow(null)} />}

      <MonthendHeader
        title={t('settTitle')}
        subtitle={t('settSubtitle')}
        period={period}
        onPeriodChange={setPeriod}
        varianceType="default"
      />

      {/* Hero Stats */}
      <Card>
        <CardContent className="pt-6">
          <div className="grid grid-cols-2 gap-6 sm:grid-cols-3">
            <HeroStat label={t('settHeroOrders')} value="128" />
            <HeroStat label={t('settHeroTotal')} value="฿1.85M" />
            <HeroStat label={t('settHeroWip')} value="฿42.5M" />
          </div>
        </CardContent>
      </Card>

      {/* Rule Summary */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Settlement Rule Breakdown</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {RULE_SUMMARY.map((r) => (
              <div key={r.rule} className="rounded-lg border bg-muted/10 p-4">
                <p className="font-semibold text-sm">{r.rule}</p>
                <div className="mt-2 space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Orders</span>
                    <span>{r.orders}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Total Amount</span>
                    <span className="font-semibold">฿{(r.amount / 1000).toFixed(0)}K</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">GL Account</span>
                    <span className="font-mono text-xs">{r.gl}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Settlement Detail — Apr 2026</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  <th className="py-3 text-left">{t('settColOrder')}</th>
                  <th className="py-3 text-right">{t('settColVar')}</th>
                  <th className="py-3 text-center">{t('settColRule')}</th>
                  <th className="py-3 text-center">{t('settColGl')}</th>
                  <th className="py-3 text-center">{t('settColStatus')}</th>
                </tr>
              </thead>
              <tbody>
                {SETTLEMENT_DATA.map((row) => (
                  <tr
                    key={row.order}
                    className="cursor-pointer border-b transition-colors hover:bg-muted/40"
                    onClick={() => setDrillRow(row)}
                  >
                    <td className="py-3 font-mono text-xs">{row.order}</td>
                    <td className={cn('py-3 text-right font-semibold', row.varThb < 0 ? 'text-green-600' : 'text-red-600')}>
                      {row.varThb >= 0 ? '+' : ''}฿{Math.abs(row.varThb).toLocaleString()}
                    </td>
                    <td className="py-3 text-center">
                      <span className={cn('rounded-full px-2 py-0.5 text-xs font-bold',
                        row.rule === 'PRD' ? 'bg-blue-100 text-blue-700' :
                        row.rule === 'WIP' ? 'bg-amber-100 text-amber-700' :
                        'bg-purple-100 text-purple-700'
                      )}>
                        {row.rule}
                      </span>
                    </td>
                    <td className="py-3 text-center font-mono text-xs">{row.glAcct}</td>
                    <td className="py-3 text-center">
                      <span className={cn('rounded-full px-2 py-0.5 text-xs font-semibold',
                        row.status === 'Settled' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'
                      )}>
                        {row.status === 'Settled' ? t('settStatusSettled') : t('settStatusPending')}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Trend Chart */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">{t('settTrendTitle')}</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={TREND_DATA} margin={{ top: 10, right: 20, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} />
              <YAxis tickFormatter={(v) => `฿${(v / 1_000_000).toFixed(1)}M`} tick={{ fontSize: 11 }} />
              <Tooltip content={<TrendTooltip />} />
              <ReferenceLine y={0} stroke="#888" />
              <Bar dataKey="settled" fill="#3b82f6" radius={[4, 4, 0, 0]} name="Settled Variance" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
