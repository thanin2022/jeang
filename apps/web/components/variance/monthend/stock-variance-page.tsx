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

type StockRow = {
  code: string;
  desc: string;
  loc: string;
  bookQty: number;
  physQty: number;
  unit: string;
  valueVar: number;
  pct: number;
  severity: 'Critical' | 'Material' | 'Minor' | 'None';
};

// ── Mock data ──────────────────────────────────────────────────────────────────

const STOCK_DATA: StockRow[] = [
  { code: '7009KWP886-29', desc: 'Steel Sheet SS400',  loc: 'RM01', bookQty: 8500,  physQty: 8200,  unit: 'KG',  valueVar: -11200,  pct: -3.53, severity: 'Minor'    },
  { code: '7004KWP945-2',  desc: 'Copper Wire Cu101',  loc: 'RM02', bookQty: 1200,  physQty: 1150,  unit: 'KG',  valueVar: -14750,  pct: -4.17, severity: 'Minor'    },
  { code: '7004KWP886-31', desc: 'Aluminum Coil 3mm',  loc: 'RM03', bookQty: 5400,  physQty: 5400,  unit: 'KG',  valueVar: 0,       pct: 0,     severity: 'None'     },
  { code: '7004KWP945-8',  desc: 'NSK Bearing 6204',   loc: 'RM05', bookQty: 350,   physQty: 320,   unit: 'PC',  valueVar: -72000,  pct: -8.57, severity: 'Critical' },
  { code: '7004KWP886-21', desc: 'PCB Main Board AW',  loc: 'RM04', bookQty: 280,   physQty: 265,   unit: 'PC',  valueVar: -34200,  pct: -5.36, severity: 'Material' },
  { code: '7004KWP886-10', desc: 'Rubber Seal Ring',   loc: 'RM06', bookQty: 45000, physQty: 44800, unit: 'PC',  valueVar: -2500,   pct: -0.44, severity: 'Minor'    },
  { code: '7004KWP886-55', desc: 'Motor Winding Wire', loc: 'RM02', bookQty: 2800,  physQty: 2750,  unit: 'KG',  valueVar: -15500,  pct: -1.79, severity: 'Minor'    },
  { code: '7009KWP886-18', desc: 'Packaging Box A3',   loc: 'WH01', bookQty: 12000, physQty: 11850, unit: 'PC',  valueVar: -4500,   pct: -1.25, severity: 'Minor'    },
];

const TREND_DATA = [
  { month: 'Jan', var: -800000  },
  { month: 'Feb', var: -1200000 },
  { month: 'Mar', var: -1900000 },
  { month: 'Apr', var: -2400000 },
];

const SEVERITY_STYLES: Record<string, { bg: string; text: string }> = {
  Critical: { bg: 'bg-red-100 dark:bg-red-900/30',    text: 'text-red-700 dark:text-red-300'    },
  Material: { bg: 'bg-amber-100 dark:bg-amber-900/30', text: 'text-amber-700 dark:text-amber-300' },
  Minor:    { bg: 'bg-green-100 dark:bg-green-900/30', text: 'text-green-700 dark:text-green-300' },
  None:     { bg: 'bg-muted',                          text: 'text-muted-foreground'              },
};

function rowAgeColor(severity: string) {
  if (severity === 'Critical') return 'bg-red-50/40 dark:bg-red-950/10';
  if (severity === 'Material') return 'bg-amber-50/40 dark:bg-amber-950/10';
  return '';
}

// ── Drill-down Modal ───────────────────────────────────────────────────────────

const NSK_MOVEMENTS = [
  { date: '04-02', type: 'GR',         qty: +100, cumBal: 450 },
  { date: '04-08', type: 'GI',         qty: -45,  cumBal: 405 },
  { date: '04-15', type: 'GI',         qty: -50,  cumBal: 355 },
  { date: '04-22', type: 'GI',         qty: -55,  cumBal: 300 },
  { date: '04-28', type: 'Adjustment', qty: -30,  cumBal: 270 },
];

const WORKFLOW_STEPS = [
  { step: 'Count Submitted',   status: 'done'    },
  { step: 'Finance Manager',   status: 'current' },
  { step: 'Plant Manager',     status: 'pending' },
  { step: 'GL Posted',         status: 'pending' },
];

function DrilldownModal({ row, onClose }: { row: StockRow; onClose: () => void }) {
  const t = useTranslations('MonthEnd');
  const [reason, setReason] = useState('');
  const isNSK = row.code === '7004KWP945-8';

  const movements = isNSK ? NSK_MOVEMENTS : [
    { date: '04-05', type: 'GR',  qty: +(row.bookQty - row.physQty + 50), cumBal: row.bookQty },
    { date: '04-20', type: 'GI',  qty: -(row.bookQty - row.physQty + 50), cumBal: row.physQty + (row.bookQty - row.physQty) },
    { date: '04-28', type: 'Count', qty: -(row.bookQty - row.physQty), cumBal: row.physQty },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div className="w-full max-w-2xl rounded-xl bg-white shadow-2xl dark:bg-gray-900 overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="border-b px-6 py-4 flex items-center justify-between">
          <div>
            <h2 className="font-semibold text-base">{row.code} — {row.desc}</h2>
            <p className="text-xs text-muted-foreground">Location: {row.loc} · Variance: {row.valueVar.toLocaleString()} THB ({row.pct.toFixed(2)}%)</p>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground text-lg">✕</button>
        </div>
        <div className="overflow-y-auto max-h-[70vh] px-6 py-4 space-y-5">
          {/* Movement History */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">{t('stockDrillTitle')}</p>
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b text-xs text-muted-foreground">
                  <th className="py-2 text-left">{t('stockDrillDate')}</th>
                  <th className="py-2 text-left">{t('stockDrillMovType')}</th>
                  <th className="py-2 text-right">{t('stockDrillQty')}</th>
                  <th className="py-2 text-right">Cum. Balance</th>
                </tr>
              </thead>
              <tbody>
                {movements.map((m, i) => (
                  <tr key={i} className="border-b">
                    <td className="py-2">{m.date}</td>
                    <td className="py-2">
                      <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium',
                        m.type === 'GR' ? 'bg-green-100 text-green-700' :
                        m.type === 'Adjustment' ? 'bg-amber-100 text-amber-700' :
                        'bg-blue-100 text-blue-700'
                      )}>
                        {m.type}
                      </span>
                    </td>
                    <td className={cn('py-2 text-right font-medium', m.qty > 0 ? 'text-green-600' : 'text-red-600')}>
                      {m.qty > 0 ? '+' : ''}{m.qty} {row.unit}
                    </td>
                    <td className="py-2 text-right">{m.cumBal.toLocaleString()} {row.unit}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Reason */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">{t('stockDrillReasonLabel')}</p>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="">— Select reason —</option>
              <option>Damage / Breakage</option>
              <option>Shrinkage</option>
              <option>Mis-posting</option>
              <option>Miscount</option>
              <option>Theft / Pilferage</option>
              <option>Expired / Obsolete</option>
            </select>
            {isNSK && !reason && (
              <p className="mt-1 text-xs text-amber-600">⚠ NSK Bearing 6204 variance exceeds 8% — reason required before GL posting.</p>
            )}
          </div>

          {/* GL Posting Info */}
          <div className="rounded-lg border bg-muted/20 p-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">{t('stockDrillGlPosting')}</p>
            <div className="space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Dr Inventory Adjustment (5190101)</span>
                <span className="font-medium">฿{Math.abs(row.valueVar).toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Cr Inventory (1140100)</span>
                <span className="font-medium">฿{Math.abs(row.valueVar).toLocaleString()}</span>
              </div>
            </div>
          </div>

          {/* Approval Workflow */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">{t('stockDrillApproval')}</p>
            <div className="flex items-center gap-2">
              {WORKFLOW_STEPS.map((w, i) => (
                <React.Fragment key={w.step}>
                  <div className="flex flex-col items-center gap-1">
                    <div className={cn(
                      'flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold text-white',
                      w.status === 'done' ? 'bg-green-500' :
                      w.status === 'current' ? 'bg-blue-500 animate-pulse' :
                      'bg-muted text-muted-foreground',
                    )}>
                      {w.status === 'done' ? '✓' : i + 1}
                    </div>
                    <span className="text-[10px] text-center text-muted-foreground max-w-[60px]">{w.step}</span>
                  </div>
                  {i < WORKFLOW_STEPS.length - 1 && (
                    <div className={cn('h-0.5 flex-1 rounded', w.status === 'done' ? 'bg-green-400' : 'bg-muted')} />
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>
        </div>
        <div className="border-t px-6 py-3 flex justify-end gap-2">
          <Button variant="outline" size="sm" onClick={onClose}>{t('annotCancel')}</Button>
          <Button size="sm" disabled={!reason}>Submit for Approval</Button>
        </div>
      </div>
    </div>
  );
}

// ── Custom Tooltip ─────────────────────────────────────────────────────────────

function TrendTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ value: number }>; label?: string }) {
  if (!active || !payload?.length) return null;
  const val = payload[0]!.value;
  return (
    <div className="rounded-lg border bg-white px-3 py-2 shadow dark:bg-gray-800">
      <p className="text-xs font-medium">{label}</p>
      <p className="text-sm font-bold text-red-600">-฿{(Math.abs(val) / 1_000_000).toFixed(1)}M</p>
    </div>
  );
}

// ── Main Component ─────────────────────────────────────────────────────────────

export function StockVariancePage() {
  const [period, setPeriod] = useState<Period>('2026-04');
  const [loading, setLoading] = useState(true);
  const [drillRow, setDrillRow] = useState<StockRow | null>(null);
  const [annotationRow, setAnnotationRow] = useState<StockRow | null>(null);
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
          title={`${annotationRow.code} Stock Variance`}
          varianceType="stock"
          onClose={() => setAnnotationRow(null)}
        />
      )}

      <MonthendHeader
        title={t('stockTitle')}
        subtitle={t('stockSubtitle')}
        period={period}
        onPeriodChange={setPeriod}
        varianceType="stock"
      />

      {/* Hero Stats */}
      <Card>
        <CardContent className="pt-6">
          <div className="grid grid-cols-2 gap-6 sm:grid-cols-5">
            <HeroStat label={t('stockHeroSKUs')} value="245" />
            <HeroStat label={t('stockHeroDiscrep')} value="23 (9.4%)" />
            <HeroStat label={t('stockHeroBook')} value="฿245.6M" />
            <HeroStat label={t('stockHeroPhys')} value="฿243.2M" />
            <HeroStat label={t('stockHeroNet')} value="-฿2.4M 🟡" />
          </div>
        </CardContent>
      </Card>

      {/* Main Table */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Stock Count Variance Detail — Apr 2026</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  <th className="py-3 text-left">{t('stockColMaterial')}</th>
                  <th className="py-3 text-left">{t('stockColDesc')}</th>
                  <th className="py-3 text-center">{t('stockColLoc')}</th>
                  <th className="py-3 text-right">{t('stockColBook')}</th>
                  <th className="py-3 text-right">{t('stockColPhys')}</th>
                  <th className="py-3 text-right">{t('stockColDiff')}</th>
                  <th className="py-3 text-right">{t('stockColValueVar')}</th>
                  <th className="py-3 text-center">{t('stockColSeverity')}</th>
                  <th className="py-3" />
                </tr>
              </thead>
              <tbody>
                {STOCK_DATA.map((row) => {
                  const diff = row.physQty - row.bookQty;
                  const sty = SEVERITY_STYLES[row.severity] ?? SEVERITY_STYLES['None']!;
                  return (
                    <tr
                      key={row.code}
                      className={cn('cursor-pointer border-b transition-colors hover:bg-muted/40', rowAgeColor(row.severity))}
                      onClick={() => setDrillRow(row)}
                    >
                      <td className="py-3 font-mono text-xs">{row.code}</td>
                      <td className="py-3">{row.desc}</td>
                      <td className="py-3 text-center">
                        <span className="rounded bg-muted px-1.5 py-0.5 text-xs font-mono">{row.loc}</span>
                      </td>
                      <td className="py-3 text-right">{row.bookQty.toLocaleString()} {row.unit}</td>
                      <td className="py-3 text-right">{row.physQty.toLocaleString()} {row.unit}</td>
                      <td className={cn('py-3 text-right font-medium', diff < 0 ? 'text-red-600' : diff > 0 ? 'text-green-600' : 'text-muted-foreground')}>
                        {diff === 0 ? '—' : `${diff > 0 ? '+' : ''}${diff.toLocaleString()} ${row.unit}`}
                      </td>
                      <td className={cn('py-3 text-right font-medium', row.valueVar < 0 ? 'text-red-600' : row.valueVar > 0 ? 'text-green-600' : 'text-muted-foreground')}>
                        {row.valueVar === 0 ? '—' : `${row.valueVar < 0 ? '' : '+'}${row.valueVar.toLocaleString()}`}
                      </td>
                      <td className="py-3 text-center">
                        <span className={cn('rounded-full px-2 py-0.5 text-xs font-semibold', sty.bg, sty.text)}>
                          {row.severity}
                        </span>
                      </td>
                      <td className="py-3 text-right" onClick={(e) => e.stopPropagation()}>
                        {row.severity !== 'None' && (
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
                  <td className="py-3" colSpan={6}>Total Net Variance</td>
                  <td className="py-3 text-right text-red-600">-154,650</td>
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
          <CardTitle className="text-base">{t('stockTrendTitle')}</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={TREND_DATA} margin={{ top: 10, right: 20, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} />
              <YAxis tickFormatter={(v) => `-฿${(Math.abs(v) / 1_000_000).toFixed(1)}M`} tick={{ fontSize: 11 }} />
              <Tooltip content={<TrendTooltip />} />
              <ReferenceLine y={0} stroke="#888" />
              <Bar dataKey="var" fill="#ef4444" radius={[4, 4, 0, 0]} name="Net Variance" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
