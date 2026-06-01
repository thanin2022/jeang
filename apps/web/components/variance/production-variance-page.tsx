'use client';

import React, { useState, useEffect } from 'react';
import {
  ComposedChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  LineChart,
  Line,
  ReferenceLine,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

// ── Helpers ───────────────────────────────────────────────────────────────────

function varianceColor(pct: number): string {
  const abs = Math.abs(pct);
  if (abs < 3) return 'text-green-600';
  if (abs < 7) return 'text-amber-500';
  return 'text-red-600';
}

function varianceBackground(pct: number): string {
  const abs = Math.abs(pct);
  if (abs < 3) return 'bg-green-50 dark:bg-green-950/20';
  if (abs < 7) return 'bg-amber-50 dark:bg-amber-950/20';
  return 'bg-red-50 dark:bg-red-950/20';
}

function fmtNum(v: number): string {
  return v.toLocaleString('en-US');
}

// ── Data ──────────────────────────────────────────────────────────────────────

const MONTHLY_DATA = [
  { month: 'Jan', plan: 66000, actual: 63200 },
  { month: 'Feb', plan: 70000, actual: 67800 },
  { month: 'Mar', plan: 76000, actual: 72100 },
  { month: 'Apr', plan: 68000, actual: 65400 },
];

type LineRow = {
  line: string;
  desc: string;
  plan: number;
  actual: number;
  variance: number;
  pct: number;
};

const LINE_ROWS: LineRow[] = [
  { line: 'Line 1', desc: 'WJ/CDU',  plan: 35000,  actual: 33500, variance: -1500, pct: -4.3 },
  { line: 'Line 2', desc: 'AW',      plan: 145000, actual: 138200, variance: -6800, pct: -4.7 },
  { line: 'Line 3', desc: 'CQ/CKV',  plan: 52000,  actual: 50100, variance: -1900, pct: -3.7 },
  { line: 'Line 4', desc: 'Others',  plan: 48000,  actual: 46700, variance: -1300, pct: -2.7 },
];

// Productivity Index — 16 weeks (Jan W1 → Apr W4), base ~4.1 trending to ~3.98
const PROD_INDEX_DATA = [
  { week: 'Jan W1', idx: 4.10 }, { week: 'Jan W2', idx: 4.12 }, { week: 'Jan W3', idx: 4.08 }, { week: 'Jan W4', idx: 4.06 },
  { week: 'Feb W1', idx: 4.05 }, { week: 'Feb W2', idx: 4.07 }, { week: 'Feb W3', idx: 4.04 }, { week: 'Feb W4', idx: 4.02 },
  { week: 'Mar W1', idx: 4.03 }, { week: 'Mar W2', idx: 4.01 }, { week: 'Mar W3', idx: 4.00 }, { week: 'Mar W4', idx: 3.99 },
  { week: 'Apr W1', idx: 3.99 }, { week: 'Apr W2', idx: 3.98 }, { week: 'Apr W3', idx: 3.99 }, { week: 'Apr W4', idx: 3.98 },
];

const YIELD_DATA = [
  { month: 'Jan', yield: 97.2 },
  { month: 'Feb', yield: 96.8 },
  { month: 'Mar', yield: 96.0 },
  { month: 'Apr', yield: 95.8 },
];

// ── Main Component ─────────────────────────────────────────────────────────────

export function ProductionVariancePage() {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 500);
    return () => clearTimeout(t);
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col gap-4 p-6">
        <Skeleton className="h-8 w-64" />
        <div className="grid grid-cols-3 gap-4">
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
        </div>
        <Skeleton className="h-64 rounded-xl" />
        <Skeleton className="h-64 rounded-xl" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Production Variance</h1>
          <p className="text-sm text-muted-foreground">Output vs. planned production quantities and efficiency rates</p>
        </div>
        <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-medium text-blue-800 dark:bg-blue-900/30 dark:text-blue-300">
          Jan–Apr 2026 (Actual)
        </span>
      </div>

      {/* Hero KPI cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className={cn('border-amber-300 dark:border-amber-700', varianceBackground(-4.1))}>
          <CardContent className="pt-6">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Output (Units)</p>
            <div className="mt-1 flex items-end gap-2">
              <p className="text-2xl font-bold">268,500</p>
              <p className={cn('mb-0.5 text-sm font-semibold', varianceColor(-4.1))}>-11,500 (-4.1%) 🟡</p>
            </div>
            <p className="text-xs text-muted-foreground">Plan: 280,000</p>
          </CardContent>
        </Card>
        <Card className={cn('border-amber-300 dark:border-amber-700', varianceBackground(3.4))}>
          <CardContent className="pt-6">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">DL Hours</p>
            <div className="mt-1 flex items-end gap-2">
              <p className="text-2xl font-bold">67,200</p>
              <p className={cn('mb-0.5 text-sm font-semibold', varianceColor(3.4))}>+2,200 (+3.4%) 🟡</p>
            </div>
            <p className="text-xs text-muted-foreground">Plan: 65,000 hrs — Overrun</p>
          </CardContent>
        </Card>
        <Card className={cn('border-amber-300 dark:border-amber-700', varianceBackground(-1.8))}>
          <CardContent className="pt-6">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Yield Rate</p>
            <div className="mt-1 flex items-end gap-2">
              <p className="text-2xl font-bold">96.2%</p>
              <p className={cn('mb-0.5 text-sm font-semibold', varianceColor(-1.8))}>-1.8pp 🟡</p>
            </div>
            <p className="text-xs text-muted-foreground">Plan: 98.0%</p>
          </CardContent>
        </Card>
      </div>

      {/* Section 1: Monthly Plan vs Actual */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Monthly Output — Plan vs. Actual</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={260}>
            <ComposedChart data={MONTHLY_DATA} margin={{ top: 10, right: 20, left: 10, bottom: 10 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} />
              <YAxis tickFormatter={(v) => `${(v / 1000).toFixed(0)}K`} tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v: number) => fmtNum(v) + ' units'} />
              <Legend />
              <Bar dataKey="plan" name="Plan" fill="#1e3a5f" radius={[4, 4, 0, 0]} barSize={24} />
              <Bar dataKey="actual" name="Actual" fill="#0ea5e9" radius={[4, 4, 0, 0]} barSize={24} />
            </ComposedChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Section 2: By Production Line */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Variance by Production Line</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  <th className="py-3 text-left">Line</th>
                  <th className="py-3 text-left">Description</th>
                  <th className="py-3 text-right">Plan (units)</th>
                  <th className="py-3 text-right">Actual (units)</th>
                  <th className="py-3 text-right">Variance</th>
                  <th className="py-3 text-right">%</th>
                </tr>
              </thead>
              <tbody>
                {LINE_ROWS.map((r) => (
                  <tr key={r.line} className={cn('border-b', varianceBackground(r.pct))}>
                    <td className="py-3 font-medium">{r.line}</td>
                    <td className="py-3 text-muted-foreground">{r.desc}</td>
                    <td className="py-3 text-right">{fmtNum(r.plan)}</td>
                    <td className="py-3 text-right">{fmtNum(r.actual)}</td>
                    <td className={cn('py-3 text-right font-semibold', varianceColor(r.pct))}>
                      {r.variance > 0 ? '+' : ''}{fmtNum(r.variance)}
                    </td>
                    <td className={cn('py-3 text-right font-semibold', varianceColor(r.pct))}>
                      {r.pct.toFixed(1)}%
                    </td>
                  </tr>
                ))}
                <tr className="border-b bg-muted/30 font-bold">
                  <td className="py-3" colSpan={2}>Total</td>
                  <td className="py-3 text-right">{fmtNum(280000)}</td>
                  <td className="py-3 text-right">{fmtNum(268500)}</td>
                  <td className={cn('py-3 text-right', varianceColor(-4.1))}>-11,500</td>
                  <td className={cn('py-3 text-right', varianceColor(-4.1))}>-4.1%</td>
                </tr>
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Section 3: Shift + Downtime */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">By Shift & Downtime Analysis</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  <th className="py-3 text-left">Shift</th>
                  <th className="py-3 text-right">Planned Hrs</th>
                  <th className="py-3 text-right">Actual Hrs</th>
                  <th className="py-3 text-right">Utilization</th>
                  <th className="py-3 text-right">DT Planned (hr)</th>
                  <th className="py-3 text-right">DT Unplanned (hr)</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b">
                  <td className="py-3 font-medium">Shift A (Day)</td>
                  <td className="py-3 text-right">65</td>
                  <td className="py-3 text-right">67.2</td>
                  <td className={cn('py-3 text-right font-semibold', varianceColor(3.4))}>103.4%</td>
                  <td className="py-3 text-right">2.0</td>
                  <td className={cn('py-3 text-right font-semibold', varianceColor(-10))}>3.5</td>
                </tr>
                <tr className="border-b">
                  <td className="py-3 font-medium">Shift B (Night)</td>
                  <td className="py-3 text-right">45</td>
                  <td className="py-3 text-right">44.1</td>
                  <td className={cn('py-3 text-right font-semibold', varianceColor(-2))}>98.0%</td>
                  <td className="py-3 text-right">1.5</td>
                  <td className={cn('py-3 text-right font-semibold', varianceColor(-2.7))}>1.2</td>
                </tr>
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Productivity Index Trend */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Productivity Index — Units per DL-Hour (Jan W1–Apr W4)</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={PROD_INDEX_DATA} margin={{ top: 10, right: 20, left: 10, bottom: 10 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="week" tick={{ fontSize: 9 }} interval={1} />
              <YAxis domain={[3.5, 4.7]} tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v: number) => v.toFixed(2) + ' units/hr'} />
              <ReferenceLine y={4.5} stroke="#16a34a" strokeDasharray="4 4" label={{ value: 'UCL 4.5', position: 'insideRight', fontSize: 10, fill: '#16a34a' }} />
              <ReferenceLine y={3.7} stroke="#dc2626" strokeDasharray="4 4" label={{ value: 'LCL 3.7', position: 'insideRight', fontSize: 10, fill: '#dc2626' }} />
              <Line type="monotone" dataKey="idx" stroke="#1e3a5f" strokeWidth={2} dot={{ r: 3 }} name="Productivity Index" />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Yield Trend */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Yield Rate Trend (%)</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={YIELD_DATA} margin={{ top: 10, right: 20, left: 10, bottom: 10 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} />
              <YAxis domain={[94, 99]} tickFormatter={(v) => `${v}%`} tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v: number) => v.toFixed(1) + '%'} />
              <ReferenceLine y={98.5} stroke="#16a34a" strokeDasharray="4 4" label={{ value: 'UCL 98.5%', position: 'insideRight', fontSize: 10, fill: '#16a34a' }} />
              <ReferenceLine y={95.0} stroke="#dc2626" strokeDasharray="4 4" label={{ value: 'LCL 95.0%', position: 'insideRight', fontSize: 10, fill: '#dc2626' }} />
              <Line type="monotone" dataKey="yield" stroke="#0ea5e9" strokeWidth={2} dot={{ r: 5 }} name="Yield %" />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
