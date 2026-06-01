'use client';

import React, { useState, useEffect } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  ReferenceLine,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { FX_RATES } from '@/lib/mock/mockFXRates';

// ── Data ──────────────────────────────────────────────────────────────────────

const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// Build chart data from FX_RATES mock
const CHART_DATA = FX_RATES.map((r, i) => ({
  month: MONTH_LABELS[i],
  USD_THB: r.USD_THB,
  EUR_THB: r.EUR_THB,
  CNY_x10: parseFloat((r.CNY_THB * 10).toFixed(2)),
  isActual: i < 4, // Jan-Apr = actual
}));

// Monthly change
const TABLE_DATA = FX_RATES.map((r, i) => {
  const prev = i > 0 ? FX_RATES[i - 1] : null;
  const usdChange = prev ? ((r.USD_THB - prev.USD_THB) / prev.USD_THB) * 100 : 0;
  const eurChange = prev ? ((r.EUR_THB - prev.EUR_THB) / prev.EUR_THB) * 100 : 0;
  const cnyChange = prev ? ((r.CNY_THB - prev.CNY_THB) / prev.CNY_THB) * 100 : 0;
  return {
    month: MONTH_LABELS[i],
    usd: r.USD_THB,
    usdChange,
    eur: r.EUR_THB,
    eurChange,
    cny: r.CNY_THB,
    cnyChange,
    isActual: i < 4,
  };
});

// ── Helpers ───────────────────────────────────────────────────────────────────

function ChangeCell({ val, prev }: { val: number; prev: number }) {
  if (prev === 0) return <span className="text-muted-foreground">—</span>;
  const pct = ((val - prev) / prev) * 100;
  const up = pct > 0;
  return (
    <span className={cn('font-medium', up ? 'text-red-600' : 'text-green-600')}>
      {up ? '↑' : '↓'} {Math.abs(pct).toFixed(2)}%
    </span>
  );
}

// ── Custom Tooltip ────────────────────────────────────────────────────────────

type TooltipProps = {
  active?: boolean;
  payload?: { name: string; value: number; color: string }[];
  label?: string;
};

function CustomTooltip({ active, payload, label }: TooltipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border bg-background shadow-lg p-3 text-sm space-y-1">
      <p className="font-semibold mb-1">{label} 2026</p>
      {payload.map((p) => (
        <div key={p.name} className="flex items-center gap-2">
          <span className="inline-block w-3 h-3 rounded-full flex-shrink-0" style={{ background: p.color }} />
          <span>{p.name}:</span>
          <span className="font-mono font-medium">{p.value.toFixed(2)}</span>
          {p.name === 'CNY×10' && <span className="text-xs text-muted-foreground">(÷10 = {(p.value / 10).toFixed(3)})</span>}
        </div>
      ))}
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────

export function FxTrendPage() {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 500);
    return () => clearTimeout(t);
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-[360px] w-full" />
        <Skeleton className="h-[320px] w-full" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">FX Rate Trend</h1>
        <p className="text-sm text-muted-foreground">USD/THB · EUR/THB · CNY/THB monthly rates 2026</p>
      </div>

      {/* Main chart */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">Exchange Rate Trends — Jan–Dec 2026</CardTitle>
          <div className="flex flex-wrap gap-4 text-xs text-muted-foreground mt-1">
            <span>Jan–Apr: Actual · May–Dec: Forecast</span>
            <span>CNY×10 for scale readability</span>
          </div>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={340}>
            <LineChart data={CHART_DATA} margin={{ top: 8, right: 20, bottom: 0, left: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} />
              <YAxis
                domain={[30, 50]}
                tickFormatter={(v: number) => v.toFixed(1)}
                tick={{ fontSize: 11 }}
                label={{ value: 'THB Rate', angle: -90, position: 'insideLeft', style: { fontSize: 11 } }}
              />
              <Tooltip content={<CustomTooltip />} />
              <Legend />
              {/* Actual/Forecast divider */}
              <ReferenceLine x="Apr" stroke="hsl(var(--border))" strokeDasharray="6 3" label={{ value: 'Actual | Forecast', fill: 'hsl(var(--muted-foreground))', fontSize: 10 }} />
              {/* Base reference lines */}
              <ReferenceLine y={32.15} stroke="#3b82f6" strokeDasharray="4 4" label={{ value: 'USD base 32.15', fill: '#3b82f6', fontSize: 10, position: 'right' }} />
              <ReferenceLine y={37.51} stroke="#22c55e" strokeDasharray="4 4" label={{ value: 'EUR base 37.51', fill: '#22c55e', fontSize: 10, position: 'right' }} />
              <Line type="monotone" dataKey="USD_THB" stroke="#3b82f6" strokeWidth={2.5} dot={{ r: 3 }} name="USD/THB" />
              <Line type="monotone" dataKey="EUR_THB" stroke="#22c55e" strokeWidth={2.5} dot={{ r: 3 }} name="EUR/THB" />
              <Line type="monotone" dataKey="CNY_x10" stroke="#f59e0b" strokeWidth={2} strokeDasharray="5 2" dot={{ r: 3 }} name="CNY×10" />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Monthly Rate Table */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">Monthly Rate Table — % Change MoM</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/40">
                  <th className="px-4 py-3 text-left font-medium">Month</th>
                  <th className="px-4 py-3 text-right font-medium">USD/THB</th>
                  <th className="px-4 py-3 text-right font-medium">Δ USD MoM</th>
                  <th className="px-4 py-3 text-right font-medium">EUR/THB</th>
                  <th className="px-4 py-3 text-right font-medium">Δ EUR MoM</th>
                  <th className="px-4 py-3 text-right font-medium">CNY/THB</th>
                  <th className="px-4 py-3 text-right font-medium">Δ CNY MoM</th>
                  <th className="px-4 py-3 text-center font-medium">Type</th>
                </tr>
              </thead>
              <tbody>
                {TABLE_DATA.map((row, i) => (
                  <tr key={row.month} className={cn('border-b hover:bg-muted/20 transition-colors', !row.isActual && 'bg-blue-50/30 dark:bg-blue-900/5')}>
                    <td className="px-4 py-2.5 font-medium">{row.month}</td>
                    <td className="px-4 py-2.5 text-right font-mono">{row.usd.toFixed(2)}</td>
                    <td className="px-4 py-2.5 text-right">
                      {i === 0 ? <span className="text-muted-foreground">—</span> : (
                        <ChangeCell val={row.usd} prev={TABLE_DATA[i - 1].usd} />
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono">{row.eur.toFixed(2)}</td>
                    <td className="px-4 py-2.5 text-right">
                      {i === 0 ? <span className="text-muted-foreground">—</span> : (
                        <ChangeCell val={row.eur} prev={TABLE_DATA[i - 1].eur} />
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono">{row.cny.toFixed(3)}</td>
                    <td className="px-4 py-2.5 text-right">
                      {i === 0 ? <span className="text-muted-foreground">—</span> : (
                        <ChangeCell val={row.cny} prev={TABLE_DATA[i - 1].cny} />
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-center">
                      {row.isActual ? (
                        <span className="inline-flex items-center gap-1 text-xs text-green-700 dark:text-green-400">
                          <span className="inline-block w-2 h-2 rounded-full bg-green-500" /> Actual
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs text-blue-700 dark:text-blue-400">
                          <span className="inline-block w-2 h-2 rounded-full bg-blue-400" /> Forecast
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Forecast Bias */}
      <div className="rounded-xl border bg-green-50 dark:bg-green-900/10 border-green-200 dark:border-green-800 p-4 flex items-center gap-4">
        <span className="text-2xl">📊</span>
        <div>
          <p className="font-semibold text-green-800 dark:text-green-300">Forecast Bias YTD: -0.3%</p>
          <p className="text-sm text-green-700 dark:text-green-400">Slightly conservative — actual rates tracking 0.3% below forecast. Model performance is within acceptable range.</p>
        </div>
        <span className="ml-auto inline-flex items-center rounded-full bg-green-100 dark:bg-green-900/40 text-green-800 dark:text-green-300 text-xs font-medium px-3 py-1 border border-green-200 dark:border-green-700">
          Good
        </span>
      </div>
    </div>
  );
}
