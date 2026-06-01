'use client';

import React, { useState, useEffect } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  Legend,
} from 'recharts';
import { AlertTriangle, X } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

// ── Constants ────────────────────────────────────────────────────────────────

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

const MAX_CAPACITY = 70_000;

// Monthly total units
const MONTHLY_UNITS = [54000, 57000, 64400, 64200, 59600, 60400, 58900, 61800, 62700, 65600, 66900, 63300];

const DOMESTIC_PCT = 0.45;
const EXPORT_PCT   = 0.55;

// Production lines
const PROD_LINES = [
  {
    id: 'L1',
    name: 'Line 1 — WJ/CDU',
    utilization: 85,
    color: 'amber' as const,
    dailyOutput: 220,
    operators: 45,
    shifts: '2-shift (06:00-22:00)',
    notes: 'WJ Series + CDU production; changeover 2hr between models',
  },
  {
    id: 'L2',
    name: 'Line 2 — AW',
    utilization: 92,
    color: 'red' as const,
    dailyOutput: 1_850,
    operators: 120,
    shifts: '3-shift (24hr)',
    notes: 'AW scroll compressors; BOTTLENECK — at 92% capacity utilization',
  },
  {
    id: 'L3',
    name: 'Line 3 — CQ/CKV',
    utilization: 68,
    color: 'green' as const,
    dailyOutput: 280,
    operators: 35,
    shifts: '2-shift (06:00-22:00)',
    notes: 'VSD screw + oil-free scroll; has spare capacity for overflow',
  },
  {
    id: 'L4',
    name: 'Line 4 — Other',
    utilization: 72,
    color: 'green' as const,
    dailyOutput: 310,
    operators: 40,
    shifts: '2-shift (06:00-22:00)',
    notes: 'CA/BA/CB compressors + MTO orders; flexible scheduling',
  },
];

// Manpower plan
const MANPOWER = MONTHS.map((_, i) => ({
  required: i < 4 ? 320 : 340,
  available: 320,
  gap: i < 4 ? 0 : -20,
}));

// ── Helpers ──────────────────────────────────────────────────────────────────

function fmtUnits(n: number): string {
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toLocaleString();
}

function utilColor(pct: number): string {
  if (pct >= 90) return 'bg-red-500';
  if (pct >= 80) return 'bg-amber-400';
  return 'bg-green-500';
}

function utilTextColor(pct: number): string {
  if (pct >= 90) return 'text-red-600';
  if (pct >= 80) return 'text-amber-600';
  return 'text-green-600';
}

// ── Line Detail Modal ─────────────────────────────────────────────────────────

type LineInfo = typeof PROD_LINES[number];

function LineModal({ line, onClose }: { line: LineInfo; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-background rounded-xl border shadow-xl w-full max-w-md p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold">{line.name}</h3>
          <button type="button" onClick={onClose}><X className="h-4 w-4" /></button>
        </div>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg bg-muted/40 p-3 text-center">
              <div className="text-xs text-muted-foreground">Daily Output</div>
              <div className="text-xl font-bold">{line.dailyOutput.toLocaleString()}</div>
              <div className="text-xs text-muted-foreground">units/day</div>
            </div>
            <div className="rounded-lg bg-muted/40 p-3 text-center">
              <div className="text-xs text-muted-foreground">Operators</div>
              <div className="text-xl font-bold">{line.operators}</div>
              <div className="text-xs text-muted-foreground">headcount</div>
            </div>
          </div>
          <div className="rounded-lg bg-muted/40 p-3">
            <div className="text-xs text-muted-foreground mb-1">Shift Schedule</div>
            <div className="text-sm font-medium">{line.shifts}</div>
          </div>
          <div className="rounded-lg bg-muted/40 p-3">
            <div className="text-xs text-muted-foreground mb-1">Utilization</div>
            <div className="flex items-center gap-2">
              <div className="flex-1 bg-muted rounded-full h-2">
                <div
                  className={cn('h-2 rounded-full transition-all', utilColor(line.utilization))}
                  style={{ width: `${line.utilization}%` }}
                />
              </div>
              <span className={cn('text-sm font-bold', utilTextColor(line.utilization))}>
                {line.utilization}%
              </span>
            </div>
          </div>
          <div className="rounded-lg bg-muted/40 p-3">
            <div className="text-xs text-muted-foreground mb-1">Notes</div>
            <div className="text-sm">{line.notes}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Chart tooltip ─────────────────────────────────────────────────────────────

function CapacityTooltip({ active, payload, label }: {
  active?: boolean;
  payload?: Array<{ value: number; name: string; color: string }>;
  label?: string;
}) {
  if (!active || !payload) return null;
  const total = payload.reduce((s, p) => s + p.value, 0);
  const utilPct = ((total / MAX_CAPACITY) * 100).toFixed(1);
  return (
    <div className="bg-background border rounded-lg shadow-lg p-3 text-xs">
      <div className="font-semibold mb-1">{label}</div>
      {payload.map((p) => (
        <div key={p.name} className="flex justify-between gap-4">
          <span style={{ color: p.color }}>{p.name}</span>
          <span>{fmtUnits(p.value)}</span>
        </div>
      ))}
      <div className="border-t mt-1 pt-1 flex justify-between font-semibold">
        <span>Total</span>
        <span>{fmtUnits(total)} ({utilPct}%)</span>
      </div>
    </div>
  );
}

// ── Main Component ─────────────────────────────────────────────────────────────

export function CapacityPage() {
  const [loading, setLoading] = useState(true);
  const [selectedLine, setSelectedLine] = useState<LineInfo | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 500);
    return () => clearTimeout(t);
  }, []);

  const chartData = MONTHS.map((month, i) => ({
    month,
    Domestic: Math.round(MONTHLY_UNITS[i] * DOMESTIC_PCT),
    Export:   Math.round(MONTHLY_UNITS[i] * EXPORT_PCT),
  }));

  const avgUtil = Math.round(
    (MONTHLY_UNITS.reduce((s, u) => s + u, 0) / 12 / MAX_CAPACITY) * 100
  );
  const minUtil = Math.round((Math.min(...MONTHLY_UNITS) / MAX_CAPACITY) * 100);
  const maxUtil = Math.round((Math.max(...MONTHLY_UNITS) / MAX_CAPACITY) * 100);
  const peakIdx = MONTHLY_UNITS.indexOf(Math.max(...MONTHLY_UNITS));

  const hasGaps = MANPOWER.some((m) => m.gap < 0);

  if (loading) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-8 w-56" />
        <div className="grid grid-cols-3 gap-4">
          {[1,2,3].map((i) => <Skeleton key={i} className="h-24 rounded-xl" />)}
        </div>
        <Skeleton className="h-72 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Capacity Planning 2026</h1>
        <p className="text-sm text-muted-foreground">Production line utilization and bottleneck analysis</p>
      </div>

      {/* Header KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-1 pt-4 px-4">
            <CardTitle className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Max Capacity</CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <div className="text-2xl font-bold">{fmtUnits(MAX_CAPACITY)}</div>
            <div className="text-xs text-muted-foreground">units / month</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-1 pt-4 px-4">
            <CardTitle className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Avg Utilization</CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <div className="text-2xl font-bold">{avgUtil}%</div>
            <div className="text-xs text-muted-foreground">range {minUtil}–{maxUtil}%</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-1 pt-4 px-4">
            <CardTitle className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Peak Month</CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <div className="text-2xl font-bold">{MONTHS[peakIdx]}</div>
            <div className="text-xs text-muted-foreground">{maxUtil}% — Line 2</div>
          </CardContent>
        </Card>
      </div>

      {/* Main Chart */}
      <div className="rounded-lg border bg-card p-4">
        <div className="text-sm font-medium mb-3">Monthly Production Volume vs. Capacity Ceiling</div>
        <ResponsiveContainer width="100%" height={280}>
          <AreaChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="colorDomestic" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor="#0e3d7a" stopOpacity={0.7} />
                <stop offset="95%" stopColor="#0e3d7a" stopOpacity={0.1} />
              </linearGradient>
              <linearGradient id="colorExport" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor="#0ea5e9" stopOpacity={0.7} />
                <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0.1} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="month" tick={{ fontSize: 11 }} />
            <YAxis
              tickFormatter={(v: number) => fmtUnits(v)}
              tick={{ fontSize: 10 }}
              width={52}
              domain={[0, MAX_CAPACITY + 5000]}
            />
            <Tooltip content={<CapacityTooltip />} />
            <Legend iconSize={10} wrapperStyle={{ fontSize: 11 }} />
            <ReferenceLine
              y={MAX_CAPACITY}
              stroke="#ef4444"
              strokeDasharray="6 3"
              label={{ value: 'Max Capacity 70K', position: 'insideTopRight', fontSize: 10, fill: '#ef4444' }}
            />
            <Area
              type="monotone"
              dataKey="Domestic"
              stackId="1"
              stroke="#0e3d7a"
              fill="url(#colorDomestic)"
              strokeWidth={2}
            />
            <Area
              type="monotone"
              dataKey="Export"
              stackId="1"
              stroke="#0ea5e9"
              fill="url(#colorExport)"
              strokeWidth={2}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Production Lines + Manpower */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Production Lines */}
        <div className="flex flex-col gap-3">
          <div className="text-sm font-semibold">By Production Line</div>
          {PROD_LINES.map((line) => (
            <button
              key={line.id}
              type="button"
              onClick={() => setSelectedLine(line)}
              className="w-full text-left rounded-lg border bg-card p-4 hover:bg-muted/30 transition-colors"
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-sm">{line.name}</span>
                  {line.utilization >= 90 && (
                    <AlertTriangle className="h-3.5 w-3.5 text-red-500" />
                  )}
                </div>
                <span className={cn('text-sm font-bold', utilTextColor(line.utilization))}>
                  {line.utilization}%
                </span>
              </div>
              <div className="w-full bg-muted rounded-full h-2">
                <div
                  className={cn('h-2 rounded-full transition-all', utilColor(line.utilization))}
                  style={{ width: `${line.utilization}%` }}
                />
              </div>
              {line.utilization >= 90 && (
                <div className="text-xs text-red-500 mt-1.5 font-medium">Bottleneck — consider overtime or outsource</div>
              )}
            </button>
          ))}
        </div>

        {/* Manpower Plan */}
        <div className="flex flex-col gap-3">
          <div className="text-sm font-semibold">Manpower Plan</div>
          <div className="rounded-lg border bg-card overflow-hidden">
            <table className="w-full text-xs border-collapse">
              <thead className="border-b bg-muted/40">
                <tr>
                  <th className="text-left py-2 px-3 font-medium text-muted-foreground">Month</th>
                  <th className="text-right py-2 px-2 font-medium text-muted-foreground">Required</th>
                  <th className="text-right py-2 px-2 font-medium text-muted-foreground">Available</th>
                  <th className="text-right py-2 px-2 font-medium text-muted-foreground">Gap</th>
                  <th className="text-left py-2 px-2 font-medium text-muted-foreground">Action</th>
                </tr>
              </thead>
              <tbody>
                {MONTHS.map((month, i) => {
                  const mp = MANPOWER[i];
                  return (
                    <tr key={month} className={cn('border-b hover:bg-muted/20', mp.gap < 0 && 'bg-red-50/40')}>
                      <td className="py-1.5 px-3 font-medium">{month}</td>
                      <td className={cn('py-1.5 px-2 text-right', mp.required > 320 && 'text-amber-600 font-medium')}>
                        {mp.required}
                      </td>
                      <td className="py-1.5 px-2 text-right">{mp.available}</td>
                      <td className={cn('py-1.5 px-2 text-right font-medium', mp.gap < 0 ? 'text-red-600' : 'text-green-600')}>
                        {mp.gap === 0 ? '—' : mp.gap}
                      </td>
                      <td className="py-1.5 px-2 text-left text-xs">
                        {month === 'May' ? (
                          <span className="text-red-600 font-medium">Hire +20 by Apr 30</span>
                        ) : mp.gap < 0 ? (
                          <span className="text-amber-600">Hire gap</span>
                        ) : (
                          <span className="text-muted-foreground">on plan</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Warning Panel */}
      {hasGaps && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 space-y-2">
          <div className="flex items-center gap-2 text-amber-800 font-semibold text-sm">
            <AlertTriangle className="h-4 w-4" />
            Capacity Warnings
          </div>
          <ul className="space-y-1.5 text-sm text-amber-700">
            <li className="flex items-start gap-2">
              <span className="mt-0.5 text-red-500 font-bold">!</span>
              <span>
                <strong>Line 2 AW:</strong> 92% utilization in Mar–Apr — consider overtime scheduling or outsource overflow to contract manufacturer
              </span>
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-0.5 text-red-500 font-bold">!</span>
              <span>
                <strong>Manpower gap:</strong> 20 DL workers needed from May 2026 — initiate hiring by April 30 to avoid production delay
              </span>
            </li>
          </ul>
        </div>
      )}

      {/* Line Detail Modal */}
      {selectedLine && (
        <LineModal line={selectedLine} onClose={() => setSelectedLine(null)} />
      )}
    </div>
  );
}
