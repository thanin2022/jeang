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
  Cell,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

// ── Constants ─────────────────────────────────────────────────────────────────

const BASE_FX = 32.5;

// USD long sources
const USD_SOURCES = [
  { name: 'AW family export', value: 24.5 },
  { name: 'WJ export',        value: 8.2  },
  { name: 'KA export',        value: 4.1  },
  { name: 'CDU export',       value: 3.8  },
  { name: 'Others',           value: 1.9  },
];

// USD hedging
const USD_HEDGING = [
  { name: 'Forward contracts',                value: 15.0, type: 'hedge' },
  { name: 'Natural hedge (NSK/Furukawa imp)', value: 10.5, type: 'hedge' },
  { name: 'Net unhedged',                     value: 17.0, type: 'open'  },
];

// Sensitivity scenarios
const SCENARIOS = [
  { label: 'Bear',   rate: 31.0, usdPnL: -25.5, totalPnL: -32.1 },
  { label: 'Base',   rate: 32.5, usdPnL:   0,   totalPnL:   0   },
  { label: 'Bull',   rate: 34.1, usdPnL:  27.2, totalPnL:  34.0 },
];

// ── Helpers ───────────────────────────────────────────────────────────────────

function fmt(v: number, decimals = 1): string {
  return v.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

function fmtM(v: number): string {
  return `฿${fmt(Math.abs(v), 1)}M`;
}

// ── Currency Hero Card ────────────────────────────────────────────────────────

type CurrencyCardProps = {
  currency: string;
  flag: string;
  type: 'long' | 'short';
  total: string;
  totalLabel: string;
  hedged: string;
  unhedged: string;
  unhedgedPct: number;
  thbEquiv: string;
  rate: number;
  riskLevel: 'amber' | 'red' | 'green';
};

function CurrencyCard({ currency, flag, type, total, totalLabel, hedged, unhedged, unhedgedPct, thbEquiv, rate, riskLevel }: CurrencyCardProps) {
  const riskColors = {
    green: 'text-green-600 bg-green-50 border-green-200 dark:bg-green-900/20 dark:border-green-800',
    amber: 'text-amber-600 bg-amber-50 border-amber-200 dark:bg-amber-900/20 dark:border-amber-800',
    red:   'text-red-600 bg-red-50 border-red-200 dark:bg-red-900/20 dark:border-red-800',
  };
  const riskBg = {
    green: 'bg-green-50 dark:bg-green-900/10',
    amber: 'bg-amber-50 dark:bg-amber-900/10',
    red:   'bg-red-50 dark:bg-red-900/10',
  };

  return (
    <div className={cn('rounded-xl border p-5', riskBg[riskLevel])}>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="text-xl">{flag}</span>
          <span className="text-lg font-bold">{currency}</span>
        </div>
        <span className={cn('text-xs font-semibold rounded-full px-2.5 py-1 border', riskColors[riskLevel])}>
          {unhedgedPct}% unhedged
        </span>
      </div>

      <div className="space-y-2 text-sm">
        <div className="flex justify-between">
          <span className="text-muted-foreground">{type === 'long' ? 'Long (Receivable)' : 'Short (Payable)'}</span>
          <span className="font-semibold">{total}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Hedged</span>
          <span className="text-green-700 dark:text-green-400 font-medium">{hedged}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Unhedged</span>
          <span className={cn('font-semibold', riskLevel === 'red' ? 'text-red-600' : 'text-amber-600')}>{unhedged}</span>
        </div>
        <div className="border-t pt-2 flex justify-between">
          <span className="text-muted-foreground">At rate {rate.toFixed(2)}</span>
          <span className="font-bold">{thbEquiv}</span>
        </div>
      </div>

      {/* Hedge ratio bar */}
      <div className="mt-3">
        <div className="h-2 rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden">
          <div
            className="h-full rounded-full bg-green-500"
            style={{ width: `${100 - unhedgedPct}%` }}
          />
        </div>
        <div className="flex justify-between text-xs mt-1 text-muted-foreground">
          <span>Hedged {100 - unhedgedPct}%</span>
          <span>Open {unhedgedPct}%</span>
        </div>
      </div>
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────

export function FxExposurePage() {
  const [loading, setLoading] = useState(true);
  const [fxRate, setFxRate] = useState(32.5);

  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 500);
    return () => clearTimeout(t);
  }, []);

  // Sensitivity calculation
  const usdUnhedged = 17_000_000;
  const eurUnhedged = 2_700_000;
  const cnyUnhedged = 25_000_000;

  const usdBase = usdUnhedged * BASE_FX;
  const usdCurrent = usdUnhedged * fxRate;
  const usdPnL = (usdCurrent - usdBase) / 1e6;

  const eurBase = eurUnhedged * 37.82;
  const eurCurrent = eurUnhedged * (fxRate * 1.163);
  const eurPnL = (eurCurrent - eurBase) / 1e6;

  const cnyBase = cnyUnhedged * 4.46;
  const cnyCurrent = cnyUnhedged * (fxRate * 0.137);
  const cnyPnL = (cnyCurrent - cnyBase) / 1e6;

  if (loading) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-8 w-64" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-48" />)}
        </div>
        <Skeleton className="h-[340px] w-full" />
        <Skeleton className="h-[280px] w-full" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">FX Exposure Dashboard</h1>
        <p className="text-sm text-muted-foreground">Open currency exposure and hedging position — May 2026</p>
      </div>

      {/* Hero currency cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <CurrencyCard
          currency="USD" flag="🇺🇸" type="long"
          total="$42,500,000" totalLabel="Export sales"
          hedged="$25,500,000" unhedged="$17,000,000"
          unhedgedPct={40} thbEquiv="฿552.5M" rate={32.50} riskLevel="amber"
        />
        <CurrencyCard
          currency="EUR" flag="🇪🇺" type="long"
          total="€8,200,000" totalLabel="Export sales"
          hedged="€5,500,000" unhedged="€2,700,000"
          unhedgedPct={33} thbEquiv="฿102.1M" rate={37.82} riskLevel="amber"
        />
        <CurrencyCard
          currency="CNY" flag="🇨🇳" type="short"
          total="¥45,000,000" totalLabel="Import payables"
          hedged="¥20,000,000" unhedged="¥25,000,000"
          unhedgedPct={56} thbEquiv="฿111.5M" rate={4.46} riskLevel="red"
        />
      </div>

      {/* USD Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">USD Long — Export Sources</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={USD_SOURCES} layout="vertical" margin={{ top: 4, right: 40, bottom: 4, left: 140 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                <XAxis type="number" tickFormatter={(v: number) => `$${v}M`} tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={130} />
                <Tooltip formatter={(v: number) => [`$${v}M`, 'Export']} />
                <Bar dataKey="value" name="Export ($M)" radius={[0, 4, 4, 0]}>
                  {USD_SOURCES.map((_, i) => (
                    <Cell key={i} fill={['#3b82f6', '#60a5fa', '#93c5fd', '#bfdbfe', '#dbeafe'][i]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">USD Hedging Position</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={USD_HEDGING} layout="vertical" margin={{ top: 4, right: 40, bottom: 4, left: 200 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                <XAxis type="number" tickFormatter={(v: number) => `$${v}M`} tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={190} />
                <Tooltip formatter={(v: number) => [`$${v}M`, 'Amount']} />
                <Bar dataKey="value" name="Amount ($M)" radius={[0, 4, 4, 0]}>
                  {USD_HEDGING.map((item) => (
                    <Cell key={item.name} fill={item.type === 'open' ? '#f59e0b' : '#22c55e'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
            <p className="text-xs text-muted-foreground mt-2 text-center">Green = hedged · Amber = open/unhedged</p>
          </CardContent>
        </Card>
      </div>

      {/* Sensitivity Analysis */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">FX Sensitivity Analysis</CardTitle>
          <p className="text-xs text-muted-foreground">Drag the slider to simulate FX rate scenarios</p>
        </CardHeader>
        <CardContent className="space-y-5">
          {/* Slider */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">USD/THB Rate:</span>
              <span className="font-bold text-lg">{fxRate.toFixed(1)}</span>
            </div>
            <input
              type="range"
              min={30.0}
              max={36.0}
              step={0.1}
              value={fxRate}
              onChange={(e) => setFxRate(parseFloat(e.target.value))}
              className="w-full h-2 accent-primary cursor-pointer"
            />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>30.0 (Weak THB)</span>
              <span>Base: 32.5</span>
              <span>36.0 (Strong THB)</span>
            </div>
          </div>

          {/* Live sensitivity table */}
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/40">
                  <th className="px-4 py-2 text-left font-medium">Currency</th>
                  <th className="px-4 py-2 text-right font-medium">Unhedged</th>
                  <th className="px-4 py-2 text-right font-medium">FX Rate</th>
                  <th className="px-4 py-2 text-right font-medium">THB Value</th>
                  <th className="px-4 py-2 text-right font-medium">P&L vs Base</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b">
                  <td className="px-4 py-2">🇺🇸 USD</td>
                  <td className="px-4 py-2 text-right font-mono">$17,000,000</td>
                  <td className="px-4 py-2 text-right font-mono">{fxRate.toFixed(2)}</td>
                  <td className="px-4 py-2 text-right font-mono">฿{(usdUnhedged * fxRate / 1e6).toFixed(1)}M</td>
                  <td className={cn('px-4 py-2 text-right font-mono font-semibold', usdPnL >= 0 ? 'text-green-600' : 'text-red-600')}>
                    {usdPnL >= 0 ? '+' : ''}฿{fmt(usdPnL)}M
                  </td>
                </tr>
                <tr className="border-b">
                  <td className="px-4 py-2">🇪🇺 EUR</td>
                  <td className="px-4 py-2 text-right font-mono">€2,700,000</td>
                  <td className="px-4 py-2 text-right font-mono">{(fxRate * 1.163).toFixed(2)}</td>
                  <td className="px-4 py-2 text-right font-mono">฿{(eurCurrent / 1e6).toFixed(1)}M</td>
                  <td className={cn('px-4 py-2 text-right font-mono font-semibold', eurPnL >= 0 ? 'text-green-600' : 'text-red-600')}>
                    {eurPnL >= 0 ? '+' : ''}฿{fmt(eurPnL)}M
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2">🇨🇳 CNY</td>
                  <td className="px-4 py-2 text-right font-mono">¥25,000,000</td>
                  <td className="px-4 py-2 text-right font-mono">{(fxRate * 0.137).toFixed(3)}</td>
                  <td className="px-4 py-2 text-right font-mono">฿{(cnyCurrent / 1e6).toFixed(1)}M</td>
                  <td className={cn('px-4 py-2 text-right font-mono font-semibold', cnyPnL >= 0 ? 'text-green-600' : 'text-red-600')}>
                    {cnyPnL >= 0 ? '+' : ''}฿{fmt(cnyPnL)}M
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Pre-computed scenarios */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">Pre-computed Scenarios</p>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/40">
                    <th className="px-4 py-2 text-left font-medium">Scenario</th>
                    <th className="px-4 py-2 text-right font-medium">FX Rate</th>
                    <th className="px-4 py-2 text-right font-medium">USD P&L (THB)</th>
                    <th className="px-4 py-2 text-right font-medium">Total P&L Impact</th>
                  </tr>
                </thead>
                <tbody>
                  {SCENARIOS.map((s) => (
                    <tr key={s.label} className={cn('border-b', s.label === 'Base' && 'bg-muted/20')}>
                      <td className="px-4 py-2 font-medium">
                        {s.label === 'Bear' ? '🐻' : s.label === 'Bull' ? '🐂' : '📊'} {s.label}
                      </td>
                      <td className="px-4 py-2 text-right font-mono">{s.rate.toFixed(1)}</td>
                      <td className={cn('px-4 py-2 text-right font-mono font-semibold', s.usdPnL > 0 ? 'text-green-600' : s.usdPnL < 0 ? 'text-red-600' : 'text-muted-foreground')}>
                        {s.usdPnL === 0 ? '฿0' : `${s.usdPnL > 0 ? '+' : ''}฿${fmt(s.usdPnL)}M`}
                      </td>
                      <td className={cn('px-4 py-2 text-right font-mono font-semibold', s.totalPnL > 0 ? 'text-green-600' : s.totalPnL < 0 ? 'text-red-600' : 'text-muted-foreground')}>
                        {s.totalPnL === 0 ? '฿0 (neutral)' : `${s.totalPnL > 0 ? '+' : ''}฿${fmt(s.totalPnL)}M`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
