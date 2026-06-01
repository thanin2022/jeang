'use client';

import React, { useState, useEffect } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  ReferenceLine,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

// ── Types ─────────────────────────────────────────────────────────────────────

type StockHealth = 'Critical' | 'Low' | 'Normal' | 'Excess';

type StockRow = {
  code: string;
  description: string;
  stock: number;
  min: number;
  unit: string;
  daysCover: number;
  nextGR: string;
  health: StockHealth;
};

// ── Data ──────────────────────────────────────────────────────────────────────

const STOCK_ROWS: StockRow[] = [
  // Critical (0 stock)
  { code: '7004KWP886-21', description: 'PCB Main Board AW',        stock: 0,      min: 5000,  unit: 'EA', daysCover: 0,  nextGR: 'May 28', health: 'Critical' },
  { code: '7004KWP886-22', description: 'PCB Sub Board WJ',         stock: 0,      min: 2000,  unit: 'EA', daysCover: 0,  nextGR: 'May 30', health: 'Critical' },
  { code: '7004KWP886-23', description: 'Control Board KA',         stock: 0,      min: 800,   unit: 'EA', daysCover: 0,  nextGR: 'Jun 02', health: 'Critical' },
  { code: '7004KWP886-24', description: 'Power Module 15A',         stock: 0,      min: 1500,  unit: 'EA', daysCover: 0,  nextGR: 'May 29', health: 'Critical' },
  { code: '7004KWP886-25', description: 'Inverter IGBT 600V',       stock: 0,      min: 600,   unit: 'EA', daysCover: 0,  nextGR: 'Jun 03', health: 'Critical' },
  { code: '7004KWP886-26', description: 'Capacitor 450V 1000uF',    stock: 0,      min: 10000, unit: 'EA', daysCover: 0,  nextGR: 'Jun 01', health: 'Critical' },
  { code: '7004KWP886-27', description: 'Hall Sensor IC',           stock: 0,      min: 3000,  unit: 'EA', daysCover: 0,  nextGR: 'Jun 05', health: 'Critical' },
  { code: '7004KWP886-28', description: 'Temperature Sensor NTC',   stock: 0,      min: 5000,  unit: 'EA', daysCover: 0,  nextGR: 'Jun 04', health: 'Critical' },
  // Low stock
  { code: '7009KWP886-29', description: 'Steel Sheet WJ (SS400)',   stock: 25000,  min: 30000, unit: 'KG', daysCover: 3,  nextGR: 'May 8',  health: 'Low' },
  { code: '7004KWP886-31', description: 'Aluminum Coil 3mm',        stock: 18000,  min: 40000, unit: 'KG', daysCover: 2,  nextGR: 'May 12', health: 'Low' },
  { code: '7004KWP886-55', description: 'Motor Winding Wire',       stock: 28000,  min: 50000, unit: 'KG', daysCover: 4,  nextGR: 'May 15', health: 'Low' },
  { code: '7004KWP945-2',  description: 'Copper Wire Cu101',        stock: 12000,  min: 20000, unit: 'KG', daysCover: 5,  nextGR: 'May 10', health: 'Low' },
];

const HEALTH_SUMMARY = [
  { status: 'Normal' as StockHealth,   count: 180, pct: 73.5, color: 'text-green-600',  bg: 'bg-green-50 border-green-200 dark:bg-green-900/20 dark:border-green-800', icon: '🟢', value: '฿180.2M' },
  { status: 'Low' as StockHealth,      count: 42,  pct: 17.1, color: 'text-amber-600',  bg: 'bg-amber-50 border-amber-200 dark:bg-amber-900/20 dark:border-amber-800', icon: '🟡', value: '฿42.6M' },
  { status: 'Critical' as StockHealth, count: 8,   pct: 3.3,  color: 'text-red-600',    bg: 'bg-red-50 border-red-200 dark:bg-red-900/20 dark:border-red-800',          icon: '🔴', value: '฿8.1M' },
  { status: 'Excess' as StockHealth,   count: 15,  pct: 6.1,  color: 'text-blue-600',   bg: 'bg-blue-50 border-blue-200 dark:bg-blue-900/20 dark:border-blue-800',      icon: '🔵', value: '฿14.7M' },
];

// ── Stock-out risk chart data (3 critical materials, 4 weeks) ─────────────────

const RISK_DATA = [
  { week: 'W1', steel: 25000, alum: 18000, copper: 12000 },
  { week: 'W2', steel: 45000, alum: 18000, copper: 12000 },
  { week: 'W3', steel: 25000, alum: 35000, copper: 25000 },
  { week: 'W4', steel: 10000, alum: 20000, copper: 15000 },
];

// ── Helpers ───────────────────────────────────────────────────────────────────

const HEALTH_BADGE: Record<StockHealth, string> = {
  Critical: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300',
  Low:      'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
  Normal:   'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300',
  Excess:   'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300',
};

// ── Main Component ────────────────────────────────────────────────────────────

export function StockStatusPage() {
  const [loading, setLoading] = useState(true);
  const [healthFilter, setHealthFilter] = useState<StockHealth | 'All'>('All');

  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 500);
    return () => clearTimeout(t);
  }, []);

  const filtered = STOCK_ROWS.filter((r) => healthFilter === 'All' || r.health === healthFilter);

  if (loading) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-8 w-64" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28" />)}
        </div>
        <Skeleton className="h-[360px] w-full" />
        <Skeleton className="h-[280px] w-full" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Stock Status</h1>
        <p className="text-sm text-muted-foreground">245 SKUs · Total Value ฿245.6M · As of 2026-05-26</p>
      </div>

      {/* Health Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {HEALTH_SUMMARY.map((h) => (
          <button
            key={h.status}
            onClick={() => setHealthFilter(healthFilter === h.status ? 'All' : h.status)}
            className={cn(
              'rounded-xl border p-4 text-left transition-all hover:shadow-md',
              h.bg,
              healthFilter === h.status ? 'ring-2 ring-primary shadow-md' : ''
            )}
          >
            <div className="flex items-center gap-2 mb-1">
              <span>{h.icon}</span>
              <span className={cn('text-sm font-semibold', h.color)}>{h.status}</span>
            </div>
            <p className="text-2xl font-bold">{h.count}</p>
            <p className="text-xs text-muted-foreground">{h.pct}% of SKUs</p>
            <p className="text-xs font-medium mt-1">{h.value}</p>
          </button>
        ))}
      </div>

      {/* Critical & Low Stock Table */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-medium">
              {healthFilter === 'All' ? 'Critical & Low Stock Items' : `${healthFilter} Stock Items`}
              <span className="ml-2 text-muted-foreground font-normal">({filtered.length} items)</span>
            </CardTitle>
            {healthFilter !== 'All' && (
              <button
                onClick={() => setHealthFilter('All')}
                className="text-xs text-muted-foreground hover:text-foreground underline"
              >
                Clear filter
              </button>
            )}
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/40">
                  <th className="px-4 py-3 text-left font-medium">Material</th>
                  <th className="px-4 py-3 text-left font-medium">Description</th>
                  <th className="px-4 py-3 text-right font-medium">Stock</th>
                  <th className="px-4 py-3 text-right font-medium">Min</th>
                  <th className="px-4 py-3 text-right font-medium">Days Cover</th>
                  <th className="px-4 py-3 text-center font-medium">Next GR</th>
                  <th className="px-4 py-3 text-center font-medium">Status</th>
                  <th className="px-4 py-3 text-center font-medium">Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((row) => (
                  <tr
                    key={row.code}
                    className={cn(
                      'border-b transition-colors hover:bg-muted/20',
                      row.health === 'Critical' && 'bg-red-50/40 dark:bg-red-900/10'
                    )}
                  >
                    <td className="px-4 py-3 font-mono text-xs">{row.code}</td>
                    <td className="px-4 py-3">{row.description}</td>
                    <td className={cn('px-4 py-3 text-right font-mono text-xs font-semibold', row.health === 'Critical' ? 'text-red-600' : 'text-amber-600')}>
                      {row.stock === 0 ? '0' : row.stock.toLocaleString()} {row.unit}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-muted-foreground">
                      {row.min.toLocaleString()} {row.unit}
                    </td>
                    <td className={cn('px-4 py-3 text-right font-semibold', row.daysCover === 0 ? 'text-red-600' : row.daysCover <= 3 ? 'text-amber-600' : '')}>
                      {row.daysCover === 0 ? '⚠ 0' : row.daysCover}
                    </td>
                    <td className="px-4 py-3 text-center text-xs">{row.nextGR}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium', HEALTH_BADGE[row.health])}>
                        {row.health}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      {row.health === 'Critical' ? (
                        <Button
                          size="sm"
                          variant="destructive"
                          className="h-7 px-2 text-xs"
                          onClick={() => alert(`Expedite request sent for ${row.code}`)}
                        >
                          Expedite
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 px-2 text-xs"
                          onClick={() => alert(`Order raised for ${row.code}`)}
                        >
                          Order
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Stock-out Risk Forecast */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">Stock-out Risk Forecast — Top 3 Materials (4 weeks)</CardTitle>
          <p className="text-xs text-muted-foreground">Projected stock vs minimum safety stock level</p>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={RISK_DATA} margin={{ top: 8, right: 20, bottom: 0, left: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="week" tick={{ fontSize: 12 }} />
              <YAxis
                tickFormatter={(v: number) => `${(v / 1000).toFixed(0)}K`}
                tick={{ fontSize: 11 }}
                domain={[0, 55000]}
              />
              <Tooltip formatter={(v: number) => `${v.toLocaleString()} KG`} />
              <Legend />
              <ReferenceLine y={30000} stroke="#ef4444" strokeDasharray="4 4" label={{ value: 'Steel Min (30K)', fill: '#ef4444', fontSize: 10 }} />
              <ReferenceLine y={40000} stroke="#f59e0b" strokeDasharray="4 4" label={{ value: 'Alum Min (40K)', fill: '#f59e0b', fontSize: 10 }} />
              <Bar dataKey="steel"  name="Steel Sheet WJ"     fill="#64748b" radius={[2, 2, 0, 0]} />
              <Bar dataKey="alum"   name="Aluminum Coil 3mm"  fill="#f59e0b" radius={[2, 2, 0, 0]} />
              <Bar dataKey="copper" name="Copper Wire Cu101"  fill="#b45309" radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
