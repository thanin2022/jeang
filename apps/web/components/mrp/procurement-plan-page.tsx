'use client';

import React, { useState, useEffect } from 'react';
import { Download, Flag, FileCheck, Search } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

// ── Types ─────────────────────────────────────────────────────────────────────

type PlanStatus = 'Released' | 'Pending' | 'Overdue';

type PlanRow = {
  planNo: string;
  materialCode: string;
  description: string;
  vendor: string;
  qty: number;
  unit: string;
  valueTHB: number;
  releaseDate: string;
  status: PlanStatus;
  category: string;
};

// ── Data ──────────────────────────────────────────────────────────────────────

const PLAN_ROWS: PlanRow[] = [
  { planNo: 'PL-2026-001', materialCode: '7009KWP886-29', description: 'Steel Sheet WJ',   vendor: 'บางไทร (210947)',        qty: 60000,  unit: 'KG', valueTHB: 1800000,  releaseDate: '2026-04-25', status: 'Released', category: 'Steel'     },
  { planNo: 'PL-2026-002', materialCode: '7009KWP886-18', description: 'Box A3',            vendor: 'กล่องสยาม (210697)',     qty: 50000,  unit: 'EA', valueTHB: 830000,   releaseDate: '2026-04-28', status: 'Pending',  category: 'Packaging' },
  { planNo: 'PL-2026-003', materialCode: '7004KWP886-10', description: 'Rubber Seal',       vendor: 'ไทยอุตสาหกรรม',          qty: 45000,  unit: 'EA', valueTHB: 80000,    releaseDate: '2026-05-02', status: 'Pending',  category: 'Other'     },
  { planNo: 'PL-2026-004', materialCode: '7004KWP945-8',  description: 'NSK Bearing 6204', vendor: 'NSK Japan (300001)',      qty: 30000,  unit: 'EA', valueTHB: 2100000,  releaseDate: '2026-05-05', status: 'Pending',  category: 'Other'     },
  { planNo: 'PL-2026-005', materialCode: '7004KWP886-31', description: 'Aluminum Coil',     vendor: 'Thai Aluminum',           qty: 80000,  unit: 'KG', valueTHB: 4400000,  releaseDate: '2026-05-08', status: 'Pending',  category: 'Other'     },
  { planNo: 'PL-2026-006', materialCode: '7004KWP886-21', description: 'PCB Main Board',    vendor: 'Shenzhen PCB (300002)',   qty: 50000,  unit: 'EA', valueTHB: 3500000,  releaseDate: '2026-04-20', status: 'Overdue',  category: 'PCB'       },
  { planNo: 'PL-2026-007', materialCode: '7004KWP945-2',  description: 'Copper Wire',       vendor: 'Furukawa (300003)',       qty: 20000,  unit: 'KG', valueTHB: 6200000,  releaseDate: '2026-05-10', status: 'Pending',  category: 'Copper'    },
  { planNo: 'PL-2026-008', materialCode: '7009KWP886-20', description: 'Steel Sheet AW',    vendor: 'บางไทร (210947)',        qty: 200000, unit: 'KG', valueTHB: 6000000,  releaseDate: '2026-05-15', status: 'Pending',  category: 'Steel'     },
  { planNo: 'PL-2026-009', materialCode: '7004KWP886-55', description: 'Motor Wire',        vendor: 'Thai Wire',               qty: 50000,  unit: 'KG', valueTHB: 2250000,  releaseDate: '2026-05-18', status: 'Pending',  category: 'Copper'    },
  { planNo: 'PL-2026-010', materialCode: '7009KWP886-40', description: 'Insulation Foam',   vendor: 'Thai Foam',               qty: 20000,  unit: 'EA', valueTHB: 320000,   releaseDate: '2026-05-20', status: 'Pending',  category: 'Other'     },
  { planNo: 'PL-2026-011', materialCode: '7004KWP886-21', description: 'PCB AW',            vendor: 'Shenzhen PCB',            qty: 30000,  unit: 'EA', valueTHB: 2100000,  releaseDate: '2026-04-22', status: 'Overdue',  category: 'PCB'       },
  { planNo: 'PL-2026-012', materialCode: '7009KWP886-29', description: 'Steel WJ',          vendor: 'บางไทร',                 qty: 40000,  unit: 'KG', valueTHB: 1200000,  releaseDate: '2026-05-25', status: 'Pending',  category: 'Steel'     },
  { planNo: 'PL-2026-013', materialCode: '7004KWP945-8',  description: 'Bearing 6204',      vendor: 'NSK Japan',               qty: 20000,  unit: 'EA', valueTHB: 1400000,  releaseDate: '2026-05-28', status: 'Pending',  category: 'Other'     },
  { planNo: 'PL-2026-014', materialCode: '7004KWP886-31', description: 'Aluminum Coil',     vendor: 'Thai Aluminum',           qty: 60000,  unit: 'KG', valueTHB: 3300000,  releaseDate: '2026-06-01', status: 'Pending',  category: 'Other'     },
  { planNo: 'PL-2026-015', materialCode: '7004KWP945-2',  description: 'Copper Wire',       vendor: 'Furukawa',                qty: 15000,  unit: 'KG', valueTHB: 4650000,  releaseDate: '2026-06-05', status: 'Pending',  category: 'Copper'    },
];

const STATUS_STYLE: Record<PlanStatus, string> = {
  Released: 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300',
  Pending:  'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  Overdue:  'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300',
};

const ROW_BG: Record<PlanStatus, string> = {
  Released: 'bg-green-50/30 dark:bg-green-900/5',
  Pending:  '',
  Overdue:  'bg-red-50/40 dark:bg-red-900/10',
};

// ── Main Component ────────────────────────────────────────────────────────────

export function ProcurementPlanPage() {
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [vendorFilter, setVendorFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [flagged, setFlagged] = useState<Set<string>>(new Set());

  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 500);
    return () => clearTimeout(t);
  }, []);

  const uniqueVendors = ['All', ...Array.from(new Set(PLAN_ROWS.map((r) => r.vendor.split(' (')[0])))];
  const categories = ['All', 'Steel', 'Copper', 'Packaging', 'PCB', 'Other'];
  const statuses = ['All', 'Released', 'Pending', 'Overdue'];

  const filtered = PLAN_ROWS.filter((r) => {
    if (statusFilter !== 'All' && r.status !== statusFilter) return false;
    if (categoryFilter !== 'All' && r.category !== categoryFilter) return false;
    if (vendorFilter !== 'All' && !r.vendor.startsWith(vendorFilter)) return false;
    if (search) {
      const q = search.toLowerCase();
      if (!r.planNo.toLowerCase().includes(q) && !r.materialCode.toLowerCase().includes(q) && !r.description.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  const totalValue = PLAN_ROWS.reduce((s, r) => s + r.valueTHB, 0);
  const localValue = PLAN_ROWS.filter((r) => !['NSK Japan', 'Shenzhen PCB', 'Furukawa'].some((v) => r.vendor.includes(v))).reduce((s, r) => s + r.valueTHB, 0);
  const importValue = totalValue - localValue;
  const localCount = PLAN_ROWS.filter((r) => !['NSK Japan', 'Shenzhen PCB', 'Furukawa'].some((v) => r.vendor.includes(v))).length;
  const importCount = PLAN_ROWS.length - localCount;
  const overdueCount = PLAN_ROWS.filter((r) => r.status === 'Overdue').length;

  function toggleFlag(planNo: string) {
    setFlagged((prev) => {
      const next = new Set(prev);
      if (next.has(planNo)) next.delete(planNo);
      else next.add(planNo);
      return next;
    });
  }

  if (loading) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-8 w-64" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20" />)}
        </div>
        <Skeleton className="h-[500px] w-full" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Procurement Plan</h1>
          <p className="text-sm text-muted-foreground">MRP-generated purchase requisitions — May/Jun 2026</p>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={() => alert('Exporting procurement plan...')}>
            <Download className="h-4 w-4 mr-1.5" /> Export
          </Button>
        </div>
      </div>

      {/* Summary strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs text-muted-foreground">Total Plans</p>
          <p className="text-2xl font-bold">138 POs</p>
          <p className="text-sm text-muted-foreground">฿{(totalValue / 1e6).toFixed(0)}M total value</p>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs text-muted-foreground">Local</p>
          <p className="text-2xl font-bold">{localCount} POs</p>
          <p className="text-sm text-muted-foreground">฿{(localValue / 1e6).toFixed(0)}M</p>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs text-muted-foreground">Import</p>
          <p className="text-2xl font-bold">{importCount} POs</p>
          <p className="text-sm text-muted-foreground">฿{(importValue / 1e6).toFixed(0)}M ($2.02M USD)</p>
        </div>
        <div className="rounded-xl border bg-red-50 dark:bg-red-900/10 border-red-200 dark:border-red-800 p-4">
          <p className="text-xs text-red-600 dark:text-red-400">Overdue</p>
          <p className="text-2xl font-bold text-red-600 dark:text-red-400">{overdueCount} POs</p>
          <p className="text-sm text-red-600/80 dark:text-red-400/80">Require immediate action</p>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-4">
          <div className="flex flex-wrap gap-3 items-center">
            <div className="relative flex-1 min-w-[180px]">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search plan / material..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="h-9 w-full rounded-md border bg-background pl-8 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <select
              value={vendorFilter}
              onChange={(e) => setVendorFilter(e.target.value)}
              className="h-9 rounded-md border bg-background px-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {uniqueVendors.map((v) => <option key={v}>{v}</option>)}
            </select>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="h-9 rounded-md border bg-background px-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {categories.map((c) => <option key={c}>{c}</option>)}
            </select>
            <div className="flex items-center gap-1.5">
              {statuses.map((s) => (
                <button
                  key={s}
                  onClick={() => setStatusFilter(s)}
                  className={cn(
                    'rounded-full px-3 py-1 text-xs font-medium transition-colors',
                    statusFilter === s
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted text-muted-foreground hover:bg-muted/80'
                  )}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">
            Planned Purchase Orders — {filtered.length} shown
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/40">
                  <th className="px-4 py-3 text-left font-medium">Plan No</th>
                  <th className="px-4 py-3 text-left font-medium">Material</th>
                  <th className="px-4 py-3 text-left font-medium">Description</th>
                  <th className="px-4 py-3 text-left font-medium">Vendor</th>
                  <th className="px-4 py-3 text-right font-medium">Qty</th>
                  <th className="px-4 py-3 text-left font-medium">Unit</th>
                  <th className="px-4 py-3 text-right font-medium">Value (THB)</th>
                  <th className="px-4 py-3 text-center font-medium">Release Date</th>
                  <th className="px-4 py-3 text-center font-medium">Status</th>
                  <th className="px-4 py-3 text-center font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((row) => (
                  <tr key={row.planNo} className={cn('border-b transition-colors hover:bg-muted/20', ROW_BG[row.status])}>
                    <td className="px-4 py-3 font-mono text-xs font-medium">{row.planNo}</td>
                    <td className="px-4 py-3 font-mono text-xs">{row.materialCode}</td>
                    <td className="px-4 py-3">{row.description}</td>
                    <td className="px-4 py-3 text-xs">{row.vendor}</td>
                    <td className="px-4 py-3 text-right font-mono text-xs">{row.qty.toLocaleString()}</td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">{row.unit}</td>
                    <td className="px-4 py-3 text-right font-mono text-xs">฿{row.valueTHB.toLocaleString()}</td>
                    <td className={cn('px-4 py-3 text-center text-xs', row.status === 'Overdue' && 'text-red-600 font-semibold')}>
                      {row.releaseDate}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium', STATUS_STYLE[row.status])}>
                        {row.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 px-2 text-xs"
                          onClick={() => alert(`Converting ${row.planNo} to PO...`)}
                        >
                          <FileCheck className="h-3 w-3 mr-1" />
                          Convert
                        </Button>
                        <button
                          onClick={() => toggleFlag(row.planNo)}
                          className={cn('p-1 rounded hover:bg-muted transition-colors', flagged.has(row.planNo) ? 'text-red-500' : 'text-muted-foreground')}
                          title="Flag"
                        >
                          <Flag className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
