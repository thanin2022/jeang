'use client';

import React, { useState, useEffect } from 'react';
import {
  Treemap,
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
import { X } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

// ── Types ─────────────────────────────────────────────────────────────────────

type CategoryItem = {
  name: string;
  value: number;       // monthly value THB millions
  pct: number;
  color: string;
  bgClass: string;
  textClass: string;
  leadTime: string;
  moq: string;
  safetyStock: string;
  primaryVendor: string;
  backupVendor: string;
  materials: { code: string; description: string; qty: string; unit: string; supplier: string }[];
};

// ── Data ──────────────────────────────────────────────────────────────────────

const CATEGORIES: CategoryItem[] = [
  {
    name: 'Steel',
    value: 185,
    pct: 37,
    color: '#64748b',
    bgClass: 'bg-slate-500',
    textClass: 'text-slate-700 dark:text-slate-300',
    leadTime: '30 days',
    moq: '20,000 KG',
    safetyStock: '30,000 KG',
    primaryVendor: 'บางไทร อุตสาหกรรม (210947)',
    backupVendor: 'G Steel PCL (V-200001)',
    materials: [
      { code: '7009KWP886-29', description: 'Steel Sheet WJ (SS400)', qty: '220,000', unit: 'KG', supplier: 'บางไทร (210947)' },
      { code: '7009KWP886-20', description: 'Steel Sheet AW (thick)', qty: '1,400,000', unit: 'KG', supplier: 'บางไทร (210947)' },
      { code: '7004KWP886-31', description: 'Aluminum Coil 3mm', qty: '634,000', unit: 'KG', supplier: 'Thai Aluminum' },
    ],
  },
  {
    name: 'Copper',
    value: 120,
    pct: 24,
    color: '#b45309',
    bgClass: 'bg-amber-700',
    textClass: 'text-amber-700 dark:text-amber-400',
    leadTime: '45 days',
    moq: '5,000 KG',
    safetyStock: '10,000 KG',
    primaryVendor: 'Furukawa Copper (300003)',
    backupVendor: 'Sumitomo Electric (V-100006)',
    materials: [
      { code: '7004KWP945-2', description: 'Copper Wire Cu101', qty: '97,000', unit: 'KG', supplier: 'Furukawa (300003)' },
      { code: '7004KWP886-55', description: 'Motor Winding Wire', qty: '156,000', unit: 'KG', supplier: 'Thai Wire' },
      { code: '7004KWP886-10', description: 'Rubber Seal Ring', qty: '89,000', unit: 'EA', supplier: 'Sri Trang (V-200003)' },
    ],
  },
  {
    name: 'Motor parts',
    value: 85,
    pct: 17,
    color: '#7c3aed',
    bgClass: 'bg-violet-600',
    textClass: 'text-violet-700 dark:text-violet-400',
    leadTime: '60 days',
    moq: '1,000 EA',
    safetyStock: '5,000 EA',
    primaryVendor: 'Nidec Corporation (V-100003)',
    backupVendor: 'Panasonic Factory Solutions (V-300003)',
    materials: [
      { code: '7004KWP886-55', description: 'Motor Winding Wire', qty: '156,000', unit: 'KG', supplier: 'Thai Wire' },
      { code: '7004KWP886-10', description: 'Rubber Seal Ring', qty: '89,000', unit: 'EA', supplier: 'Sri Trang' },
      { code: '7004KWP886-31', description: 'Aluminum Coil 3mm', qty: '634,000', unit: 'KG', supplier: 'Thai Aluminum' },
    ],
  },
  {
    name: 'Bearings',
    value: 32,
    pct: 6,
    color: '#0284c7',
    bgClass: 'bg-sky-600',
    textClass: 'text-sky-700 dark:text-sky-400',
    leadTime: '45 days',
    moq: '5,000 EA',
    safetyStock: '10,000 EA',
    primaryVendor: 'NSK Japan (300001)',
    backupVendor: 'NTN Corporation (V-300002)',
    materials: [
      { code: '7004KWP945-8', description: 'NSK Bearing 6204', qty: '28,400', unit: 'EA', supplier: 'NSK Japan (300001)' },
      { code: '7004KWP886-31', description: 'Bearing Housing 3mm', qty: '14,200', unit: 'EA', supplier: 'NTN Corp (V-300002)' },
      { code: '7004KWP886-10', description: 'Seal Bearing Ring', qty: '45,000', unit: 'EA', supplier: 'Sri Trang' },
    ],
  },
  {
    name: 'PCB',
    value: 28,
    pct: 6,
    color: '#16a34a',
    bgClass: 'bg-green-600',
    textClass: 'text-green-700 dark:text-green-400',
    leadTime: '60 days',
    moq: '10,000 EA',
    safetyStock: '15,000 EA',
    primaryVendor: 'Shenzhen PCB (300002)',
    backupVendor: 'Thai PCB Mfg (V-200005)',
    materials: [
      { code: '7004KWP886-21', description: 'PCB Main Board AW', qty: '45,825', unit: 'EA', supplier: 'Shenzhen PCB (300002)' },
      { code: '7004KWP886-22', description: 'PCB Sub Board WJ', qty: '12,500', unit: 'EA', supplier: 'Thai PCB (V-200005)' },
      { code: '7004KWP886-23', description: 'Control Board KA', qty: '3,800', unit: 'EA', supplier: 'Shenzhen PCB (300002)' },
    ],
  },
  {
    name: 'Packaging',
    value: 22,
    pct: 4,
    color: '#ea580c',
    bgClass: 'bg-orange-600',
    textClass: 'text-orange-700 dark:text-orange-400',
    leadTime: '14 days',
    moq: '50,000 EA',
    safetyStock: '80,000 EA',
    primaryVendor: 'กล่องสยาม (210697)',
    backupVendor: 'Thai Packaging (V-200002)',
    materials: [
      { code: '7009KWP886-18', description: 'Packaging Box A3', qty: '332,000', unit: 'EA', supplier: 'กล่องสยาม (210697)' },
      { code: '7009KWP886-40', description: 'Insulation Foam', qty: '44,000', unit: 'EA', supplier: 'Thai Foam' },
      { code: '7009KWP886-41', description: 'Stretch Wrap Roll', qty: '8,000', unit: 'EA', supplier: 'Thai Packaging (V-200002)' },
    ],
  },
  {
    name: 'Other',
    value: 28,
    pct: 6,
    color: '#0f766e',
    bgClass: 'bg-teal-700',
    textClass: 'text-teal-700 dark:text-teal-400',
    leadTime: '21 days',
    moq: 'Various',
    safetyStock: 'Various',
    primaryVendor: 'Multiple domestic',
    backupVendor: 'Multiple',
    materials: [
      { code: '7004KWP886-10', description: 'Rubber Seal Ring', qty: '89,000', unit: 'EA', supplier: 'Sri Trang (V-200003)' },
      { code: '7004KWP945-9', description: 'Fastener Set M8', qty: '250,000', unit: 'EA', supplier: 'Rayong Industrial (V-200008)' },
      { code: '7004KWP886-60', description: 'Lubricant Oil (L)', qty: '4,500', unit: 'L', supplier: 'PTT Polymer (V-200004)' },
    ],
  },
];

// ── Demand Timeline data (Steel) ──────────────────────────────────────────────

const DEMAND_DATA = [
  { week: 'W1', demand: 55000, stock: 25000, planned: 0 },
  { week: 'W2', demand: 55000, stock: 25000, planned: 20000 },
  { week: 'W3', demand: 55000, stock: 35000, planned: 0 },
  { week: 'W4', demand: 55000, stock: 25000, planned: 15000 },
  { week: 'W5', demand: 55000, stock: 30000, planned: 0 },
  { week: 'W6', demand: 55000, stock: 22000, planned: 0 },
  { week: 'W7', demand: 55000, stock: 18000, planned: 20000 },
  { week: 'W8', demand: 55000, stock: 32000, planned: 0 },
];

// ── Custom Treemap content ────────────────────────────────────────────────────

// Custom Treemap cell — rendered by Recharts via cloneElement
// The `root` and `depth` props are injected by Recharts; we ignore them.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function TreemapContent(props: any) {
  const { x = 0, y = 0, width = 0, height = 0, name = '', value = 0, pct, color = '#64748b', onCellClick } = props as {
    x: number; y: number; width: number; height: number;
    name: string; value: number; pct?: number; color?: string;
    onCellClick?: (name: string) => void;
  };
  if (width < 20 || height < 20) return null;
  return (
    <g>
      <rect
        x={x + 2}
        y={y + 2}
        width={width - 4}
        height={height - 4}
        style={{ fill: color, stroke: '#fff', strokeWidth: 2, cursor: 'pointer', opacity: 0.85 }}
        onClick={() => onCellClick?.(name)}
      />
      {width > 60 && height > 40 && (
        <>
          <text x={x + 10} y={y + 22} fill="#fff" fontSize={12} fontWeight="bold">{name}</text>
          {height > 55 && (
            <text x={x + 10} y={y + 38} fill="rgba(255,255,255,0.85)" fontSize={11}>฿{value}M ({pct}%)</text>
          )}
        </>
      )}
    </g>
  );
}

// ── Side Panel ────────────────────────────────────────────────────────────────

function CategoryPanel({ cat, onClose }: { cat: CategoryItem; onClose: () => void }) {
  return (
    <div className="rounded-xl border bg-card shadow p-4 space-y-4">
      <div className="flex items-start justify-between">
        <div>
          <span className={cn('text-lg font-semibold', cat.textClass)}>{cat.name}</span>
          <p className="text-2xl font-bold mt-0.5">฿{cat.value}M <span className="text-sm font-normal text-muted-foreground">/ month</span></p>
          <p className="text-xs text-muted-foreground">{cat.pct}% of total procurement</p>
        </div>
        <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
          <X className="h-4 w-4" />
        </button>
      </div>

      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">Top Materials</p>
        <div className="space-y-2">
          {cat.materials.map((m) => (
            <div key={m.code} className="rounded-md bg-muted/40 p-2 text-xs">
              <div className="flex justify-between">
                <span className="font-mono font-medium">{m.code}</span>
                <span className="text-muted-foreground">{m.qty} {m.unit}/mo</span>
              </div>
              <p className="text-muted-foreground mt-0.5">{m.description}</p>
              <p className="mt-0.5">Supplier: {m.supplier}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 text-xs">
        <div className="rounded-md bg-muted/40 p-2">
          <p className="text-muted-foreground">Lead Time</p>
          <p className="font-semibold">{cat.leadTime}</p>
        </div>
        <div className="rounded-md bg-muted/40 p-2">
          <p className="text-muted-foreground">MOQ</p>
          <p className="font-semibold">{cat.moq}</p>
        </div>
        <div className="rounded-md bg-muted/40 p-2">
          <p className="text-muted-foreground">Safety Stock</p>
          <p className="font-semibold">{cat.safetyStock}</p>
        </div>
        <div className="rounded-md bg-muted/40 p-2">
          <p className="text-muted-foreground">Backup Vendor</p>
          <p className="font-semibold truncate">{cat.backupVendor}</p>
        </div>
      </div>

      <div className="rounded-md bg-muted/40 p-2 text-xs">
        <p className="text-muted-foreground">Primary Vendor</p>
        <p className="font-semibold">{cat.primaryVendor}</p>
      </div>
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────

export function MaterialRequirementsPage() {
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<CategoryItem | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 500);
    return () => clearTimeout(t);
  }, []);

  function handleClick(name: string) {
    const cat = CATEGORIES.find((c) => c.name === name);
    if (cat) setSelected(cat);
  }

  const treemapData = CATEGORIES.map((c) => ({
    name: c.name,
    value: c.value,
    pct: c.pct,
    color: c.color,
    onCellClick: handleClick,
  }));

  if (loading) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-8 w-64" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Skeleton className="h-[400px] lg:col-span-2" />
          <Skeleton className="h-[400px]" />
        </div>
        <Skeleton className="h-[280px] w-full" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Material Requirements</h1>
        <p className="text-sm text-muted-foreground">Monthly procurement value by category — May 2026 · Click a segment to explore</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Treemap */}
        <Card className={cn('lg:col-span-2', selected ? '' : '')}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Procurement Treemap — Total ฿500M/month</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={380}>
              <Treemap
                data={treemapData}
                dataKey="value"
                aspectRatio={4 / 3}
                content={<TreemapContent />}
              />
            </ResponsiveContainer>
            <div className="flex flex-wrap gap-3 mt-3">
              {CATEGORIES.map((c) => (
                <button
                  key={c.name}
                  onClick={() => handleClick(c.name)}
                  className="flex items-center gap-1.5 text-xs hover:opacity-80 transition-opacity"
                >
                  <span className="inline-block w-3 h-3 rounded-sm flex-shrink-0" style={{ background: c.color }} />
                  <span>{c.name} ({c.pct}%)</span>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Side panel */}
        <div>
          {selected ? (
            <CategoryPanel cat={selected} onClose={() => setSelected(null)} />
          ) : (
            <Card className="h-full flex items-center justify-center">
              <CardContent className="text-center text-muted-foreground py-16 px-6">
                <p className="text-3xl mb-3">📦</p>
                <p className="font-medium">Click a category</p>
                <p className="text-sm mt-1">Select any segment in the treemap to view supplier details, lead times, and top materials.</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Demand Timeline */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">Demand Timeline — Steel (8-week outlook)</CardTitle>
          <p className="text-xs text-muted-foreground">Weekly demand vs stock on hand + planned receipts</p>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={DEMAND_DATA} margin={{ top: 8, right: 20, bottom: 0, left: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="week" tick={{ fontSize: 12 }} />
              <YAxis
                tickFormatter={(v: number) => `${(v / 1000).toFixed(0)}K`}
                tick={{ fontSize: 11 }}
                domain={[0, 70000]}
              />
              <Tooltip formatter={(v: number) => `${v.toLocaleString()} KG`} />
              <Legend />
              <ReferenceLine y={30000} stroke="#ef4444" strokeDasharray="4 4" label={{ value: 'Min Stock', fill: '#ef4444', fontSize: 11 }} />
              <Line type="monotone" dataKey="demand" stroke="#ef4444" strokeWidth={2} name="Weekly Demand" dot={false} />
              <Line type="monotone" dataKey="stock" stroke="#3b82f6" strokeWidth={2} name="Stock on Hand" dot={{ r: 4 }} />
              <Line type="monotone" dataKey="planned" stroke="#22c55e" strokeWidth={2} strokeDasharray="4 4" name="Planned Receipt" dot={{ r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
