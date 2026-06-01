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
} from 'recharts';
import { X } from 'lucide-react';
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

// ── Data ──────────────────────────────────────────────────────────────────────

type MaterialRow = {
  material: string;
  code: string;
  planKg: number;
  planPrice: number;
  planCost: number;
  actualKg: number;
  actualPrice: number;
  actualCost: number;
  variance: number;
  pct: number;
  fu: 'F' | 'U';
  decomp: string;
};

const MATERIAL_ROWS: MaterialRow[] = [
  {
    material: 'Steel WJ', code: '7009KWP886-29',
    planKg: 20000, planPrice: 35, planCost: 700000,
    actualKg: 21500, actualPrice: 37, actualCost: 795500,
    variance: 95500, pct: 13.6, fu: 'U',
    decomp: 'Price var = (37-35)×21,500 = +฿43,000 (vendor price increase). Usage var = (21,500-20,000)×35 = +฿52,500 (scrap loss). Total = +฿95,500 U',
  },
  {
    material: 'Copper Wire', code: 'CW-2024',
    planKg: 15000, planPrice: 280, planCost: 4200000,
    actualKg: 15800, actualPrice: 295, actualCost: 4661000,
    variance: 461000, pct: 11.0, fu: 'U',
    decomp: 'Price var = (295-280)×15,800 = +฿237,000. Usage var = (15,800-15,000)×280 = +฿224,000. Total = +฿461,000 U',
  },
  {
    material: 'Aluminum Coil', code: 'AL-COIL-55',
    planKg: 12000, planPrice: 55, planCost: 660000,
    actualKg: 12200, actualPrice: 54, actualCost: 658800,
    variance: -1200, pct: -0.2, fu: 'F',
    decomp: 'Price var = (54-55)×12,200 = -฿12,200 (favorable). Usage var = (12,200-12,000)×55 = +฿11,000. Net = -฿1,200 F',
  },
  {
    material: 'PCB Board', code: 'PCB-65-STD',
    planKg: 42000, planPrice: 65, planCost: 2730000,
    actualKg: 41800, actualPrice: 66, actualCost: 2758800,
    variance: 28800, pct: 1.1, fu: 'U',
    decomp: 'Price var = (66-65)×41,800 = +฿41,800. Usage var = (41,800-42,000)×65 = -฿13,000 (favorable). Net = +฿28,800 U',
  },
  {
    material: 'Bearings NSK', code: 'NSK-75-STD',
    planKg: 28000, planPrice: 75, planCost: 2100000,
    actualKg: 27500, actualPrice: 78, actualCost: 2145000,
    variance: 45000, pct: 2.1, fu: 'U',
    decomp: 'Price var = (78-75)×27,500 = +฿82,500 (vendor surcharge). Usage var = (27,500-28,000)×75 = -฿37,500. Net = +฿45,000 U',
  },
];

// Waterfall for Total Cost Bridge
const COST_BRIDGE = [
  { name: 'Plan',     value: 285.2, base: 0,     isTotal: true  },
  { name: 'Material', value: 0.58,  base: 285.2, isTotal: false },
  { name: 'Labor',    value: 0.41,  base: 285.78, isTotal: false },
  { name: 'Overhead', value: 2.50,  base: 286.19, isTotal: false },
  { name: 'Actual',   value: 288.7, base: 0,      isTotal: true  },
];

// ── Material Decomp Modal ─────────────────────────────────────────────────────

function MaterialModal({ row, onClose }: { row: MaterialRow; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-black/40" onClick={onClose} />
      <div className="relative z-50 w-full max-w-lg rounded-xl bg-background p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold">{row.material} — Variance Decomposition</h2>
          <Button variant="ghost" size="icon" onClick={onClose}><X className="h-4 w-4" /></Button>
        </div>
        <div className="grid grid-cols-2 gap-3 mb-4 text-sm">
          <div className="rounded-lg border p-3">
            <p className="text-xs text-muted-foreground">Plan Cost</p>
            <p className="font-semibold">฿{(row.planCost / 1000).toFixed(0)}K ({row.planKg.toLocaleString()} kg @ ฿{row.planPrice})</p>
          </div>
          <div className="rounded-lg border p-3">
            <p className="text-xs text-muted-foreground">Actual Cost</p>
            <p className="font-semibold">฿{(row.actualCost / 1000).toFixed(0)}K ({row.actualKg.toLocaleString()} kg @ ฿{row.actualPrice})</p>
          </div>
        </div>
        <div className={cn('rounded-lg border p-4 text-sm', varianceBackground(row.pct))}>
          <p className="font-medium mb-2">Decomposition</p>
          <p className="text-muted-foreground leading-relaxed">{row.decomp}</p>
        </div>
        <div className={cn('mt-3 rounded-lg border p-3 text-sm font-bold flex justify-between', varianceBackground(row.pct))}>
          <span>Net Variance</span>
          <span className={varianceColor(row.pct)}>
            {row.variance >= 0 ? '+' : ''}฿{(Math.abs(row.variance) / 1000).toFixed(0)}K ({row.fu})
          </span>
        </div>
      </div>
    </div>
  );
}

// ── Main Component ─────────────────────────────────────────────────────────────

export function CostVariancePage() {
  const [loading, setLoading] = useState(true);
  const [selectedMaterial, setSelectedMaterial] = useState<MaterialRow | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 500);
    return () => clearTimeout(t);
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col gap-4 p-6">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-96 rounded-xl" />
      </div>
    );
  }

  const bridgeData = COST_BRIDGE.map((d) => {
    if (d.isTotal) return { name: d.name, base: 0, up: d.value, down: 0, isTotal: true };
    return { name: d.name, base: d.base, up: d.value, down: 0, isTotal: false };
  });

  return (
    <div className="flex flex-col gap-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Cost Variance</h1>
          <p className="text-sm text-muted-foreground">Material, labor, and overhead variance vs. budget</p>
        </div>
        <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-medium text-blue-800 dark:bg-blue-900/30 dark:text-blue-300">
          Jan–Apr 2026 (Actual)
        </span>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="material">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="material">Material</TabsTrigger>
          <TabsTrigger value="labor">Labor</TabsTrigger>
          <TabsTrigger value="overhead">Overhead</TabsTrigger>
          <TabsTrigger value="bridge">Total Bridge</TabsTrigger>
        </TabsList>

        {/* Tab 1: Material */}
        <TabsContent value="material">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Material Cost Variance — Top 5 Materials</CardTitle>
              <p className="text-xs text-muted-foreground">Click a row to view price vs. usage decomposition</p>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="border-b text-xs font-medium uppercase tracking-wider text-muted-foreground">
                      <th className="py-3 text-left">Material</th>
                      <th className="py-3 text-right">Plan KG</th>
                      <th className="py-3 text-right">Plan Price</th>
                      <th className="py-3 text-right">Plan Cost</th>
                      <th className="py-3 text-right">Actual KG</th>
                      <th className="py-3 text-right">Actual Price</th>
                      <th className="py-3 text-right">Actual Cost</th>
                      <th className="py-3 text-right">Variance</th>
                      <th className="py-3 text-right">%</th>
                      <th className="py-3 text-center">F/U</th>
                    </tr>
                  </thead>
                  <tbody>
                    {MATERIAL_ROWS.map((r) => (
                      <tr
                        key={r.code}
                        className={cn('cursor-pointer border-b transition-colors hover:bg-muted/50', varianceBackground(r.fu === 'U' ? r.pct : -r.pct))}
                        onClick={() => setSelectedMaterial(r)}
                      >
                        <td className="py-3">
                          <div className="font-medium">{r.material}</div>
                          <div className="text-xs text-muted-foreground">{r.code}</div>
                        </td>
                        <td className="py-3 text-right">{r.planKg.toLocaleString()}</td>
                        <td className="py-3 text-right">฿{r.planPrice}</td>
                        <td className="py-3 text-right">฿{(r.planCost / 1000).toFixed(0)}K</td>
                        <td className="py-3 text-right">{r.actualKg.toLocaleString()}</td>
                        <td className="py-3 text-right">฿{r.actualPrice}</td>
                        <td className="py-3 text-right">฿{(r.actualCost / 1000).toFixed(0)}K</td>
                        <td className={cn('py-3 text-right font-semibold', varianceColor(r.fu === 'U' ? r.pct : -r.pct))}>
                          {r.variance >= 0 ? '+' : ''}฿{(Math.abs(r.variance) / 1000).toFixed(0)}K
                        </td>
                        <td className={cn('py-3 text-right font-semibold', varianceColor(r.fu === 'U' ? r.pct : -r.pct))}>
                          {r.variance >= 0 ? '+' : ''}{r.pct.toFixed(1)}%
                        </td>
                        <td className={cn('py-3 text-center font-bold', r.fu === 'F' ? 'text-green-600' : 'text-red-600')}>
                          {r.fu}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 2: Labor */}
        <TabsContent value="labor">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Labor Cost Variance</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="border-b text-xs font-medium uppercase tracking-wider text-muted-foreground">
                      <th className="py-3 text-left">Item</th>
                      <th className="py-3 text-right">Plan</th>
                      <th className="py-3 text-right">Actual</th>
                      <th className="py-3 text-right">Variance</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b">
                      <td className="py-3 font-medium">Hours</td>
                      <td className="py-3 text-right">65,000</td>
                      <td className="py-3 text-right">67,200</td>
                      <td className={cn('py-3 text-right font-semibold', varianceColor(3.4))}>+2,200 (Inefficient)</td>
                    </tr>
                    <tr className="border-b">
                      <td className="py-3 font-medium">Rate (฿/hr)</td>
                      <td className="py-3 text-right">฿125</td>
                      <td className="py-3 text-right">฿127</td>
                      <td className={cn('py-3 text-right font-semibold', varianceColor(1.6))}>+฿2 (Unfavorable)</td>
                    </tr>
                    <tr className="border-b bg-muted/30 font-semibold">
                      <td className="py-3">Total DL Cost</td>
                      <td className="py-3 text-right">฿8.125M</td>
                      <td className="py-3 text-right">฿8.534M</td>
                      <td className={cn('py-3 text-right', varianceColor(5))}>+฿409K (+5.0%) 🟡</td>
                    </tr>
                    <tr className="border-b">
                      <td className="py-3">Rate Variance</td>
                      <td className="py-3 text-right" colSpan={2}>
                        <span className="text-xs text-muted-foreground">(฿127-฿125) × 67,200 hrs</span>
                      </td>
                      <td className={cn('py-3 text-right font-semibold', varianceColor(1))}>+฿134,400 (U)</td>
                    </tr>
                    <tr className="border-b">
                      <td className="py-3">Efficiency Variance</td>
                      <td className="py-3 text-right" colSpan={2}>
                        <span className="text-xs text-muted-foreground">(67,200-65,000) × ฿125/hr</span>
                      </td>
                      <td className={cn('py-3 text-right font-semibold', varianceColor(3.4))}>+฿275,000 (U)</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div className="rounded-lg bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 p-4 text-sm">
                <p className="font-medium text-amber-700 dark:text-amber-400">Root Cause Analysis</p>
                <p className="text-amber-600 dark:text-amber-300 mt-1">Rate variance driven by Q1 wage adjustment (+฿2/hr effective Jan 2026). Efficiency variance from overtime on Line 2 (AW shortfall recovery attempt).</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 3: Overhead */}
        <TabsContent value="overhead">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Overhead Cost Variance</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="border-b text-xs font-medium uppercase tracking-wider text-muted-foreground">
                      <th className="py-3 text-left">Item</th>
                      <th className="py-3 text-right">Plan</th>
                      <th className="py-3 text-right">Actual</th>
                      <th className="py-3 text-right">Variance</th>
                      <th className="py-3 text-right">%</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      { item: 'IDL (Indirect Labor)', plan: 14.3, actual: 14.8, variance: 0.5, pct: 3.5 },
                      { item: 'Energy', plan: 18.0, actual: 19.6, variance: 1.6, pct: 8.9, note: 'Contract KKC150109 ฿1.6M/mo + production volume +8%' },
                      { item: 'Depreciation', plan: 18.0, actual: 18.0, variance: 0.0, pct: 0.0 },
                      { item: 'Other', plan: 8.5, actual: 8.9, variance: 0.4, pct: 4.7 },
                    ].map((r) => (
                      <tr key={r.item} className={cn('border-b', varianceBackground(r.pct))}>
                        <td className="py-3">
                          <div className="font-medium">{r.item}</div>
                          {r.note && <div className="text-xs text-muted-foreground">{r.note}</div>}
                        </td>
                        <td className="py-3 text-right">฿{r.plan.toFixed(1)}M</td>
                        <td className="py-3 text-right">฿{r.actual.toFixed(1)}M</td>
                        <td className={cn('py-3 text-right font-semibold', varianceColor(r.pct))}>
                          {r.variance >= 0 ? '+' : ''}฿{r.variance.toFixed(1)}M
                        </td>
                        <td className={cn('py-3 text-right font-semibold', varianceColor(r.pct))}>
                          {r.variance >= 0 ? '+' : ''}{r.pct.toFixed(1)}%
                        </td>
                      </tr>
                    ))}
                    <tr className="border-b bg-muted/30 font-bold">
                      <td className="py-3">Total Overhead</td>
                      <td className="py-3 text-right">฿58.8M</td>
                      <td className="py-3 text-right">฿61.3M</td>
                      <td className={cn('py-3 text-right', varianceColor(4.3))}>+฿2.5M</td>
                      <td className={cn('py-3 text-right', varianceColor(4.3))}>+4.3% 🟡</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 4: Bridge */}
        <TabsContent value="bridge">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Total Cost Bridge — Plan to Actual (฿M)</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="mb-4 grid grid-cols-3 gap-3 text-sm">
                <div className="rounded-lg border p-3 text-center">
                  <p className="text-xs text-muted-foreground">Plan Total</p>
                  <p className="text-xl font-bold">฿285.2M</p>
                </div>
                <div className="rounded-lg border p-3 text-center bg-amber-50 dark:bg-amber-950/20">
                  <p className="text-xs text-muted-foreground">Variance</p>
                  <p className={cn('text-xl font-bold', varianceColor(1.2))}>+฿3.5M</p>
                  <p className={cn('text-xs font-medium', varianceColor(1.2))}>+1.2% 🟢</p>
                </div>
                <div className="rounded-lg border p-3 text-center">
                  <p className="text-xs text-muted-foreground">Actual Total</p>
                  <p className="text-xl font-bold">฿288.7M</p>
                </div>
              </div>
              <ResponsiveContainer width="100%" height={260}>
                <ComposedChart data={bridgeData} margin={{ top: 10, right: 20, left: 20, bottom: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis domain={[283, 292]} tickFormatter={(v) => `฿${v}M`} tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v: number) => `฿${v.toFixed(2)}M`} />
                  <Bar dataKey="base" stackId="a" fill="transparent" />
                  <Bar dataKey="up" stackId="a">
                    {bridgeData.map((d, i) => (
                      <Cell key={i} fill={d.isTotal ? '#1e3a5f' : '#f59e0b'} />
                    ))}
                  </Bar>
                </ComposedChart>
              </ResponsiveContainer>
              <div className="mt-4 space-y-2 text-sm">
                <div className="flex justify-between border-b pb-2">
                  <span className="text-muted-foreground">Material Variance</span>
                  <span className={varianceColor(0.2)}>+฿0.58M (+0.2%)</span>
                </div>
                <div className="flex justify-between border-b pb-2">
                  <span className="text-muted-foreground">Labor Variance</span>
                  <span className={varianceColor(5)}>+฿0.41M (+5.0%)</span>
                </div>
                <div className="flex justify-between border-b pb-2">
                  <span className="text-muted-foreground">Overhead Variance</span>
                  <span className={varianceColor(4.3)}>+฿2.50M (+4.3%)</span>
                </div>
                <div className="flex justify-between font-bold">
                  <span>Total Cost Variance</span>
                  <span className={varianceColor(1.2)}>+฿3.49M (+1.2%) 🟢</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Material Decomposition Modal */}
      {selectedMaterial && (
        <MaterialModal row={selectedMaterial} onClose={() => setSelectedMaterial(null)} />
      )}
    </div>
  );
}
