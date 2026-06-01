'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useLocale } from 'next-intl';
import {
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  BarChart,
  RadialBarChart,
  RadialBar,
  Legend,
} from 'recharts';
import {
  TrendingUp,
  TrendingDown,
  Factory,
  BarChart3,
  DollarSign,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  AlertCircle,
  CheckCircle2,
  ExternalLink,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';

// ── Number Formatting ─────────────────────────────────────────────────────────

function formatTHB(value: number): string {
  if (value >= 1_000_000_000) {
    return `฿${(value / 1_000_000_000).toFixed(2)}B`;
  }
  if (value >= 1_000_000) {
    return `฿${(value / 1_000_000).toFixed(2)}M`;
  }
  return `฿${value.toLocaleString()}`;
}

function formatUSD(value: number): string {
  if (value >= 1_000_000) {
    return `$${(value / 1_000_000).toFixed(1)}M`;
  }
  if (value >= 1_000) {
    return `$${(value / 1_000).toFixed(0)}K`;
  }
  return `$${value.toLocaleString()}`;
}

function formatM(value: number): string {
  return `฿${(value / 1_000_000).toFixed(0)}M`;
}

// ── Static Data ───────────────────────────────────────────────────────────────

type Period = 'ytd' | 'q1' | 'q2' | 'last3m' | 'last6m' | 'fullyear';

// Cashflow waterfall data — Jan–Dec 2026
// Opening balance: 7,480M
// Jan–Apr actual: inflow ~270M, outflow ~255M
// May–Dec forecast: inflow ~290M, outflow ~268M
const CASHFLOW_DATA = [
  { month: 'Jan', inflow: 270, outflow: 255, type: 'actual' },
  { month: 'Feb', inflow: 271, outflow: 256, type: 'actual' },
  { month: 'Mar', inflow: 272, outflow: 255, type: 'actual' },
  { month: 'Apr', inflow: 269, outflow: 254, type: 'actual' },
  { month: 'May', inflow: 290, outflow: 268, type: 'forecast' },
  { month: 'Jun', inflow: 291, outflow: 269, type: 'forecast' },
  { month: 'Jul', inflow: 289, outflow: 267, type: 'forecast' },
  { month: 'Aug', inflow: 290, outflow: 268, type: 'forecast' },
  { month: 'Sep', inflow: 291, outflow: 269, type: 'forecast' },
  { month: 'Oct', inflow: 292, outflow: 270, type: 'forecast' },
  { month: 'Nov', inflow: 293, outflow: 270, type: 'forecast' },
  { month: 'Dec', inflow: 294, outflow: 271, type: 'forecast' },
];

// Compute running closing balance starting from 7,480M
const WATERFALL_DATA = (() => {
  let balance = 7_480;
  return CASHFLOW_DATA.map((d) => {
    const net = d.inflow - d.outflow;
    balance = balance + net;
    return {
      month: d.month,
      inflow: d.inflow,
      outflow: -d.outflow, // negative for chart
      net,
      balance: Math.round(balance * 10) / 10,
      type: d.type,
    };
  });
})();

// Sales by month (domestic ~45%, export ~55%)
const SALES_DATA = [
  { month: 'Jan', domestic: Math.round(245 * 0.45), export: Math.round(245 * 0.55), total: 245, type: 'actual' },
  { month: 'Feb', domestic: Math.round(258 * 0.45), export: Math.round(258 * 0.55), total: 258, type: 'actual' },
  { month: 'Mar', domestic: Math.round(290 * 0.45), export: Math.round(290 * 0.55), total: 290, type: 'actual' },
  { month: 'Apr', domestic: Math.round(289 * 0.45), export: Math.round(289 * 0.55), total: 289, type: 'actual' },
  { month: 'May', domestic: Math.round(268 * 0.45), export: Math.round(268 * 0.55), total: 268, type: 'forecast' },
  { month: 'Jun', domestic: Math.round(272 * 0.45), export: Math.round(272 * 0.55), total: 272, type: 'forecast' },
  { month: 'Jul', domestic: Math.round(265 * 0.45), export: Math.round(265 * 0.55), total: 265, type: 'forecast' },
  { month: 'Aug', domestic: Math.round(278 * 0.45), export: Math.round(278 * 0.55), total: 278, type: 'forecast' },
  { month: 'Sep', domestic: Math.round(282 * 0.45), export: Math.round(282 * 0.55), total: 282, type: 'forecast' },
  { month: 'Oct', domestic: Math.round(295 * 0.45), export: Math.round(295 * 0.55), total: 295, type: 'forecast' },
  { month: 'Nov', domestic: Math.round(301 * 0.45), export: Math.round(301 * 0.55), total: 301, type: 'forecast' },
  { month: 'Dec', domestic: Math.round(285 * 0.45), export: Math.round(285 * 0.55), total: 285, type: 'forecast' },
];

// Capacity gauge data — 78% utilization
const CAPACITY_DATA = [
  { name: 'Utilized', value: 78, fill: '#0e3d7a' },
  { name: 'Available', value: 22, fill: '#e2e8f0' },
];

// Top 3 product families by volume (derived from mockProducts):
// AW: 320/yr ÷ 12 ≈ 26.7/mo (scroll), but spec says 46,729 — these must be units/mo from capacity context
// Using spec numbers exactly:
const TOP_PRODUCTS = [
  { family: 'AW Series', units: 46_729, pct: 67 },
  { family: 'CQ Series', units: 5_000, pct: 7 },
  { family: 'CB Series', units: 4_399, pct: 6 },
];

// ── Hero KPI Cards ─────────────────────────────────────────────────────────────

type KpiCardData = {
  title: string;
  value: string;
  trend: string;
  trendUp: boolean | null;
  status: 'green' | 'blue' | 'amber';
  sub?: string;
};

const KPI_CARDS: KpiCardData[] = [
  {
    title: 'Cash on Hand',
    value: '฿7.48B',
    trend: '↑฿250M vs last month',
    trendUp: true,
    status: 'green',
  },
  {
    title: 'Sales YTD',
    value: '฿1.08B',
    trend: 'vs Plan 98.5%',
    trendUp: true,
    status: 'blue',
    sub: 'Jan–Apr 2026',
  },
  {
    title: 'Forecast Accuracy',
    value: '92.3%',
    trend: '↑1.2pp',
    trendUp: true,
    status: 'green',
  },
  {
    title: 'Backlog (SO)',
    value: '฿2.34B',
    trend: '↑12% MoM',
    trendUp: true,
    status: 'blue',
  },
  {
    title: 'Working Capital',
    value: '฿3.45B',
    trend: '↓฿120M (improving)',
    trendUp: false,
    status: 'amber',
  },
  {
    title: 'FX Exposure',
    value: '$42.5M USD',
    trend: 'Hedged 60%',
    trendUp: null,
    status: 'amber',
    sub: '$25.5M hedged · $17M open',
  },
];

// ── Strategic KPI Matrix ───────────────────────────────────────────────────────

type StrategicKpi = {
  label: string;
  value: string;
  delta: string;
  deltaUp: boolean | null;
  good: boolean;
};

const STRATEGIC_KPIS: StrategicKpi[] = [
  { label: 'Revenue YoY Growth', value: '+12.5%', delta: 'vs prior year', deltaUp: true, good: true },
  { label: 'Gross Margin', value: '24.8%', delta: '↑0.3pp', deltaUp: true, good: true },
  { label: 'Op. Cash Flow Ratio', value: '18.2%', delta: 'of revenue', deltaUp: null, good: true },
  { label: 'DSO', value: '42 days', delta: '↓2 vs Q1', deltaUp: false, good: true },
  { label: 'DPO', value: '38 days', delta: 'stable', deltaUp: null, good: true },
  { label: 'Inventory Days', value: '28 days', delta: '↓3 risk', deltaUp: false, good: false },
  { label: 'Forecast Bias', value: '-1.8%', delta: 'slightly conservative', deltaUp: null, good: true },
  { label: 'Cash Conversion Cycle', value: '32 days', delta: '↓5 vs target', deltaUp: false, good: true },
];

// ── Quick Links ────────────────────────────────────────────────────────────────

type QuickLink = {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  desc: string;
};

const QUICK_LINKS: QuickLink[] = [
  { label: 'MRP Run Results', href: '/dashboard/mrp/run-results', icon: Factory, desc: 'Material requirements planning' },
  { label: 'Cashflow Detail', href: '/dashboard/cashflow', icon: TrendingUp, desc: 'Monthly cashflow matrix' },
  { label: 'Sales Forecast', href: '/dashboard/planning/sales-forecast', icon: BarChart3, desc: 'Sales plan vs actuals' },
  { label: 'FX Exposure', href: '/dashboard/fx/exposure', icon: DollarSign, desc: 'Currency risk & hedging' },
];

// ── Sub-components ─────────────────────────────────────────────────────────────

function HeroKpiCard({ card }: { card: KpiCardData }) {
  const statusColors = {
    green: 'border-l-4 border-l-green-500',
    blue: 'border-l-4 border-l-blue-600',
    amber: 'border-l-4 border-l-amber-500',
  };
  const trendColors = {
    green: 'text-green-600 bg-green-50',
    blue: 'text-blue-700 bg-blue-50',
    amber: 'text-amber-700 bg-amber-50',
  };

  return (
    <Card className={cn('relative', statusColors[card.status])}>
      <CardHeader className="pb-1 pt-4 px-4">
        <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
          {card.title}
        </CardTitle>
      </CardHeader>
      <CardContent className="px-4 pb-4">
        <div className="text-2xl font-bold text-foreground">{card.value}</div>
        {card.sub && (
          <div className="text-xs text-muted-foreground mt-0.5">{card.sub}</div>
        )}
        <span
          className={cn(
            'inline-block mt-2 text-xs font-medium px-2 py-0.5 rounded-full',
            trendColors[card.status],
          )}
        >
          {card.trend}
        </span>
      </CardContent>
    </Card>
  );
}

// Waterfall tooltip
type WaterfallPayload = {
  month: string;
  inflow: number;
  outflow: number;
  net: number;
  balance: number;
};

function WaterfallTooltip({ active, payload, label }: {
  active?: boolean;
  payload?: Array<{ payload: WaterfallPayload }>;
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="rounded-lg border bg-background shadow-lg p-3 text-xs space-y-1">
      <div className="font-semibold text-foreground mb-1">{label}</div>
      <div className="flex justify-between gap-4">
        <span className="text-green-600">Inflow</span>
        <span className="font-medium">{formatM(d.inflow * 1_000_000)}</span>
      </div>
      <div className="flex justify-between gap-4">
        <span className="text-red-500">Outflow</span>
        <span className="font-medium">{formatM(Math.abs(d.outflow) * 1_000_000)}</span>
      </div>
      <div className="flex justify-between gap-4 border-t pt-1">
        <span className="text-muted-foreground">Net</span>
        <span className={cn('font-medium', d.net >= 0 ? 'text-green-600' : 'text-red-500')}>
          {d.net >= 0 ? '+' : ''}{d.net.toFixed(0)}M
        </span>
      </div>
      <div className="flex justify-between gap-4">
        <span className="text-blue-600">Balance</span>
        <span className="font-medium text-blue-600">฿{d.balance.toFixed(0)}M</span>
      </div>
    </div>
  );
}

// Sales tooltip
type SalesPayload = {
  month: string;
  domestic: number;
  export: number;
  total: number;
};

function SalesTooltip({ active, payload, label }: {
  active?: boolean;
  payload?: Array<{ payload: SalesPayload }>;
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="rounded-lg border bg-background shadow-lg p-3 text-xs space-y-1">
      <div className="font-semibold text-foreground mb-1">{label}</div>
      <div className="flex justify-between gap-4">
        <span className="text-[#0e3d7a]">Domestic</span>
        <span className="font-medium">{formatM(d.domestic * 1_000_000)}</span>
      </div>
      <div className="flex justify-between gap-4">
        <span className="text-sky-500">Export</span>
        <span className="font-medium">{formatM(d.export * 1_000_000)}</span>
      </div>
      <div className="flex justify-between gap-4 border-t pt-1">
        <span className="font-medium">Total</span>
        <span className="font-bold">{formatM(d.total * 1_000_000)}</span>
      </div>
    </div>
  );
}

// Risk & Alert Panel
type AlertItem = {
  title: string;
  detail: string;
  action?: string;
  href?: string;
};

const CRITICAL_ALERTS: AlertItem[] = [
  {
    title: 'Cash runway 4.2 months (target ≥6)',
    detail: 'Below minimum liquidity threshold based on monthly burn rate',
    action: 'View Cashflow',
    href: '/dashboard/cashflow',
  },
  {
    title: 'USD $12.5M unhedged Aug shipments',
    detail: 'Open FX exposure on confirmed export orders due Aug 2026',
    action: 'View FX',
    href: '/dashboard/fx/exposure',
  },
];

const WARNING_ALERTS: AlertItem[] = [
  { title: 'RM WJ Steel stockout risk — 3 weeks', detail: 'Current inventory below safety stock level for WJ Series production' },
  { title: '5 contracts expiring Q4 2026', detail: 'Renewal negotiations required before Oct–Dec 2026' },
  { title: 'Production variance -8.5% March', detail: 'WJ Series yield shortfall vs MRP plan in March actual' },
];

const ON_TRACK_COUNT = 15;

function RiskPanel() {
  const router = useRouter();
  const [criticalOpen, setCriticalOpen] = useState(true);
  const [warningOpen, setWarningOpen] = useState(true);
  const [onTrackOpen, setOnTrackOpen] = useState(false);

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-semibold text-foreground">Risk & Alert Panel</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Critical */}
        <div className="rounded-lg border border-red-200 bg-red-50">
          <button
            className="w-full flex items-center justify-between p-3 text-left"
            onClick={() => setCriticalOpen((o) => !o)}
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-red-600 flex-shrink-0" />
              <span className="text-sm font-semibold text-red-700">
                Critical ({CRITICAL_ALERTS.length})
              </span>
            </div>
            {criticalOpen ? (
              <ChevronUp className="h-4 w-4 text-red-500" />
            ) : (
              <ChevronDown className="h-4 w-4 text-red-500" />
            )}
          </button>
          {criticalOpen && (
            <div className="px-3 pb-3 space-y-2">
              {CRITICAL_ALERTS.map((alert, i) => (
                <div key={i} className="bg-white rounded-md p-3 border border-red-100">
                  <div className="text-sm font-medium text-red-800">{alert.title}</div>
                  <div className="text-xs text-red-600 mt-0.5">{alert.detail}</div>
                  {alert.action && alert.href && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="mt-2 h-7 text-xs border-red-300 text-red-700 hover:bg-red-50"
                      onClick={() => router.push(alert.href!)}
                    >
                      {alert.action}
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Warning */}
        <div className="rounded-lg border border-amber-200 bg-amber-50">
          <button
            className="w-full flex items-center justify-between p-3 text-left"
            onClick={() => setWarningOpen((o) => !o)}
          >
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-600 flex-shrink-0" />
              <span className="text-sm font-semibold text-amber-700">
                Warning ({WARNING_ALERTS.length})
              </span>
            </div>
            {warningOpen ? (
              <ChevronUp className="h-4 w-4 text-amber-500" />
            ) : (
              <ChevronDown className="h-4 w-4 text-amber-500" />
            )}
          </button>
          {warningOpen && (
            <div className="px-3 pb-3 space-y-2">
              {WARNING_ALERTS.map((alert, i) => (
                <div key={i} className="bg-white rounded-md p-3 border border-amber-100">
                  <div className="text-sm font-medium text-amber-800">{alert.title}</div>
                  <div className="text-xs text-amber-600 mt-0.5">{alert.detail}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* On Track */}
        <div className="rounded-lg border border-green-200 bg-green-50">
          <button
            className="w-full flex items-center justify-between p-3 text-left"
            onClick={() => setOnTrackOpen((o) => !o)}
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-green-600 flex-shrink-0" />
              <span className="text-sm font-semibold text-green-700">
                On Track ({ON_TRACK_COUNT} items)
              </span>
            </div>
            {onTrackOpen ? (
              <ChevronUp className="h-4 w-4 text-green-500" />
            ) : (
              <ChevronDown className="h-4 w-4 text-green-500" />
            )}
          </button>
          {onTrackOpen && (
            <div className="px-3 pb-3">
              <div className="text-xs text-green-700 bg-white rounded-md p-3 border border-green-100">
                All {ON_TRACK_COUNT} monitored metrics are within acceptable thresholds. No action required.
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

// ── Skeleton ──────────────────────────────────────────────────────────────────

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-4 w-96" />
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-28 rounded-lg" />
        ))}
      </div>
      <Skeleton className="h-72 rounded-lg" />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Skeleton className="h-64 rounded-lg" />
        <Skeleton className="h-64 rounded-lg" />
      </div>
      <Skeleton className="h-48 rounded-lg" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton key={i} className="h-20 rounded-lg" />
        ))}
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-24 rounded-lg" />
        ))}
      </div>
    </div>
  );
}

// ── Main Component ─────────────────────────────────────────────────────────────

export function ExecutiveDashboard() {
  const router = useRouter();
  const _locale = useLocale();
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<Period>('ytd');

  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 500);
    return () => clearTimeout(t);
  }, []);

  if (loading) return <DashboardSkeleton />;

  return (
    <div className="space-y-6">
      {/* ── Page Header ──────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Executive Dashboard</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            ABC Compressor Manufacturing Co., Ltd. · Fiscal Year 2026
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center rounded-full border bg-muted px-3 py-1 text-xs text-muted-foreground">
            <span className="mr-1.5 h-1.5 w-1.5 rounded-full bg-green-500 inline-block" />
            Last updated: 09:43 · Refreshes in 5:00
          </span>
        </div>
      </div>

      {/* ── Section 1: Hero KPI Row ───────────────────────────────────────────── */}
      <div className="space-y-3">
        {/* Period Selector */}
        <Tabs value={period} onValueChange={(v) => setPeriod(v as Period)}>
          <TabsList className="h-8">
            <TabsTrigger value="ytd" className="text-xs px-3 h-6">YTD</TabsTrigger>
            <TabsTrigger value="q1" className="text-xs px-3 h-6">Q1</TabsTrigger>
            <TabsTrigger value="q2" className="text-xs px-3 h-6">Q2</TabsTrigger>
            <TabsTrigger value="last3m" className="text-xs px-3 h-6">Last 3M</TabsTrigger>
            <TabsTrigger value="last6m" className="text-xs px-3 h-6">Last 6M</TabsTrigger>
            <TabsTrigger value="fullyear" className="text-xs px-3 h-6">Full Year</TabsTrigger>
          </TabsList>
        </Tabs>

        {/* KPI Cards Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {KPI_CARDS.map((card, i) => (
            <HeroKpiCard key={i} card={card} />
          ))}
        </div>
      </div>

      {/* ── Section 2: Cashflow Waterfall ────────────────────────────────────── */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-semibold text-foreground">
              Cashflow Waterfall — Jan–Dec 2026
            </CardTitle>
            <div className="flex items-center gap-4 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-4 rounded-sm bg-green-500 inline-block" />
                Inflow
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-4 rounded-sm bg-red-500 inline-block" />
                Outflow
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-0.5 w-4 bg-blue-500 inline-block" />
                Balance
              </span>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {/* ACTUAL / FORECAST labels */}
          <div className="flex text-xs text-muted-foreground mb-1">
            <div className="w-[33%] text-center font-medium text-slate-500">◀ ACTUAL</div>
            <div className="w-[67%] text-center font-medium text-slate-400">FORECAST ▶</div>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={WATERFALL_DATA} margin={{ top: 8, right: 16, left: 8, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis
                  dataKey="month"
                  tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  yAxisId="bar"
                  tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: number) => `${v >= 0 ? '' : ''}${Math.abs(v)}M`}
                  width={44}
                />
                <YAxis
                  yAxisId="line"
                  orientation="right"
                  tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: number) => `฿${(v / 1000).toFixed(1)}B`}
                  width={52}
                  domain={[7400, 7600]}
                />
                <Tooltip content={<WaterfallTooltip />} cursor={{ fill: 'hsl(var(--muted))', opacity: 0.4 }} />
                {/* Divider between Apr (actual) and May (forecast) */}
                <ReferenceLine
                  yAxisId="bar"
                  x="Apr"
                  stroke="#94a3b8"
                  strokeDasharray="4 4"
                  strokeWidth={1.5}
                />
                <Bar yAxisId="bar" dataKey="inflow" fill="#22c55e" radius={[2, 2, 0, 0]} maxBarSize={20} name="Inflow" />
                <Bar yAxisId="bar" dataKey="outflow" fill="#ef4444" radius={[0, 0, 2, 2]} maxBarSize={20} name="Outflow" />
                <Line
                  yAxisId="line"
                  type="monotone"
                  dataKey="balance"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  dot={{ r: 3, fill: '#3b82f6' }}
                  name="Balance"
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* ── Section 3: Sales Performance + Capacity Gauge ────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Sales Performance */}
        <Card
          className="cursor-pointer hover:shadow-md transition-shadow"
          onClick={() => router.push('/dashboard/variance/sales')}
        >
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-semibold text-foreground">
                Sales Performance — Monthly 2026
              </CardTitle>
              <ExternalLink className="h-3.5 w-3.5 text-muted-foreground" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={SALES_DATA} margin={{ top: 4, right: 4, left: 4, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis
                    dataKey="month"
                    tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v: number) => `${v}M`}
                    width={36}
                  />
                  <Tooltip content={<SalesTooltip />} cursor={{ fill: 'hsl(var(--muted))', opacity: 0.4 }} />
                  <Legend
                    wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }}
                    iconSize={10}
                    iconType="square"
                  />
                  <Bar dataKey="domestic" fill="#0e3d7a" radius={[2, 2, 0, 0]} maxBarSize={14} name="Domestic" />
                  <Bar dataKey="export" fill="#0ea5e9" radius={[2, 2, 0, 0]} maxBarSize={14} name="Export" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Capacity Gauge */}
        <Card
          className="cursor-pointer hover:shadow-md transition-shadow"
          onClick={() => router.push('/dashboard/planning/capacity')}
        >
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-semibold text-foreground">
                Capacity Utilization
              </CardTitle>
              <ExternalLink className="h-3.5 w-3.5 text-muted-foreground" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col items-center">
              <div className="h-44 w-full relative">
                <ResponsiveContainer width="100%" height="100%">
                  <RadialBarChart
                    cx="50%"
                    cy="55%"
                    innerRadius="55%"
                    outerRadius="80%"
                    data={CAPACITY_DATA}
                    startAngle={180}
                    endAngle={0}
                  >
                    <RadialBar dataKey="value" background={{ fill: '#f1f5f9' }} cornerRadius={4} />
                  </RadialBarChart>
                </ResponsiveContainer>
                {/* Center label */}
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none" style={{ paddingBottom: '8px' }}>
                  <span className="text-3xl font-bold text-[#0e3d7a]">78%</span>
                  <span className="text-xs text-muted-foreground">utilized</span>
                </div>
              </div>
              {/* Top 3 product families */}
              <div className="w-full mt-2">
                <div className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">
                  Top 3 Families by Volume/Month
                </div>
                <div className="space-y-1.5">
                  {TOP_PRODUCTS.map((p, i) => (
                    <div key={i} className="flex items-center justify-between text-xs">
                      <span className="text-foreground">{p.family}</span>
                      <div className="flex items-center gap-2">
                        <div className="w-20 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#0e3d7a]"
                            style={{ width: `${p.pct}%` }}
                          />
                        </div>
                        <span className="text-muted-foreground w-20 text-right">
                          {p.units.toLocaleString()}/mo
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ── Section 4: Risk & Alert Panel ────────────────────────────────────── */}
      <RiskPanel />

      {/* ── Section 5: Strategic KPI Matrix ──────────────────────────────────── */}
      <div className="space-y-2">
        <h2 className="text-sm font-semibold text-foreground">Strategic KPI Matrix</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {STRATEGIC_KPIS.map((kpi, i) => (
            <Card key={i} className="p-4">
              <div className="text-xs text-muted-foreground uppercase tracking-wide mb-1">
                {kpi.label}
              </div>
              <div className="text-xl font-bold text-foreground">{kpi.value}</div>
              <div
                className={cn(
                  'text-xs mt-1',
                  kpi.deltaUp === true && kpi.good ? 'text-green-600' :
                  kpi.deltaUp === false && kpi.good ? 'text-green-600' :
                  kpi.deltaUp === true && !kpi.good ? 'text-amber-600' :
                  kpi.deltaUp === false && !kpi.good ? 'text-amber-600' :
                  'text-muted-foreground',
                )}
              >
                {kpi.delta}
              </div>
            </Card>
          ))}
        </div>
      </div>

      {/* ── Section 6: Quick Links ────────────────────────────────────────────── */}
      <div className="space-y-2">
        <h2 className="text-sm font-semibold text-foreground">Quick Links</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {QUICK_LINKS.map((link, i) => {
            const Icon = link.icon;
            return (
              <Card
                key={i}
                className="cursor-pointer hover:shadow-md hover:border-primary/30 transition-all"
                onClick={() => router.push(link.href)}
              >
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 flex-shrink-0">
                    <Icon className="h-4 w-4 text-primary" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-foreground truncate">{link.label}</div>
                    <div className="text-xs text-muted-foreground truncate">{link.desc}</div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
