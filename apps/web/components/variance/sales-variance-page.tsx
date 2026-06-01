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
  Cell,
  LineChart,
  Line,
  Legend,
  ReferenceLine,
} from 'recharts';
import { X, ChevronRight } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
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

function varianceBadge(pct: number, favorable: boolean): string {
  const abs = Math.abs(pct);
  if (abs < 3) return 'Acceptable ✅';
  if (abs < 7) return favorable ? 'F Caution 🟡' : 'U Caution 🟡';
  return favorable ? 'F Significant 🟢' : 'U Significant 🔴';
}

function fmtM(v: number): string {
  return `฿${Math.abs(v).toFixed(1)}M`;
}

function fmtSign(v: number): string {
  return v >= 0 ? `+฿${v.toFixed(1)}M` : `-฿${Math.abs(v).toFixed(1)}M`;
}

// ── Data ──────────────────────────────────────────────────────────────────────

const WATERFALL_DATA = [
  { name: 'Plan',             value: 1156.8, base: 0,      isTotal: true  },
  { name: 'Volume',           value: -45.2,  base: 1156.8, isTotal: false },
  { name: 'Price',            value: -8.5,   base: 1111.6, isTotal: false },
  { name: 'Mix',              value: -6.8,   base: 1103.1, isTotal: false },
  { name: 'FX',               value: -2.4,   base: 1096.3, isTotal: false },
  { name: 'Other',            value: 0.6,    base: 1093.9, isTotal: false },
  { name: 'Actual',           value: 1094.5, base: 0,      isTotal: true  },
];

type ProductRow = {
  family: string;
  plan: number;
  actual: number;
  variance: number;
  pct: number;
  favorable: boolean;
};

const PRODUCT_ROWS: ProductRow[] = [
  { family: 'WJ',      plan: 88.1,  actual: 95.2,  variance: 7.1,   pct: 8.1,   favorable: true  },
  { family: 'AW',      plan: 852.0, actual: 790.5, variance: -61.5, pct: -7.2,  favorable: false },
  { family: 'KA',      plan: 3.5,   actual: 4.1,   variance: 0.6,   pct: 17.1,  favorable: true  },
  { family: 'CDU KKC', plan: 28.2,  actual: 25.4,  variance: -2.8,  pct: -9.9,  favorable: false },
  { family: 'CDU KPC', plan: 7.2,   actual: 7.1,   variance: -0.1,  pct: -1.4,  favorable: false },
  { family: 'CB',      plan: 33.6,  actual: 31.2,  variance: -2.4,  pct: -7.1,  favorable: false },
  { family: 'CQ',      plan: 17.3,  actual: 17.8,  variance: 0.5,   pct: 2.9,   favorable: true  },
  { family: 'AE/AEL',  plan: 52.4,  actual: 49.8,  variance: -2.6,  pct: -5.0,  favorable: false },
  { family: 'BA',      plan: 12.5,  actual: 12.9,  variance: 0.4,   pct: 3.2,   favorable: true  },
  { family: 'CA',      plan: 11.1,  actual: 10.8,  variance: -0.3,  pct: -2.7,  favorable: false },
  { family: 'Others',  plan: 51.9,  actual: 49.7,  variance: -2.2,  pct: -4.2,  favorable: false },
];

const TREND_DATA = [
  { month: 'Jan', plan: 283.1, actual: 268.5 },
  { month: 'Feb', plan: 295.2, actual: 278.4 },
  { month: 'Mar', plan: 305.8, actual: 298.6 },
  { month: 'Apr', plan: 272.7, actual: 249.0 },
];

type AWCustomer = { code: string; name: string; plan: number; actual: number };
const AW_CUSTOMERS: AWCustomer[] = [
  { code: '110074', name: 'Thai Industrial Gases Co., Ltd.', plan: 280, actual: 265 },
  { code: '120036', name: 'Mitsubishi Electric Corporation',  plan: 320, actual: 295 },
  { code: '100002', name: 'Siam Cement Group (SCG)',          plan: 145, actual: 136 },
  { code: '000000004', name: 'Daikin Industries Ltd.',        plan: 85,  actual: 78  },
  { code: '000000001', name: 'Panasonic Corporation',         plan: 22,  actual: 16.5 },
];

type Annotation = {
  family: string;
  reason: string;
  note: string;
  savedAt: string;
  author: string;
};

const SEED_ANNOTATIONS: Annotation[] = [
  {
    family: 'AW',
    reason: 'Demand Shortfall',
    note: 'Key Japanese OEM reduced Q1 pull orders by ~7% vs plan. Revised Q2 outlook pending customer confirmation.',
    savedAt: '2026-04-30',
    author: 'somchai.k',
  },
];

// ── Drawer ────────────────────────────────────────────────────────────────────

function FamilyDrawer({
  row,
  annotations,
  onSave,
  onClose,
}: {
  row: ProductRow;
  annotations: Annotation[];
  onSave: (a: Annotation) => void;
  onClose: () => void;
}) {
  const [reason, setReason] = useState('Demand Shortfall');
  const [note, setNote] = useState('');
  const familyAnnotations = annotations.filter((a) => a.family === row.family);
  const showAnnotationPanel = Math.abs(row.pct) > 5;

  const customers = row.family === 'AW' ? AW_CUSTOMERS : AW_CUSTOMERS.map((c, i) => ({
    ...c,
    plan: +(c.plan * (row.plan / 852) * (1 + i * 0.05)).toFixed(1),
    actual: +(c.actual * (row.actual / 790.5) * (1 + i * 0.04)).toFixed(1),
  })).slice(0, 5);

  const qtyVar = row.family === 'AW' ? -38.2 : +(row.variance * 0.62).toFixed(1);
  const priceVar = row.family === 'AW' ? -23.3 : +(row.variance * 0.38).toFixed(1);

  return (
    <div className="fixed inset-0 z-50 flex">
      <div className="flex-1 bg-black/40" onClick={onClose} />
      <div className="w-full max-w-2xl overflow-y-auto bg-background shadow-2xl flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between border-b px-6 py-4">
          <div>
            <h2 className="text-lg font-bold">{row.family} — Variance Detail</h2>
            <p className={cn('text-sm font-semibold', varianceColor(row.pct))}>
              {fmtSign(row.variance)} ({row.pct >= 0 ? '+' : ''}{row.pct.toFixed(1)}%)
            </p>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose}><X className="h-4 w-4" /></Button>
        </div>

        <div className="flex-1 space-y-6 p-6">
          {/* Customer breakdown */}
          <div>
            <h3 className="mb-2 text-sm font-semibold text-muted-foreground uppercase tracking-wider">By Customer</h3>
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="border-b text-xs text-muted-foreground">
                    <th className="py-2 text-left">Customer</th>
                    <th className="py-2 text-right">Plan (฿M)</th>
                    <th className="py-2 text-right">Actual (฿M)</th>
                    <th className="py-2 text-right">Var (฿M)</th>
                  </tr>
                </thead>
                <tbody>
                  {customers.map((c) => {
                    const v = c.actual - c.plan;
                    return (
                      <tr key={c.code} className="border-b">
                        <td className="py-2">{c.name}</td>
                        <td className="py-2 text-right">{c.plan.toFixed(0)}</td>
                        <td className="py-2 text-right">{c.actual.toFixed(0)}</td>
                        <td className={cn('py-2 text-right font-medium', v >= 0 ? 'text-green-600' : 'text-red-600')}>
                          {fmtSign(v)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Variance decomposition */}
          <div>
            <h3 className="mb-2 text-sm font-semibold text-muted-foreground uppercase tracking-wider">Variance Decomposition</h3>
            <div className="rounded-lg border p-4 space-y-2">
              <div className="flex justify-between text-sm">
                <span>Qty Variance <span className="text-xs text-muted-foreground">(Actual Qty - Plan Qty) × Plan Price</span></span>
                <span className={cn('font-semibold', qtyVar >= 0 ? 'text-green-600' : 'text-red-600')}>
                  {fmtSign(qtyVar)}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Price Variance <span className="text-xs text-muted-foreground">(Actual Price - Plan Price) × Actual Qty</span></span>
                <span className={cn('font-semibold', priceVar >= 0 ? 'text-green-600' : 'text-red-600')}>
                  {fmtSign(priceVar)}
                </span>
              </div>
              <div className="border-t pt-2 flex justify-between text-sm font-bold">
                <span>Total Variance</span>
                <span className={varianceColor(row.pct)}>{fmtSign(row.variance)}</span>
              </div>
            </div>
          </div>

          {/* Annotation panel */}
          {showAnnotationPanel && (
            <div>
              <h3 className="mb-2 text-sm font-semibold text-muted-foreground uppercase tracking-wider">Add Annotation</h3>
              <div className="rounded-lg border p-4 space-y-3">
                <div>
                  <label className="text-xs font-medium text-muted-foreground">Reason</label>
                  <select
                    className="mt-1 w-full rounded border bg-background px-3 py-2 text-sm"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                  >
                    <option>Demand Shortfall</option>
                    <option>Customer Cancellation</option>
                    <option>Production Issue</option>
                    <option>FX Impact</option>
                    <option>Other</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground">Note</label>
                  <textarea
                    className="mt-1 w-full rounded border bg-background px-3 py-2 text-sm min-h-[80px]"
                    placeholder="Enter explanation..."
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                  />
                </div>
                <Button
                  size="sm"
                  onClick={() => {
                    onSave({ family: row.family, reason, note, savedAt: '2026-05-26', author: 'current.user' });
                    setNote('');
                  }}
                  disabled={!note.trim()}
                >
                  Save Annotation
                </Button>
              </div>
            </div>
          )}

          {/* Audit log */}
          {familyAnnotations.length > 0 && (
            <div>
              <h3 className="mb-2 text-sm font-semibold text-muted-foreground uppercase tracking-wider">Annotation Log</h3>
              <div className="space-y-2">
                {familyAnnotations.map((a, i) => (
                  <div key={i} className="rounded-lg border bg-muted/30 p-3 text-sm">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-medium">{a.reason}</span>
                      <span className="text-xs text-muted-foreground">{a.savedAt} · {a.author}</span>
                    </div>
                    <p className="text-muted-foreground">{a.note}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Main Component ─────────────────────────────────────────────────────────────

export function SalesVariancePage() {
  const [loading, setLoading] = useState(true);
  const [selectedRow, setSelectedRow] = useState<ProductRow | null>(null);
  const [annotations, setAnnotations] = useState<Annotation[]>(SEED_ANNOTATIONS);

  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 500);
    return () => clearTimeout(t);
  }, []);

  const handleSaveAnnotation = (a: Annotation) => {
    setAnnotations((prev) => [...prev, a]);
  };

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
        <Skeleton className="h-96 rounded-xl" />
      </div>
    );
  }

  // Build waterfall chart data: for totals show full bar, for increments show floating bar
  const waterfallChartData = WATERFALL_DATA.map((d) => {
    if (d.isTotal) {
      return { name: d.name, base: 0, up: d.value, down: 0, isTotal: true };
    }
    if (d.value >= 0) {
      return { name: d.name, base: d.base, up: d.value, down: 0, isTotal: false };
    }
    return { name: d.name, base: d.base + d.value, up: 0, down: Math.abs(d.value), isTotal: false };
  });

  return (
    <div className="flex flex-col gap-6 p-6">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Sales Variance</h1>
          <p className="text-sm text-muted-foreground">Actual vs. plan comparison by product family and customer segment</p>
        </div>
        <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-medium text-blue-800 dark:bg-blue-900/30 dark:text-blue-300">
          Jan–Apr 2026 (Actual)
        </span>
      </div>

      {/* Hero KPI strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="pt-6">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Forecast YTD</p>
            <p className="mt-1 text-2xl font-bold">฿1,156.8M</p>
            <p className="text-sm text-muted-foreground">฿1.16B</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Actual YTD</p>
            <p className="mt-1 text-2xl font-bold">฿1,094.5M</p>
            <p className="text-sm text-muted-foreground">฿1.09B</p>
          </CardContent>
        </Card>
        <Card className={cn('border-amber-300 dark:border-amber-700', varianceBackground(-5.39))}>
          <CardContent className="pt-6">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Variance</p>
            <p className="mt-1 text-2xl font-bold text-amber-500">-฿62.3M</p>
            <p className="text-sm text-amber-500 font-medium">-5.39% 🟡 Caution</p>
          </CardContent>
        </Card>
      </div>

      {/* Section 1: Waterfall */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Variance Waterfall — Plan to Actual Bridge</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={280}>
            <ComposedChart data={waterfallChartData} margin={{ top: 10, right: 20, left: 20, bottom: 10 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis
                domain={[1050, 1180]}
                tickFormatter={(v) => `${v}M`}
                tick={{ fontSize: 11 }}
              />
              <Tooltip
                formatter={(value: number, name: string) => {
                  if (name === 'base') return null;
                  return [`฿${value.toFixed(1)}M`, name === 'up' ? 'Positive' : 'Negative'];
                }}
              />
              {/* Invisible base for floating bars */}
              <Bar dataKey="base" stackId="a" fill="transparent" />
              {/* Positive increments */}
              <Bar dataKey="up" stackId="a" name="up">
                {waterfallChartData.map((d, i) => (
                  <Cell
                    key={i}
                    fill={d.isTotal ? '#1e3a5f' : '#16a34a'}
                  />
                ))}
              </Bar>
              {/* Negative increments */}
              <Bar dataKey="down" stackId="a" name="down">
                {waterfallChartData.map((d, i) => (
                  <Cell
                    key={i}
                    fill={d.isTotal ? 'transparent' : '#dc2626'}
                  />
                ))}
              </Bar>
            </ComposedChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Section 2: Product Family Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Variance by Product Family</CardTitle>
          <p className="text-xs text-muted-foreground">Click a row to view customer-level detail and add annotations</p>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  <th className="py-3 text-left">Family</th>
                  <th className="py-3 text-right">Plan (฿M)</th>
                  <th className="py-3 text-right">Actual (฿M)</th>
                  <th className="py-3 text-right">Variance (฿M)</th>
                  <th className="py-3 text-right">%</th>
                  <th className="py-3 text-center">Status</th>
                  <th className="py-3" />
                </tr>
              </thead>
              <tbody>
                {PRODUCT_ROWS.map((row) => (
                  <tr
                    key={row.family}
                    className={cn(
                      'cursor-pointer border-b transition-colors hover:bg-muted/50',
                      Math.abs(row.pct) >= 7 && 'bg-red-50 dark:bg-red-950/10',
                    )}
                    onClick={() => setSelectedRow(row)}
                  >
                    <td className="py-3 font-medium">{row.family}</td>
                    <td className="py-3 text-right text-muted-foreground">{row.plan.toFixed(1)}</td>
                    <td className="py-3 text-right">{row.actual.toFixed(1)}</td>
                    <td className={cn('py-3 text-right font-semibold', varianceColor(row.pct))}>
                      {row.variance >= 0 ? '+' : ''}{row.variance.toFixed(1)}
                    </td>
                    <td className={cn('py-3 text-right font-semibold', varianceColor(row.pct))}>
                      {row.pct >= 0 ? '+' : ''}{row.pct.toFixed(1)}%
                    </td>
                    <td className="py-3 text-center">
                      <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium', varianceBackground(row.pct))}>
                        {varianceBadge(row.pct, row.favorable)}
                      </span>
                    </td>
                    <td className="py-3 text-right">
                      <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Section 3: Trend chart */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Monthly Plan vs. Actual Trend</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={TREND_DATA} margin={{ top: 10, right: 20, left: 20, bottom: 10 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} />
              <YAxis
                domain={[240, 320]}
                tickFormatter={(v) => `${v}M`}
                tick={{ fontSize: 11 }}
              />
              <Tooltip formatter={(v: number) => `฿${v.toFixed(1)}M`} />
              <Legend />
              <Line type="monotone" dataKey="plan" stroke="#1e3a5f" strokeWidth={2} dot={{ r: 4 }} name="Plan" />
              <Line type="monotone" dataKey="actual" stroke="#0ea5e9" strokeWidth={2} dot={{ r: 4 }} name="Actual" strokeDasharray="5 5" />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Drawer */}
      {selectedRow && (
        <FamilyDrawer
          row={selectedRow}
          annotations={annotations}
          onSave={handleSaveAnnotation}
          onClose={() => setSelectedRow(null)}
        />
      )}
    </div>
  );
}
