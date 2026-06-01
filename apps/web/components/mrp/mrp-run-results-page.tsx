'use client';

import React, { useState, useEffect } from 'react';
import { RefreshCw, Download, X, ChevronUp, ChevronDown, Search } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

// ── Types ─────────────────────────────────────────────────────────────────────

type MrpStatus = 'OK' | 'Low' | 'Critical';

type MrpRow = {
  code: string;
  description: string;
  may: string;
  jun: string;
  jul: string;
  aug: string;
  status: MrpStatus;
  category: string;
};

type SortKey = 'code' | 'description' | 'status';

// ── Data ──────────────────────────────────────────────────────────────────────

const MRP_ROWS: MrpRow[] = [
  { code: '7009KWP886-29', description: 'Steel Sheet WJ (SS400)',  may: '220,000', jun: '195,000', jul: '240,000', aug: '210,000', status: 'Low',      category: 'Steel'     },
  { code: '7009KWP886-20', description: 'Steel Sheet AW (thick)', may: '—',       jun: '1,400,000', jul: '—',   aug: '—',       status: 'OK',       category: 'Steel'     },
  { code: '7009KWP886-18', description: 'Packaging Box A3',        may: '332,000', jun: '405,000', jul: '280,000', aug: '350,000', status: 'OK',       category: 'Packaging' },
  { code: '7004KWP945-2',  description: 'Copper Wire Cu101',       may: '97,000',  jun: '120,000', jul: '110,000', aug: '95,000',  status: 'OK',       category: 'Copper'    },
  { code: '7004KWP886-31', description: 'Aluminum Coil 3mm',       may: '634,000', jun: '580,000', jul: '620,000', aug: '590,000', status: 'Low',      category: 'Other'     },
  { code: '7004KWP886-21', description: 'PCB Main Board AW',       may: '45,825',  jun: '47,000',  jul: '44,500',  aug: '46,200',  status: 'Critical', category: 'PCB'       },
  { code: '7004KWP886-10', description: 'Rubber Seal Ring',         may: '89,000',  jun: '92,000',  jul: '88,500',  aug: '91,000',  status: 'OK',       category: 'Other'     },
  { code: '7004KWP945-8',  description: 'NSK Bearing 6204',         may: '28,400',  jun: '29,100',  jul: '27,800',  aug: '30,200',  status: 'OK',       category: 'Other'     },
  { code: '7004KWP886-55', description: 'Motor Winding Wire',       may: '156,000', jun: '162,000', jul: '158,000', aug: '170,000', status: 'Low',      category: 'Copper'    },
  { code: '7009KWP886-40', description: 'Insulation Foam',          may: '44,000',  jun: '46,500',  jul: '43,000',  aug: '47,800',  status: 'OK',       category: 'Other'     },
];

type ModalCell = { code: string; description: string; month: string; period: string };

// ── Row Detail Drill-Down ──────────────────────────────────────────────────────

type DrillMonth = {
  period: string;
  required: string;
  onHand: string;
  openPO: string;
  planned: string;
  net: string;
  netOk: boolean;
};

type DrillDetail = {
  vendor: string;
  vendorCode: string;
  unit: string;
  leadTime: string;
  poReleaseDate: string;
  months: DrillMonth[];
  convertPR?: string;
};

const DRILL_DETAILS: Record<string, DrillDetail> = {
  '7004KWP886-10': {
    vendor: 'Thai Rubber Industries Co., Ltd.', vendorCode: '320145',
    unit: 'PC', leadTime: '14 days', poReleaseDate: '2026-05-12',
    months: [
      { period: 'May 2026', required: '89,000', onHand: '45,000', openPO: '44,000', planned: '0',    net: '0',  netOk: true  },
      { period: 'Jun 2026', required: '92,000', onHand: '12,000', openPO: '80,000', planned: '0',    net: '0',  netOk: true  },
      { period: 'Jul 2026', required: '88,500', onHand: '8,000',  openPO: '80,500', planned: '0',    net: '0',  netOk: true  },
      { period: 'Aug 2026', required: '91,000', onHand: '5,000',  openPO: '86,000', planned: '0',    net: '0',  netOk: true  },
    ],
  },
  '7004KWP886-21': {
    vendor: 'Shindengen Thailand Co., Ltd.', vendorCode: '410822',
    unit: 'PC', leadTime: '45 days', poReleaseDate: '2026-04-02',
    months: [
      { period: 'May 2026', required: '45,825', onHand: '12,000', openPO: '20,000', planned: '0',    net: '-13,825', netOk: false },
      { period: 'Jun 2026', required: '47,000', onHand: '0',      openPO: '30,000', planned: '17,000', net: '0',  netOk: true  },
      { period: 'Jul 2026', required: '44,500', onHand: '0',      openPO: '44,500', planned: '0',    net: '0',  netOk: true  },
      { period: 'Aug 2026', required: '46,200', onHand: '0',      openPO: '46,200', planned: '0',    net: '0',  netOk: true  },
    ],
    convertPR: 'PL-2026-05-0091',
  },
  '7009KWP886-29': {
    vendor: 'บริษัท บางไทร อุตสาหกรรม จำกัด', vendorCode: '210947',
    unit: 'KG', leadTime: '30 days', poReleaseDate: '2026-04-25',
    months: [
      { period: 'May 2026', required: '220,000', onHand: '25,000', openPO: '180,000', planned: '15,000', net: '0', netOk: true },
      { period: 'Jun 2026', required: '195,000', onHand: '0',      openPO: '195,000', planned: '0',     net: '0', netOk: true },
      { period: 'Jul 2026', required: '240,000', onHand: '0',      openPO: '200,000', planned: '40,000', net: '0', netOk: true },
      { period: 'Aug 2026', required: '210,000', onHand: '0',      openPO: '210,000', planned: '0',     net: '0', netOk: true },
    ],
    convertPR: 'PL-2026-05-0045',
  },
  '7004KWP886-31': {
    vendor: 'Novelis Thailand Ltd.', vendorCode: '330561',
    unit: 'KG', leadTime: '21 days', poReleaseDate: '2026-05-05',
    months: [
      { period: 'May 2026', required: '634,000', onHand: '200,000', openPO: '400,000', planned: '34,000', net: '0',    netOk: true  },
      { period: 'Jun 2026', required: '580,000', onHand: '0',       openPO: '500,000', planned: '60,000', net: '0',    netOk: true  },
      { period: 'Jul 2026', required: '620,000', onHand: '0',       openPO: '580,000', planned: '40,000', net: '0',    netOk: true  },
      { period: 'Aug 2026', required: '590,000', onHand: '0',       openPO: '540,000', planned: '50,000', net: '0',    netOk: true  },
    ],
  },
  '7004KWP886-55': {
    vendor: 'Phelps Dodge (Thailand) Co., Ltd.', vendorCode: '331020',
    unit: 'KG', leadTime: '28 days', poReleaseDate: '2026-04-28',
    months: [
      { period: 'May 2026', required: '156,000', onHand: '60,000', openPO: '80,000', planned: '16,000', net: '0',     netOk: true  },
      { period: 'Jun 2026', required: '162,000', onHand: '0',      openPO: '120,000', planned: '42,000', net: '0',    netOk: true  },
      { period: 'Jul 2026', required: '158,000', onHand: '0',      openPO: '140,000', planned: '18,000', net: '0',    netOk: true  },
      { period: 'Aug 2026', required: '170,000', onHand: '0',      openPO: '150,000', planned: '20,000', net: '0',    netOk: true  },
    ],
  },
};

function getDrillDetail(row: MrpRow): DrillDetail {
  if (DRILL_DETAILS[row.code]) return DRILL_DETAILS[row.code];
  const MONTH_LABELS = ['May 2026', 'Jun 2026', 'Jul 2026', 'Aug 2026'];
  const vals = [row.may, row.jun, row.jul, row.aug];
  return {
    vendor: 'บริษัท บางไทร อุตสาหกรรม จำกัด', vendorCode: '210947',
    unit: 'PC', leadTime: '30 days', poReleaseDate: '2026-05-01',
    months: MONTH_LABELS.map((period, i) => {
      const req = vals[i] === '—' ? '0' : vals[i];
      return { period, required: req, onHand: '0', openPO: req, planned: '0', net: '0', netOk: true };
    }),
  };
}

function MrpRowDetailModal({ row, onClose }: { row: MrpRow; onClose: () => void }) {
  const detail = getDrillDetail(row);
  const [converting, setConverting] = useState(false);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={onClose}>
      <div
        className="relative w-full max-w-2xl rounded-xl bg-background border shadow-xl p-6 mx-4 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button onClick={onClose} className="absolute top-4 right-4 text-muted-foreground hover:text-foreground">
          <X className="h-5 w-5" />
        </button>

        {/* Header */}
        <div className="flex items-start gap-3 mb-5">
          <div className="flex-1">
            <h2 className="text-base font-semibold">Material Detail</h2>
            <p className="font-mono text-xs text-muted-foreground mt-0.5">{row.code}</p>
            <p className="text-sm mt-1">{row.description}</p>
          </div>
          <StatusBadge status={row.status} />
        </div>

        {/* Monthly breakdown */}
        <div className="mb-4">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground mb-2">Coverage May–Aug 2026 ({detail.unit})</p>
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-muted/40 border-b">
                  <th className="px-3 py-2 text-left font-medium">Period</th>
                  <th className="px-3 py-2 text-right font-medium">Required</th>
                  <th className="px-3 py-2 text-right font-medium">On Hand</th>
                  <th className="px-3 py-2 text-right font-medium">Open PO</th>
                  <th className="px-3 py-2 text-right font-medium">Planned</th>
                  <th className="px-3 py-2 text-right font-medium">Net</th>
                </tr>
              </thead>
              <tbody>
                {detail.months.map((m) => (
                  <tr key={m.period} className="border-b last:border-0 hover:bg-muted/20">
                    <td className="px-3 py-2 font-medium">{m.period}</td>
                    <td className="px-3 py-2 text-right font-mono text-red-600">-{m.required}</td>
                    <td className="px-3 py-2 text-right font-mono text-green-600">+{m.onHand}</td>
                    <td className="px-3 py-2 text-right font-mono text-green-600">+{m.openPO}</td>
                    <td className="px-3 py-2 text-right font-mono text-green-600">{m.planned !== '0' ? `+${m.planned}` : '—'}</td>
                    <td className={cn('px-3 py-2 text-right font-mono font-semibold', m.netOk ? 'text-green-700 dark:text-green-400' : 'text-red-600')}>
                      {m.net}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Procurement info */}
        <div className="rounded-lg bg-muted/40 p-3 text-xs space-y-1 mb-4">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Vendor</span>
            <span className="font-medium">{detail.vendor} ({detail.vendorCode})</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Lead Time</span>
            <span className="font-medium">{detail.leadTime}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Suggested PO Release</span>
            <span className="font-medium">{detail.poReleaseDate}</span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-2">
          {detail.convertPR && (
            <Button
              size="sm"
              variant={converting ? 'outline' : 'default'}
              className="text-xs"
              disabled={converting}
              onClick={() => setConverting(true)}
            >
              {converting ? `PR Created: ${detail.convertPR}` : `Convert to PR: ${detail.convertPR}`}
            </Button>
          )}
          <Button size="sm" variant="outline" className="text-xs" onClick={onClose}>Close</Button>
        </div>
      </div>
    </div>
  );
}

// ── Helpers ───────────────────────────────────────────────────────────────────

const STATUS_BADGE: Record<MrpStatus, string> = {
  OK:       'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300',
  Low:      'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
  Critical: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300',
};

function StatusBadge({ status }: { status: MrpStatus }) {
  return (
    <span className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium', STATUS_BADGE[status])}>
      {status}
    </span>
  );
}

// ── MRP Element Detail Modal ──────────────────────────────────────────────────

function MrpElementModal({ cell, onClose }: { cell: ModalCell; onClose: () => void }) {
  const isSteel29 = cell.code === '7009KWP886-29' && cell.month === 'may';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={onClose}>
      <div
        className="relative w-full max-w-lg rounded-xl bg-background border shadow-xl p-6 mx-4"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-muted-foreground hover:text-foreground"
        >
          <X className="h-5 w-5" />
        </button>

        <h2 className="text-base font-semibold mb-1">MRP Element Detail</h2>
        <p className="text-sm text-muted-foreground mb-4">
          {cell.code} — {cell.description}
        </p>

        {isSteel29 ? (
          <div className="space-y-4 text-sm">
            <div className="rounded-lg bg-muted/40 p-3">
              <p className="font-medium text-xs uppercase tracking-wide text-muted-foreground mb-2">Plant 1000 Rayong · Period: May 2026</p>
              <div className="space-y-1">
                <p className="font-semibold">Requirements</p>
                <div className="flex justify-between"><span>PR-2026-05-0123 WJ Production Order</span><span className="text-red-600 font-mono">-50,000 KG</span></div>
                <div className="flex justify-between"><span>Safety Stock minimum</span><span className="text-red-600 font-mono">-10,000 KG</span></div>
                <div className="flex justify-between font-semibold border-t pt-1 mt-1"><span>TOTAL REQUIREMENTS</span><span className="text-red-600 font-mono">-60,000 KG</span></div>
              </div>
            </div>
            <div className="rounded-lg bg-muted/40 p-3">
              <div className="space-y-1">
                <p className="font-semibold">Receipts</p>
                <div className="flex justify-between"><span>Current Stock (Apr 30)</span><span className="text-green-600 font-mono">+25,000 KG</span></div>
                <div className="flex justify-between"><span>Open PO 4500001234 (ETA May 8)</span><span className="text-green-600 font-mono">+20,000 KG</span></div>
                <div className="flex justify-between items-center">
                  <span>Planned Order PL-2026-05-0045</span>
                  <div className="flex items-center gap-2">
                    <span className="text-green-600 font-mono">+15,000 KG</span>
                    <button
                      className="text-xs bg-primary text-primary-foreground rounded px-2 py-0.5"
                      onClick={() => alert('Convert to PR: PL-2026-05-0045')}
                    >
                      Convert to PR
                    </button>
                  </div>
                </div>
                <div className="flex justify-between font-semibold border-t pt-1 mt-1"><span>TOTAL RECEIPTS</span><span className="text-green-600 font-mono">+60,000 KG</span></div>
              </div>
            </div>
            <div className="rounded-lg bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 p-3">
              <div className="flex justify-between font-semibold"><span>NET POSITION</span><span className="text-green-700 dark:text-green-400">0 KG ✅ Balanced</span></div>
            </div>
            <div className="rounded-lg bg-muted/40 p-3 text-xs space-y-1">
              <p><span className="text-muted-foreground">Suggested PO Release:</span> 2026-04-25</p>
              <p><span className="text-muted-foreground">Vendor:</span> บริษัท บางไทร อุตสาหกรรม จำกัด (210947)</p>
              <p><span className="text-muted-foreground">Lead Time:</span> 30 days · <span className="text-muted-foreground">Expected GR:</span> 2026-05-25</p>
            </div>
          </div>
        ) : (
          <div className="space-y-3 text-sm">
            <div className="rounded-lg bg-muted/40 p-3">
              <p className="font-medium text-xs uppercase tracking-wide text-muted-foreground mb-2">Period: {cell.period}</p>
              <div className="space-y-1">
                <div className="flex justify-between"><span>Requirements</span><span className="text-red-600 font-mono">-{cell.month === 'jun' ? '35,000' : '28,000'} KG</span></div>
                <div className="flex justify-between"><span>Current Stock</span><span className="text-green-600 font-mono">+{cell.month === 'jun' ? '20,000' : '15,000'} KG</span></div>
                <div className="flex justify-between"><span>Planned Orders</span><span className="text-green-600 font-mono">+{cell.month === 'jun' ? '15,000' : '13,000'} KG</span></div>
                <div className="flex justify-between font-semibold border-t pt-1"><span>Balance</span><span className="font-mono">0 KG</span></div>
              </div>
            </div>
            <div className="text-xs text-muted-foreground p-2 bg-muted/40 rounded">
              <p><span className="font-medium">Vendor:</span> บริษัท บางไทร อุตสาหกรรม จำกัด (210947)</p>
              <p className="mt-1"><span className="font-medium">Lead Time:</span> 30 days</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────

export function MrpRunResultsPage() {
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | MrpStatus>('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [sortKey, setSortKey] = useState<SortKey>('code');
  const [sortAsc, setSortAsc] = useState(true);
  const [modal, setModal] = useState<ModalCell | null>(null);
  const [detailRow, setDetailRow] = useState<MrpRow | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 500);
    return () => clearTimeout(t);
  }, []);

  const MONTH_LABELS: { key: keyof MrpRow; label: string; period: string }[] = [
    { key: 'may', label: 'May', period: 'May 2026' },
    { key: 'jun', label: 'Jun', period: 'Jun 2026' },
    { key: 'jul', label: 'Jul', period: 'Jul 2026' },
    { key: 'aug', label: 'Aug', period: 'Aug 2026' },
  ];

  const categories = ['All', 'Steel', 'Copper', 'Packaging', 'PCB', 'Other'];

  const filtered = MRP_ROWS.filter((r) => {
    if (statusFilter !== 'All' && r.status !== statusFilter) return false;
    if (categoryFilter !== 'All' && r.category !== categoryFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      if (!r.code.toLowerCase().includes(q) && !r.description.toLowerCase().includes(q)) return false;
    }
    return true;
  }).sort((a, b) => {
    let av = a[sortKey] as string;
    let bv = b[sortKey] as string;
    return sortAsc ? av.localeCompare(bv) : bv.localeCompare(av);
  });

  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortAsc(!sortAsc);
    else { setSortKey(key); setSortAsc(true); }
  }

  function SortIcon({ k }: { k: SortKey }) {
    if (sortKey !== k) return <ChevronUp className="h-3 w-3 opacity-30" />;
    return sortAsc ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />;
  }

  if (loading) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-10 w-96" />
        <div className="flex gap-3">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-8 w-48" />)}
        </div>
        <Skeleton className="h-[400px] w-full" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">MRP Run Results</h1>
          <p className="text-sm text-muted-foreground">Material Requirements Planning — Latest run output</p>
        </div>
        <div className="flex gap-2">
          <Button size="sm" onClick={() => { const t = document.createElement('div'); t.textContent = 'MRP re-run scheduled'; document.title = 'Re-running MRP...'; setTimeout(() => { document.title = 'MRP Run Results'; }, 2000); alert('MRP re-run has been scheduled. Results will be available in ~15 minutes.'); }}>
            <RefreshCw className="h-4 w-4 mr-1.5" /> Re-run MRP
          </Button>
          <Button size="sm" variant="outline" onClick={() => alert('Downloading MRP report...')}>
            <Download className="h-4 w-4 mr-1.5" /> Download Report
          </Button>
        </div>
      </div>

      {/* Info badges */}
      <div className="flex flex-wrap gap-2">
        {[
          { label: 'MRP Run: 2026-05-26 02:00 (auto-scheduled)', color: 'bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-900/20 dark:text-blue-300 dark:border-blue-800' },
          { label: 'Coverage: May–Aug 2026', color: 'bg-slate-50 text-slate-700 border-slate-200 dark:bg-slate-900/40 dark:text-slate-300 dark:border-slate-700' },
          { label: '245 Materials · 138 Planned POs · 3 Capacity Issues', color: 'bg-slate-50 text-slate-700 border-slate-200 dark:bg-slate-900/40 dark:text-slate-300 dark:border-slate-700' },
        ].map((b) => (
          <span key={b.label} className={cn('inline-flex items-center rounded-md border px-3 py-1 text-xs font-medium', b.color)}>
            {b.label}
          </span>
        ))}
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-4">
          <div className="flex flex-wrap gap-3 items-center">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search material..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="h-9 w-full rounded-md border bg-background pl-8 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-muted-foreground">Status:</span>
              {(['All', 'OK', 'Low', 'Critical'] as const).map((s) => (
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
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-muted-foreground">Category:</span>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="h-9 rounded-md border bg-background px-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              >
                {categories.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">
            Planned Requirements — {filtered.length} materials shown
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/40">
                  <th
                    className="px-4 py-3 text-left font-medium cursor-pointer hover:bg-muted/60 select-none"
                    onClick={() => toggleSort('code')}
                  >
                    <div className="flex items-center gap-1">Material Code <SortIcon k="code" /></div>
                  </th>
                  <th
                    className="px-4 py-3 text-left font-medium cursor-pointer hover:bg-muted/60 select-none"
                    onClick={() => toggleSort('description')}
                  >
                    <div className="flex items-center gap-1">Description <SortIcon k="description" /></div>
                  </th>
                  {MONTH_LABELS.map((m) => (
                    <th key={m.key} className="px-4 py-3 text-right font-medium">{m.label}</th>
                  ))}
                  <th
                    className="px-4 py-3 text-center font-medium cursor-pointer hover:bg-muted/60 select-none"
                    onClick={() => toggleSort('status')}
                  >
                    <div className="flex items-center justify-center gap-1">Status <SortIcon k="status" /></div>
                  </th>
                  <th className="px-4 py-3 text-center font-medium">Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((row) => (
                  <tr key={row.code} className="border-b hover:bg-muted/20 transition-colors">
                    <td className="px-4 py-3 font-mono text-xs">{row.code}</td>
                    <td className="px-4 py-3">{row.description}</td>
                    {MONTH_LABELS.map((m) => {
                      const val = row[m.key as keyof MrpRow] as string;
                      return (
                        <td
                          key={m.key}
                          className={cn(
                            'px-4 py-3 text-right font-mono text-xs',
                            val !== '—' ? 'cursor-pointer hover:bg-primary/10 hover:text-primary rounded' : 'text-muted-foreground'
                          )}
                          onClick={() => {
                            if (val !== '—') {
                              setModal({
                                code: row.code,
                                description: row.description,
                                month: m.key as string,
                                period: m.period,
                              });
                            }
                          }}
                        >
                          {val}
                        </td>
                      );
                    })}
                    <td className="px-4 py-3 text-center">
                      <StatusBadge status={row.status} />
                    </td>
                    <td className="px-4 py-3 text-center">
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 px-2 text-xs"
                        onClick={() => setDetailRow(row)}
                      >
                        Detail
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {modal && <MrpElementModal cell={modal} onClose={() => setModal(null)} />}
      {detailRow && <MrpRowDetailModal row={detailRow} onClose={() => setDetailRow(null)} />}
    </div>
  );
}
