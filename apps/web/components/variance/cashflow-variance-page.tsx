'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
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

function statusBadge(pct: number): string {
  const abs = Math.abs(pct);
  if (abs < 3) return '🟢';
  if (abs < 7) return '🟡';
  return '🔴';
}

// ── Data ──────────────────────────────────────────────────────────────────────

type CFRow = {
  category: string;
  plan: number;
  forecast: number;
  actual: number;
  varVsPlan: number;
  pct: number;
  isHeader?: boolean;
  isTotal?: boolean;
  noteFlag?: string;
};

const CF_ROWS: CFRow[] = [
  // Operating
  { category: 'Customer Collections',  plan: 850,   forecast: 845,   actual: 812,   varVsPlan: -38,  pct: -4.5 },
  { category: 'Vendor Payments',        plan: -420,  forecast: -415,  actual: -445,  varVsPlan: -25,  pct: -6.0 },
  { category: 'Salary & Wages',         plan: -180,  forecast: -180,  actual: -182,  varVsPlan: -2,   pct: -1.1 },
  { category: 'Tax Payments',           plan: -65,   forecast: -65,   actual: -68,   varVsPlan: -3,   pct: -4.6 },
  { category: 'Utility',                plan: -85,   forecast: -88,   actual: -92,   varVsPlan: -7,   pct: -8.2 },
  { category: 'Total Operating',        plan: 100,   forecast: 97,    actual: 25,    varVsPlan: -75,  pct: -75.0, isTotal: true },
  // Investing
  { category: 'Asset Purchase',         plan: -45,   forecast: -45,   actual: -38,   varVsPlan: 7,    pct: 15.6 },
  { category: 'Total Investing',        plan: -45,   forecast: -45,   actual: -38,   varVsPlan: 7,    pct: 15.6, isTotal: true },
  // Financing
  { category: 'Loan Drawdown',          plan: 200,   forecast: 200,   actual: 250,   varVsPlan: 50,   pct: 25.0, noteFlag: '⚠ Extra' },
  { category: 'Interest Paid',          plan: -8.5,  forecast: -8.5,  actual: -9.2,  varVsPlan: -0.7, pct: -8.2 },
  { category: 'Total Financing',        plan: 191.5, forecast: 191.5, actual: 240.8, varVsPlan: 49.3, pct: 25.7, isTotal: true },
];

const NET_CASH_ROW: CFRow = {
  category: 'Net Cash Change',
  plan: 246,
  forecast: 243,
  actual: 227,
  varVsPlan: -19,
  pct: -7.7,
  isTotal: true,
};

type AuditEntry = {
  date: string;
  category: string;
  variance: string;
  annotatedBy: string;
  reason: string;
  note: string;
};

const SEED_AUDIT: AuditEntry[] = [
  { date: '2026-05-15', category: 'Utility',          variance: '+8.2%', annotatedBy: 'somchai.k', reason: 'Energy price increase', note: 'Contract KKC150109 base rate +8% from Apr' },
  { date: '2026-05-15', category: 'Vendor Payments',  variance: '+6.0%', annotatedBy: 'somchai.k', reason: 'Procurement front-loaded', note: 'Q1 steel orders placed early' },
  { date: '2026-05-20', category: 'Loan Drawdown',    variance: '+25%',  annotatedBy: 'naphat.t',  reason: 'CFO approved', note: 'Bridge financing for cash gap' },
];

const ACCURACY_ROWS = [
  { category: 'Salary & Wages',      accuracy: 99.2, grade: 'Excellent 🟢' },
  { category: 'Tax Payments',        accuracy: 95.4, grade: 'Good 🟢' },
  { category: 'Customer Collections', accuracy: 95.6, grade: 'Good 🟢' },
  { category: 'Vendor Payments',     accuracy: 94.0, grade: 'Good 🟢' },
  { category: 'Utility',             accuracy: 91.8, grade: 'Good 🟢' },
  { category: 'Asset Purchase',      accuracy: 85.0, grade: 'Fair 🟡' },
];

const INSIGHTS = [
  {
    icon: '📉',
    title: 'Customer collections -4.5%',
    body: 'DSO increased 65→68 days. Action: Accelerate AR collection drive',
    pct: -4.5,
  },
  {
    icon: '📦',
    title: 'Vendor payments +6%',
    body: 'Q1 procurement front-loaded. Monitor May–Jun payments',
    pct: 6,
  },
  {
    icon: '⚡',
    title: 'Utility +8.2%',
    body: 'Energy price increase from contract base. Review KKC150109 next renewal',
    pct: 8.2,
  },
  {
    icon: '🏦',
    title: 'Extra ฿50M loan drawn',
    body: 'Covers cash gap. CFO approved Feb 15. Interest impact +฿0.7M',
    pct: 25,
  },
];

// ── Main Component ─────────────────────────────────────────────────────────────

export function CashflowVariancePage() {
  const [loading, setLoading] = useState(true);
  const [auditLog, setAuditLog] = useState<AuditEntry[]>(SEED_AUDIT);
  const [newEntry, setNewEntry] = useState<Partial<AuditEntry>>({ category: 'Customer Collections', reason: '', note: '' });

  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 500);
    return () => clearTimeout(t);
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col gap-4 p-6">
        <Skeleton className="h-8 w-64" />
        <div className="grid grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-28 rounded-xl" />)}
        </div>
        <Skeleton className="h-96 rounded-xl" />
      </div>
    );
  }

  const handleAddAudit = () => {
    if (!newEntry.note?.trim()) return;
    const entry: AuditEntry = {
      date: '2026-05-26',
      category: newEntry.category ?? '',
      variance: 'N/A',
      annotatedBy: 'current.user',
      reason: newEntry.reason ?? '',
      note: newEntry.note ?? '',
    };
    setAuditLog((prev) => [...prev, entry]);
    setNewEntry({ category: 'Customer Collections', reason: '', note: '' });
  };

  return (
    <div className="flex flex-col gap-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Cashflow Variance</h1>
          <p className="text-sm text-muted-foreground">Actual vs. plan and forecast cashflow comparison</p>
        </div>
        <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-medium text-blue-800 dark:bg-blue-900/30 dark:text-blue-300">
          Jan–Apr 2026 (Actual)
        </span>
      </div>

      {/* Hero KPI cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Net Cash Change Plan</p>
            <p className="mt-1 text-2xl font-bold">+฿246M</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Net Cash Change Actual</p>
            <p className="mt-1 text-2xl font-bold">+฿227M</p>
          </CardContent>
        </Card>
        <Card className={cn('border-amber-300 dark:border-amber-700', varianceBackground(-7.7))}>
          <CardContent className="pt-6">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Variance</p>
            <p className={cn('mt-1 text-2xl font-bold', varianceColor(-7.7))}>-฿19M</p>
            <p className={cn('text-sm font-medium', varianceColor(-7.7))}>-7.7% 🟡</p>
          </CardContent>
        </Card>
        <Card className="border-green-300 dark:border-green-700 bg-green-50 dark:bg-green-950/20">
          <CardContent className="pt-6">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Forecast Accuracy</p>
            <p className="mt-1 text-2xl font-bold text-green-600">92.3%</p>
            <p className="text-sm text-green-600 font-medium">Good 🟢</p>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="comparison">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="comparison">3-Way Comparison</TabsTrigger>
          <TabsTrigger value="accuracy">Forecast Accuracy</TabsTrigger>
          <TabsTrigger value="audit">Audit Trail</TabsTrigger>
        </TabsList>

        {/* Tab 1: 3-Way Comparison */}
        <TabsContent value="comparison" className="space-y-4">
          {/* Operating */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Operating Activities</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="border-b text-xs font-medium uppercase tracking-wider text-muted-foreground">
                      <th className="py-3 text-left">Category</th>
                      <th className="py-3 text-right">Plan (฿M)</th>
                      <th className="py-3 text-right">Forecast (฿M)</th>
                      <th className="py-3 text-right">Actual (฿M)</th>
                      <th className="py-3 text-right">Var vs Plan</th>
                      <th className="py-3 text-right">%</th>
                      <th className="py-3 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {CF_ROWS.slice(0, 6).map((r) => (
                      <tr
                        key={r.category}
                        className={cn(
                          'border-b',
                          r.isTotal ? 'font-bold bg-muted/40' : '',
                          Math.abs(r.pct) > 7 ? 'bg-red-50 dark:bg-red-950/10' : '',
                        )}
                      >
                        <td className="py-3">{r.category}</td>
                        <td className="py-3 text-right text-muted-foreground">{r.plan.toFixed(1)}</td>
                        <td className="py-3 text-right text-muted-foreground">{r.forecast.toFixed(1)}</td>
                        <td className="py-3 text-right">{r.actual.toFixed(1)}</td>
                        <td className={cn('py-3 text-right font-semibold', varianceColor(r.pct))}>
                          {r.varVsPlan >= 0 ? '+' : ''}{r.varVsPlan.toFixed(1)}
                        </td>
                        <td className={cn('py-3 text-right font-semibold', varianceColor(r.pct))}>
                          {r.pct >= 0 ? '+' : ''}{r.pct.toFixed(1)}%
                        </td>
                        <td className="py-3 text-center">
                          {r.noteFlag
                            ? <span className="text-amber-500 font-medium">{r.noteFlag}</span>
                            : statusBadge(r.pct)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          {/* Investing */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Investing Activities</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="border-b text-xs font-medium uppercase tracking-wider text-muted-foreground">
                      <th className="py-3 text-left">Category</th>
                      <th className="py-3 text-right">Plan (฿M)</th>
                      <th className="py-3 text-right">Forecast (฿M)</th>
                      <th className="py-3 text-right">Actual (฿M)</th>
                      <th className="py-3 text-right">Var vs Plan</th>
                      <th className="py-3 text-right">%</th>
                      <th className="py-3 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {CF_ROWS.slice(6, 8).map((r) => (
                      <tr key={r.category} className={cn('border-b', r.isTotal ? 'font-bold bg-muted/40' : '')}>
                        <td className="py-3">{r.category}</td>
                        <td className="py-3 text-right text-muted-foreground">{r.plan.toFixed(1)}</td>
                        <td className="py-3 text-right text-muted-foreground">{r.forecast.toFixed(1)}</td>
                        <td className="py-3 text-right">{r.actual.toFixed(1)}</td>
                        <td className={cn('py-3 text-right font-semibold', varianceColor(r.pct))}>
                          {r.varVsPlan >= 0 ? '+' : ''}{r.varVsPlan.toFixed(1)}
                        </td>
                        <td className={cn('py-3 text-right font-semibold', varianceColor(r.pct))}>
                          {r.pct >= 0 ? '+' : ''}{r.pct.toFixed(1)}%
                        </td>
                        <td className="py-3 text-center">{statusBadge(r.pct)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          {/* Financing */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Financing Activities</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="border-b text-xs font-medium uppercase tracking-wider text-muted-foreground">
                      <th className="py-3 text-left">Category</th>
                      <th className="py-3 text-right">Plan (฿M)</th>
                      <th className="py-3 text-right">Forecast (฿M)</th>
                      <th className="py-3 text-right">Actual (฿M)</th>
                      <th className="py-3 text-right">Var vs Plan</th>
                      <th className="py-3 text-right">%</th>
                      <th className="py-3 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {CF_ROWS.slice(8).map((r) => (
                      <tr key={r.category} className={cn('border-b', r.isTotal ? 'font-bold bg-muted/40' : '')}>
                        <td className="py-3">{r.category}</td>
                        <td className="py-3 text-right text-muted-foreground">{r.plan.toFixed(1)}</td>
                        <td className="py-3 text-right text-muted-foreground">{r.forecast.toFixed(1)}</td>
                        <td className="py-3 text-right">{r.actual.toFixed(1)}</td>
                        <td className={cn('py-3 text-right font-semibold', varianceColor(r.pct))}>
                          {r.varVsPlan >= 0 ? '+' : ''}{r.varVsPlan.toFixed(1)}
                        </td>
                        <td className={cn('py-3 text-right font-semibold', varianceColor(r.pct))}>
                          {r.pct >= 0 ? '+' : ''}{r.pct.toFixed(1)}%
                        </td>
                        <td className="py-3 text-center">
                          {r.noteFlag ? <span className="text-amber-500 font-medium">{r.noteFlag}</span> : statusBadge(r.pct)}
                        </td>
                      </tr>
                    ))}
                    {/* Net Cash Row */}
                    <tr className="border-t-2 font-bold bg-muted/50">
                      <td className="py-3">Net Cash Change</td>
                      <td className="py-3 text-right">{NET_CASH_ROW.plan}</td>
                      <td className="py-3 text-right">{NET_CASH_ROW.forecast}</td>
                      <td className="py-3 text-right">{NET_CASH_ROW.actual}</td>
                      <td className={cn('py-3 text-right', varianceColor(NET_CASH_ROW.pct))}>
                        {NET_CASH_ROW.varVsPlan}
                      </td>
                      <td className={cn('py-3 text-right', varianceColor(NET_CASH_ROW.pct))}>
                        {NET_CASH_ROW.pct.toFixed(1)}% 🟡
                      </td>
                      <td className="py-3 text-center">{statusBadge(NET_CASH_ROW.pct)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          {/* Key Insights */}
          <div>
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted-foreground">Key Insights</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {INSIGHTS.map((ins, i) => (
                <div key={i} className={cn('rounded-xl border p-4', varianceBackground(ins.pct))}>
                  <p className="font-semibold text-sm">{ins.icon} {ins.title}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{ins.body}</p>
                </div>
              ))}
            </div>
          </div>
        </TabsContent>

        {/* Tab 2: Forecast Accuracy */}
        <TabsContent value="accuracy">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Forecast Accuracy Scores</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="border-b text-xs font-medium uppercase tracking-wider text-muted-foreground">
                      <th className="py-3 text-left">Category</th>
                      <th className="py-3 text-right">Accuracy</th>
                      <th className="py-3 text-left pl-4">Grade</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ACCURACY_ROWS.map((r) => (
                      <tr key={r.category} className="border-b">
                        <td className="py-3">{r.category}</td>
                        <td className="py-3 text-right font-semibold">{r.accuracy.toFixed(1)}%</td>
                        <td className="py-3 pl-4">{r.grade}</td>
                      </tr>
                    ))}
                    <tr className="border-t-2 font-bold bg-muted/30">
                      <td className="py-3">Overall</td>
                      <td className="py-3 text-right">92.3%</td>
                      <td className="py-3 pl-4 text-green-600">Good 🟢</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 3: Audit Trail */}
        <TabsContent value="audit">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Annotation Audit Trail</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="border-b text-xs font-medium uppercase tracking-wider text-muted-foreground">
                      <th className="py-3 text-left">Date</th>
                      <th className="py-3 text-left">Category</th>
                      <th className="py-3 text-right">Variance</th>
                      <th className="py-3 text-left">Annotated By</th>
                      <th className="py-3 text-left">Reason</th>
                      <th className="py-3 text-left">Note</th>
                    </tr>
                  </thead>
                  <tbody>
                    {auditLog.map((e, i) => (
                      <tr key={i} className="border-b">
                        <td className="py-3 text-muted-foreground whitespace-nowrap">{e.date}</td>
                        <td className="py-3 font-medium">{e.category}</td>
                        <td className="py-3 text-right font-semibold text-amber-500">{e.variance}</td>
                        <td className="py-3 text-muted-foreground">{e.annotatedBy}</td>
                        <td className="py-3">{e.reason}</td>
                        <td className="py-3 text-muted-foreground max-w-[200px] truncate">{e.note}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Add annotation */}
              <div className="rounded-lg border p-4 space-y-3">
                <h3 className="text-sm font-semibold">Add Annotation</h3>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium text-muted-foreground">Category</label>
                    <select
                      className="mt-1 w-full rounded border bg-background px-3 py-2 text-sm"
                      value={newEntry.category}
                      onChange={(e) => setNewEntry((p) => ({ ...p, category: e.target.value }))}
                    >
                      <option>Customer Collections</option>
                      <option>Vendor Payments</option>
                      <option>Salary & Wages</option>
                      <option>Tax Payments</option>
                      <option>Utility</option>
                      <option>Asset Purchase</option>
                      <option>Loan Drawdown</option>
                      <option>Interest Paid</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-muted-foreground">Reason</label>
                    <input
                      className="mt-1 w-full rounded border bg-background px-3 py-2 text-sm"
                      placeholder="Short reason..."
                      value={newEntry.reason}
                      onChange={(e) => setNewEntry((p) => ({ ...p, reason: e.target.value }))}
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground">Note</label>
                  <textarea
                    className="mt-1 w-full rounded border bg-background px-3 py-2 text-sm min-h-[70px]"
                    placeholder="Detailed note..."
                    value={newEntry.note}
                    onChange={(e) => setNewEntry((p) => ({ ...p, note: e.target.value }))}
                  />
                </div>
                <Button size="sm" onClick={handleAddAudit} disabled={!newEntry.note?.trim()}>
                  Add to Audit Log
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
