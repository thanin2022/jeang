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
} from 'recharts';
import { ChevronRight, ChevronDown, Upload, Download, RefreshCw, X } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

// ── Constants ────────────────────────────────────────────────────────────────

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const MONTH_PCT = [0.06, 0.07, 0.09, 0.09, 0.08, 0.08, 0.08, 0.09, 0.09, 0.10, 0.10, 0.07];

// Spec-provided annual values
const PRODUCTS_DATA = [
  { code: 'WJ',         name: 'WJ Series',          qty: 5_384,         value: 24_883_366,    market: 'Both'     },
  { code: 'AW',         name: 'AW Series',           qty: 560_755,       value: 2_424_814_018, market: 'Domestic' },
  { code: 'KA',         name: 'KA Series',           qty: 756,           value: 9_619_187,     market: 'Export'   },
  { code: 'CDU KKC',   name: 'CDU KKC Series',       qty: 6_001,         value: 78_619_895,    market: 'Both'     },
  { code: 'CDU KPC',   name: 'CDU KPC Series',       qty: 3_040,         value: 19_996_176,    market: 'Export'   },
  { code: 'CB',         name: 'CB Series',            qty: 52_790,        value: 93_828_282,    market: 'Domestic' },
  { code: 'CQ',         name: 'CQ Series',            qty: 60_000,        value: 48_239_511,    market: 'Both'     },
  { code: 'CKV',        name: 'CKV Series',           qty: 5_700,         value: 9_443_821,     market: 'Export'   },
  { code: 'AE/AEL',    name: 'AE/AEL Series',        qty: 66_056,        value: 146_223_460,   market: 'Both'     },
  { code: 'BA',         name: 'BA Series',            qty: 15_208,        value: 35_013_673,    market: 'Domestic' },
  { code: 'CA',         name: 'CA Series',            qty: 9_304,         value: 30_937_401,    market: 'Export'   },
  { code: 'Bristol',    name: 'Bristol J/B/A Series', qty: 38_475,        value: 0,             market: 'Export'   },
  { code: 'MTO',        name: 'MTO & Parts',          qty: 13_607_016,    value: 0,             market: 'Both'     },
] as const;

const WJ_MATERIALS = [
  { code: '1SWJ84S-A1-P1', pct: 0.35 },
  { code: '1SWJ84Y-A1-P1', pct: 0.30 },
  { code: '1SWJ81H-A1-P1', pct: 0.20 },
  { code: '1SWJ81V-A0-P1', pct: 0.15 },
];

const WJ_CUSTOMERS = [
  { code: '110074', name: 'Thai Industrial Gases Co., Ltd.', segment: 'Domestic', pct: 0.40 },
  { code: '110075', name: 'Siam Cement Group (SCG)',          segment: 'Domestic', pct: 0.35 },
  { code: '120036', name: 'Mitsubishi Electric Corporation',  segment: 'Export',   pct: 0.25 },
];

const BY_CUSTOMER_DATA = [
  { code: '100001', name: 'Thai Industrial Gases Co., Ltd.',   totalQty: 45_000,  totalValue: 180_000_000, channel: 'Domestic', currency: 'THB' },
  { code: '100002', name: 'Siam Cement Group (SCG)',           totalQty: 28_000,  totalValue: 420_000_000, channel: 'Domestic', currency: 'THB' },
  { code: '100003', name: 'PTT Public Company Limited',        totalQty: 18_000,  totalValue: 310_000_000, channel: 'Domestic', currency: 'THB' },
  { code: '000000001', name: 'Mitsubishi Electric Corporation',totalQty: 95_000,  totalValue: 580_000_000, channel: 'Export',   currency: 'JPY' },
  { code: '000000002', name: 'Panasonic Corporation',          totalQty: 78_000,  totalValue: 490_000_000, channel: 'Export',   currency: 'JPY' },
  { code: '000000003', name: 'Siemens AG',                     totalQty: 12_000,  totalValue: 260_000_000, channel: 'Export',   currency: 'EUR' },
  { code: '100004', name: 'Thai Oil Refinery Co., Ltd.',       totalQty: 9_500,   totalValue: 120_000_000, channel: 'Domestic', currency: 'THB' },
  { code: '100005', name: 'Amata Corporation PCL',             totalQty: 7_200,   totalValue: 95_000_000,  channel: 'Domestic', currency: 'THB' },
  { code: '000000004', name: 'Daikin Industries Ltd.',          totalQty: 62_000,  totalValue: 340_000_000, channel: 'Export',   currency: 'JPY' },
  { code: '000000005', name: 'Atlas Copco AB',                  totalQty: 15_000,  totalValue: 210_000_000, channel: 'Export',   currency: 'EUR' },
  { code: '000000006', name: 'Emerson Electric Co.',            totalQty: 22_000,  totalValue: 180_000_000, channel: 'Export',   currency: 'USD' },
  { code: '000000007', name: 'Carrier Global Corporation',      totalQty: 18_500,  totalValue: 155_000_000, channel: 'Export',   currency: 'USD' },
  { code: '000000008', name: 'Ingersoll Rand Inc.',             totalQty: 11_000,  totalValue: 98_000_000,  channel: 'Export',   currency: 'USD' },
  { code: '000000009', name: 'Danfoss A/S',                     totalQty: 9_800,   totalValue: 87_000_000,  channel: 'Export',   currency: 'EUR' },
  { code: '000000010', name: 'Bitzer SE',                       totalQty: 8_400,   totalValue: 72_000_000,  channel: 'Export',   currency: 'EUR' },
  { code: '100006', name: 'WHA Industrial Development PCL',     totalQty: 5_600,   totalValue: 68_000_000,  channel: 'Domestic', currency: 'THB' },
  { code: '100007', name: 'Thai Beverage PCL',                  totalQty: 4_200,   totalValue: 52_000_000,  channel: 'Domestic', currency: 'THB' },
  { code: '100008', name: 'Charoen Pokphand Foods PCL',         totalQty: 3_800,   totalValue: 48_000_000,  channel: 'Domestic', currency: 'THB' },
  { code: '100009', name: 'Rayong Wire Industries Co., Ltd.',   totalQty: 2_100,   totalValue: 31_000_000,  channel: 'Domestic', currency: 'THB' },
  { code: '100010', name: 'Eastern Sugar & Cane PCL',           totalQty: 1_800,   totalValue: 24_000_000,  channel: 'Domestic', currency: 'THB' },
  { code: '100011', name: 'Indorama Ventures PCL',              totalQty: 6_500,   totalValue: 88_000_000,  channel: 'Domestic', currency: 'THB' },
  { code: '100012', name: 'Kasikorn Bank PCL (Data Center)',    totalQty: 800,     totalValue: 12_000_000,  channel: 'Domestic', currency: 'THB' },
  { code: '100013', name: 'IVL Polyester (Thailand) Co., Ltd.',totalQty: 1_200,   totalValue: 18_000_000,  channel: 'Domestic', currency: 'THB' },
  { code: '100014', name: 'Map Ta Phut Port Authority',         totalQty: 950,     totalValue: 14_000_000,  channel: 'Domestic', currency: 'THB' },
  { code: '100015', name: 'Global Power Synergy PCL',           totalQty: 3_200,   totalValue: 44_000_000,  channel: 'Domestic', currency: 'THB' },
];

// ── Helpers ──────────────────────────────────────────────────────────────────

function fmtQty(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000)     return `${(n / 1_000).toFixed(1)}K`;
  return n.toLocaleString();
}

function fmtVal(n: number): string {
  if (n >= 1_000_000_000) return `฿${(n / 1_000_000_000).toFixed(2)}B`;
  if (n >= 1_000_000)     return `฿${(n / 1_000_000).toFixed(1)}M`;
  return `฿${n.toLocaleString()}`;
}

function monthlyQty(annual: number, m: number) {
  return Math.round(annual * MONTH_PCT[m]);
}

function monthlyVal(annual: number, m: number) {
  return Math.round(annual * MONTH_PCT[m]);
}

// ── Sub-components ────────────────────────────────────────────────────────────

type DrilldownInfo = {
  family: string;
  month: string;
  qty: number;
  value: number;
};

function DrilldownPanel({ info, onClose }: { info: DrilldownInfo; onClose: () => void }) {
  const isActual = ['Jan', 'Feb', 'Mar', 'Apr'].includes(info.month);
  const growthPct = isActual ? 5 : 3;
  const vsPlanPct = isActual ? 3.1 : 1.4;

  return (
    <div className="fixed inset-y-0 right-0 z-50 w-80 bg-background border-l shadow-xl flex flex-col">
      <div className="flex items-center justify-between p-4 border-b">
        <div>
          <div className="font-semibold text-sm">{info.family}</div>
          <div className="text-xs text-muted-foreground">{info.month} 2026</div>
        </div>
        <button type="button" onClick={onClose} className="p-1 hover:bg-muted rounded">
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-lg border p-3">
            <div className="text-xs text-muted-foreground">Qty</div>
            <div className="font-bold text-sm">{fmtQty(info.qty)}</div>
          </div>
          <div className="rounded-lg border p-3">
            <div className="text-xs text-muted-foreground">Value</div>
            <div className="font-bold text-sm">{fmtVal(info.value)}</div>
          </div>
        </div>

        <div className="rounded-lg border p-3 space-y-1">
          <div className="text-xs font-medium text-muted-foreground uppercase">Performance</div>
          <div className="flex justify-between text-sm">
            <span>vs LY</span>
            <span className="text-green-600 font-medium">+{growthPct}%</span>
          </div>
          <div className="flex justify-between text-sm">
            <span>vs Plan</span>
            <span className="text-amber-600 font-medium">+{vsPlanPct}%</span>
          </div>
          <div className="flex justify-between text-sm">
            <span>Period</span>
            <span className={cn('text-xs font-medium px-1.5 py-0.5 rounded', isActual ? 'bg-blue-100 text-blue-700' : 'bg-amber-100 text-amber-700')}>
              {isActual ? 'Actual' : 'Forecast'}
            </span>
          </div>
        </div>

        <div className="rounded-lg border p-3">
          <div className="text-xs font-medium text-muted-foreground uppercase mb-2">Customer Breakdown</div>
          <div className="space-y-2">
            {WJ_CUSTOMERS.map((c) => (
              <div key={c.code} className="flex items-center gap-2">
                <div className="flex-1 text-xs truncate">{c.name}</div>
                <div className="text-xs font-medium">{Math.round(c.pct * 100)}%</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function UploadModal({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-background rounded-xl border shadow-xl w-full max-w-md p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold">Upload Forecast</h3>
          <button type="button" onClick={onClose}><X className="h-4 w-4" /></button>
        </div>
        <div className="border-2 border-dashed rounded-lg p-12 text-center text-muted-foreground">
          <Upload className="h-8 w-8 mx-auto mb-2" />
          <p className="text-sm">Drag & drop Excel file here</p>
          <p className="text-xs mt-1">or click to browse</p>
        </div>
        <div className="flex justify-end gap-2 mt-4">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={onClose}>Upload</Button>
        </div>
      </div>
    </div>
  );
}

// ── Matrix Row ────────────────────────────────────────────────────────────────

type MatrixRowProps = {
  label: string;
  level: number;
  annualQty: number;
  annualVal: number;
  mode: 'QTY' | 'VALUE';
  expandable?: boolean;
  expanded?: boolean;
  onToggle?: () => void;
  onCellClick?: (month: string, qty: number, val: number) => void;
  dimmed?: boolean;
  monthRange?: number[];
};

function MatrixRow({
  label,
  level,
  annualQty,
  annualVal,
  mode,
  expandable,
  expanded,
  onToggle,
  onCellClick,
  monthRange = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
}: MatrixRowProps) {
  const annual = mode === 'QTY' ? annualQty : annualVal;
  const monthlyValues = MONTH_PCT.map((p) => Math.round(annual * p));
  const avg = annual / 12;
  const peak110 = avg * 1.1;

  const visibleValues = monthRange.map((m) => monthlyValues[m]);
  const total = visibleValues.reduce((s, v) => s + v, 0);

  function cellBg(val: number): string {
    if (val < avg) return 'bg-orange-50';
    if (val > peak110) return 'bg-green-50';
    return '';
  }

  function fmt(val: number): string {
    if (mode === 'QTY') return fmtQty(val);
    return fmtVal(val);
  }

  return (
    <tr className="border-b hover:bg-muted/30 transition-colors">
      <td
        className={cn('py-2 pr-4 text-sm whitespace-nowrap sticky left-0 bg-background z-10 border-r', {
          'pl-3 font-semibold': level === 0,
          'pl-7 text-muted-foreground': level === 1,
          'pl-11 text-xs text-muted-foreground': level === 2,
        })}
        style={{ minWidth: 200 }}
      >
        <span className="flex items-center gap-1">
          {expandable && (
            <button type="button" onClick={onToggle} className="p-0.5 hover:bg-muted rounded">
              {expanded ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
            </button>
          )}
          {!expandable && level > 0 && <span className="w-3" />}
          <span className="truncate max-w-[160px]" title={label}>{label}</span>
        </span>
      </td>
      {monthRange.map((m) => {
        const val = monthlyValues[m];
        return (
          <td
            key={m}
            className={cn('py-2 px-2 text-right text-xs cursor-pointer hover:ring-1 hover:ring-primary/40 rounded', cellBg(val))}
            onClick={() => onCellClick?.(MONTHS[m], monthlyValues[m], Math.round(annualVal * MONTH_PCT[m]))}
          >
            {fmt(val)}
          </td>
        );
      })}
      <td className="py-2 px-3 text-right text-xs font-semibold border-l">{fmt(total)}</td>
    </tr>
  );
}

// ── Chart View ────────────────────────────────────────────────────────────────

function ChartView({ products }: { products: typeof PRODUCTS_DATA[number][] }) {
  const chartData = MONTHS.map((month, m) => {
    const entry: Record<string, number | string> = { month };
    products.slice(0, 8).forEach((p) => {
      entry[p.code] = Math.round(p.qty * MONTH_PCT[m]);
    });
    return entry;
  });

  const COLORS = ['#0e3d7a', '#0ea5e9', '#f59e0b', '#10b981', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6'];

  return (
    <div className="rounded-lg border bg-card p-4">
      <div className="text-sm font-medium mb-3">Monthly Quantity by Product Family</div>
      <ResponsiveContainer width="100%" height={320}>
        <BarChart data={chartData} margin={{ top: 4, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis dataKey="month" tick={{ fontSize: 11 }} />
          <YAxis tickFormatter={(v: number) => fmtQty(v)} tick={{ fontSize: 10 }} width={60} />
          <Tooltip
            formatter={(value: number, name: string) => [fmtQty(value), name]}
            contentStyle={{ fontSize: 11 }}
          />
          <Legend iconSize={10} wrapperStyle={{ fontSize: 11 }} />
          {products.slice(0, 8).map((p, i) => (
            <Bar key={p.code} dataKey={p.code} name={p.name} stackId="a" fill={COLORS[i % COLORS.length]} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

// ── By Customer View ──────────────────────────────────────────────────────────

function ByCustomerView({ channelFilter }: { channelFilter: string }) {
  const totalValue = BY_CUSTOMER_DATA.reduce((s, c) => s + c.totalValue, 0);

  const filtered = BY_CUSTOMER_DATA
    .filter((c) => channelFilter === 'All' || c.channel === channelFilter)
    .sort((a, b) => b.totalValue - a.totalValue);

  return (
    <div className="rounded-lg border bg-card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="border-b bg-muted/40">
            <tr>
              <th className="text-left py-2 px-3 font-medium text-xs text-muted-foreground">Customer</th>
              <th className="text-right py-2 px-3 font-medium text-xs text-muted-foreground">Total Qty</th>
              <th className="text-right py-2 px-3 font-medium text-xs text-muted-foreground">Total Value</th>
              <th className="text-right py-2 px-3 font-medium text-xs text-muted-foreground">% of Total</th>
              <th className="text-center py-2 px-3 font-medium text-xs text-muted-foreground">Channel</th>
              <th className="text-center py-2 px-3 font-medium text-xs text-muted-foreground">Currency</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((c, i) => (
              <tr key={c.code} className={cn('border-b hover:bg-muted/30', i % 2 === 0 ? '' : 'bg-muted/10')}>
                <td className="py-2 px-3">
                  <div className="font-medium">{c.name}</div>
                  <div className="text-xs text-muted-foreground">{c.code}</div>
                </td>
                <td className="py-2 px-3 text-right text-xs">{c.totalQty.toLocaleString()}</td>
                <td className="py-2 px-3 text-right text-xs font-medium">{fmtVal(c.totalValue)}</td>
                <td className="py-2 px-3 text-right text-xs">{((c.totalValue / totalValue) * 100).toFixed(1)}%</td>
                <td className="py-2 px-3 text-center">
                  <span className={cn('text-xs px-2 py-0.5 rounded-full font-medium', c.channel === 'Domestic' ? 'bg-blue-100 text-blue-700' : 'bg-sky-100 text-sky-700')}>
                    {c.channel}
                  </span>
                </td>
                <td className="py-2 px-3 text-center text-xs text-muted-foreground">{c.currency}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ── Main Component ─────────────────────────────────────────────────────────────

export function SalesForecastPage() {
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<'Matrix' | 'Chart' | 'ByCustomer'>('Matrix');
  const [mode, setMode] = useState<'QTY' | 'VALUE'>('QTY');
  const [expandedFamilies, setExpandedFamilies] = useState<Record<string, boolean>>({});
  const [expandedMaterials, setExpandedMaterials] = useState<Record<string, boolean>>({});
  const [channelFilter, setChannelFilter] = useState('All');
  const [selectedFamilies, setSelectedFamilies] = useState<string[]>(PRODUCTS_DATA.map((p) => p.code));
  const [monthRange, setMonthRange] = useState<number[]>([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  const [drilldown, setDrilldown] = useState<DrilldownInfo | null>(null);
  const [showUpload, setShowUpload] = useState(false);
  const [syncBadge, setSyncBadge] = useState('');

  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 500);
    return () => clearTimeout(t);
  }, []);

  const totalQty = PRODUCTS_DATA.reduce((s, p) => s + p.qty, 0);
  const totalValue = PRODUCTS_DATA.reduce((s, p) => s + p.value, 0);
  const domestic = Math.round(totalValue * 0.20);
  const exportVal = Math.round(totalValue * 0.80);

  const filteredProducts = PRODUCTS_DATA.filter((p) => {
    if (!selectedFamilies.includes(p.code)) return false;
    if (channelFilter === 'Domestic' && p.market === 'Export') return false;
    if (channelFilter === 'Export' && p.market === 'Domestic') return false;
    return true;
  });

  function toggleFamily(code: string) {
    setExpandedFamilies((prev) => ({ ...prev, [code]: !prev[code] }));
  }

  function toggleMaterial(code: string) {
    setExpandedMaterials((prev) => ({ ...prev, [code]: !prev[code] }));
  }

  function handleCellClick(family: string, month: string, qty: number, val: number) {
    setDrilldown({ family, month, qty, value: val });
  }

  function handleSync() {
    setSyncBadge('Synced just now');
    setTimeout(() => setSyncBadge(''), 4000);
  }

  if (loading) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-8 w-56" />
        <div className="grid grid-cols-4 gap-4">
          {[1,2,3,4].map((i) => <Skeleton key={i} className="h-24 rounded-xl" />)}
        </div>
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Sales Forecast 2026</h1>
          <p className="text-sm text-muted-foreground">Annual plan by product family — Jan–Dec</p>
        </div>
        <div className="flex items-center gap-2">
          {syncBadge && (
            <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full font-medium">
              {syncBadge}
            </span>
          )}
          <Button variant="outline" size="sm" onClick={() => setShowUpload(true)}>
            <Upload className="h-3.5 w-3.5 mr-1.5" />
            Upload Forecast
          </Button>
          <Button variant="outline" size="sm" onClick={() => window.alert('Exporting...')}>
            <Download className="h-3.5 w-3.5 mr-1.5" />
            Export Excel
          </Button>
          <Button variant="outline" size="sm" onClick={handleSync}>
            <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
            Sync from SAP SOP
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-1 pt-4 px-4">
            <CardTitle className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Total Qty</CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <div className="text-2xl font-bold">{fmtQty(totalQty)}</div>
            <div className="text-xs text-muted-foreground mt-0.5">units</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-1 pt-4 px-4">
            <CardTitle className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Total Value</CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <div className="text-2xl font-bold">{fmtVal(totalValue)}</div>
            <div className="text-xs text-muted-foreground mt-0.5">THB</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-1 pt-4 px-4">
            <CardTitle className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Domestic</CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <div className="text-2xl font-bold">{fmtVal(domestic)}</div>
            <div className="text-xs text-muted-foreground mt-0.5">20% of total</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-1 pt-4 px-4">
            <CardTitle className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Export</CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <div className="text-2xl font-bold">{fmtVal(exportVal)}</div>
            <div className="text-xs text-muted-foreground mt-0.5">80% of total</div>
          </CardContent>
        </Card>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-3 rounded-lg border bg-card p-3">
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-medium text-muted-foreground">Channel:</span>
          {['All', 'Domestic', 'Export'].map((ch) => (
            <button
              key={ch}
              type="button"
              onClick={() => setChannelFilter(ch)}
              className={cn(
                'px-2.5 py-1 rounded text-xs font-medium transition-colors',
                channelFilter === ch ? 'bg-primary text-primary-foreground' : 'border hover:bg-muted',
              )}
            >
              {ch}
            </button>
          ))}
        </div>
        <div className="h-4 w-px bg-border" />
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-medium text-muted-foreground">Months:</span>
          <select
            className="text-xs border rounded px-2 py-1 bg-background"
            value={monthRange.length}
            onChange={(e) => {
              const n = Number(e.target.value);
              setMonthRange(Array.from({ length: n }, (_, i) => i));
            }}
          >
            <option value={12}>All 12 months</option>
            <option value={6}>H1 (Jan-Jun)</option>
            <option value={3}>Q1 (Jan-Mar)</option>
          </select>
        </div>
        <div className="h-4 w-px bg-border" />
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-medium text-muted-foreground">Families:</span>
          <button
            type="button"
            className="text-xs border rounded px-2 py-1 hover:bg-muted"
            onClick={() =>
              setSelectedFamilies(
                selectedFamilies.length === PRODUCTS_DATA.length
                  ? []
                  : PRODUCTS_DATA.map((p) => p.code),
              )
            }
          >
            {selectedFamilies.length === PRODUCTS_DATA.length ? 'Deselect All' : 'Select All'}
          </button>
        </div>
      </div>

      {/* View Toggle + Mode */}
      <div className="flex items-center justify-between">
        <div className="flex gap-1 rounded-lg border bg-muted p-1">
          {(['Matrix', 'Chart', 'ByCustomer'] as const).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setView(v)}
              className={cn(
                'px-3 py-1.5 rounded text-sm font-medium transition-colors',
                view === v ? 'bg-background shadow-sm' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {v === 'ByCustomer' ? 'By Customer' : v}
            </button>
          ))}
        </div>
        {view === 'Matrix' && (
          <div className="flex gap-1 rounded-lg border bg-muted p-1">
            {(['QTY', 'VALUE'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={cn(
                  'px-3 py-1.5 rounded text-sm font-medium transition-colors',
                  mode === m ? 'bg-background shadow-sm' : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {m}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Views */}
      {view === 'Matrix' && (
        <div className="rounded-lg border bg-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead className="border-b bg-muted/40 sticky top-0 z-20">
                <tr>
                  <th className="text-left py-2 px-3 text-xs font-medium text-muted-foreground sticky left-0 bg-muted/40 z-30 border-r" style={{ minWidth: 200 }}>
                    Product
                  </th>
                  {monthRange.map((m) => (
                    <th key={m} className="text-right py-2 px-2 text-xs font-medium text-muted-foreground whitespace-nowrap">
                      {MONTHS[m]}
                    </th>
                  ))}
                  <th className="text-right py-2 px-3 text-xs font-medium text-muted-foreground border-l">Total</th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.map((product) => {
                  const isWJ = product.code === 'WJ';
                  const familyExpanded = expandedFamilies[product.code] ?? false;

                  return (
                    <React.Fragment key={product.code}>
                      {/* Level 0 — Family */}
                      <MatrixRow
                        label={product.name}
                        level={0}
                        annualQty={product.qty}
                        annualVal={product.value}
                        mode={mode}
                        expandable={true}
                        expanded={familyExpanded}
                        onToggle={() => toggleFamily(product.code)}
                        onCellClick={(month, qty, val) => handleCellClick(product.name, month, qty, val)}
                        monthRange={monthRange}
                      />

                      {familyExpanded && isWJ && WJ_MATERIALS.map((mat) => {
                        const matExpanded = expandedMaterials[mat.code] ?? false;
                        const matQty = Math.round(product.qty * mat.pct);
                        const matVal = Math.round(product.value * mat.pct);

                        return (
                          <React.Fragment key={mat.code}>
                            {/* Level 1 — Material */}
                            <MatrixRow
                              label={mat.code}
                              level={1}
                              annualQty={matQty}
                              annualVal={matVal}
                              mode={mode}
                              expandable={true}
                              expanded={matExpanded}
                              onToggle={() => toggleMaterial(mat.code)}
                              onCellClick={(month, qty, val) => handleCellClick(mat.code, month, qty, val)}
                              monthRange={monthRange}
                            />

                            {matExpanded && WJ_CUSTOMERS.map((cust) => (
                              <MatrixRow
                                key={cust.code}
                                label={`${cust.code} – ${cust.name}`}
                                level={2}
                                annualQty={Math.round(matQty * cust.pct)}
                                annualVal={Math.round(matVal * cust.pct)}
                                mode={mode}
                                onCellClick={(month, qty, val) => handleCellClick(cust.name, month, qty, val)}
                                monthRange={monthRange}
                              />
                            ))}
                          </React.Fragment>
                        );
                      })}

                      {familyExpanded && !isWJ && (
                        <tr className="border-b">
                          <td className="py-1.5 pl-7 text-xs text-muted-foreground italic" colSpan={monthRange.length + 2}>
                            3 materials — detail available on request
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {view === 'Chart' && <ChartView products={filteredProducts} />}

      {view === 'ByCustomer' && <ByCustomerView channelFilter={channelFilter} />}

      {/* Drilldown Side Panel */}
      {drilldown && (
        <DrilldownPanel info={drilldown} onClose={() => setDrilldown(null)} />
      )}

      {/* Upload Modal */}
      {showUpload && <UploadModal onClose={() => setShowUpload(false)} />}
    </div>
  );
}
