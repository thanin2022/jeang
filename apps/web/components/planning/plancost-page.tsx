'use client';

import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

// ── Constants ────────────────────────────────────────────────────────────────

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

// Revenue by month (THB millions)
const REVENUE_M = [245, 258, 290, 289, 268, 272, 265, 278, 282, 295, 301, 285];

// Ratios
const DM_RATIO = 0.58;
const DL_RATIO = 0.08;
const OH_RATIO = 0.12;
const SGA_RATIO = 0.06;
const DEP_M = 18;
const TAX_RATE = 0.20;

// Variance vs plan (Jan-Apr only)
const REV_VARIANCE = [-1.2, 0.8, 2.1, -0.5];
const DM_VARIANCE  = [1.8, -0.3, 3.2, 0.7];

// Family DM percentages of total revenue
const FAMILY_PCTS: Record<string, number> = {
  'AW':      0.748,
  'AE/AEL':  0.045,
  'CA':      0.0095,
  'BA':      0.0108,
  'CB':      0.029,
};

const TOP5_FAMILIES = ['AW', 'AE/AEL', 'CA', 'BA', 'CB'];

// DL workers / rate
const DL_WORKERS_JAN_APR = 320;
const DL_WORKERS_MAY_DEC = 340;
const DL_RATE = 125;          // THB/hr
const DL_DAYS_PM = 22;
const DL_HRS_PD = 8;

// OH
const IDL_WORKERS = 85;
const IDL_RATE = 95;           // THB/hr
const ENERGY_M = 18;
const OH_OTHER_M = 8.5;

// SG&A
const SALES_M = 22;
const GA_M = 18;
const SGA_OTHER_M = 6;

// ── Helpers ──────────────────────────────────────────────────────────────────

function fmtM(v: number, dp = 1): string {
  return v.toFixed(dp);
}

function varianceBadge(pct: number) {
  const abs = Math.abs(pct);
  const color = abs > 5 ? 'bg-red-100 text-red-700' : abs >= 2 ? 'bg-amber-100 text-amber-700' : 'bg-green-100 text-green-700';
  const sign = pct >= 0 ? '+' : '';
  return (
    <span className={cn('text-xs px-1.5 py-0.5 rounded font-medium ml-1', color)}>
      {sign}{pct.toFixed(1)}%
    </span>
  );
}

// ── BOM Modal ────────────────────────────────────────────────────────────────

function BOMModal({ family, month, onClose }: { family: string; month: string; onClose: () => void }) {
  const isAW = family === 'AW';
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-background rounded-xl border shadow-xl w-full max-w-md p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold">BOM Cost Breakdown — {family} {month}</h3>
          <button type="button" onClick={onClose}><X className="h-4 w-4" /></button>
        </div>
        {isAW && month === 'Mar' ? (
          <>
            <div className="rounded-lg bg-muted/40 p-3 mb-4 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Qty</span>
                <span className="font-medium">45,825 units</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Unit cost</span>
                <span className="font-medium">฿1,850</span>
              </div>
              <div className="flex justify-between border-t mt-2 pt-2 font-semibold">
                <span>Total DM Cost</span>
                <span>฿84,776,250</span>
              </div>
            </div>
            <div className="space-y-2">
              {[
                { label: 'Steel', pct: 38, color: 'bg-blue-400' },
                { label: 'Copper', pct: 33, color: 'bg-orange-400' },
                { label: 'Motor parts', pct: 18, color: 'bg-green-400' },
                { label: 'Bearings', pct: 7, color: 'bg-purple-400' },
                { label: 'Other', pct: 4, color: 'bg-gray-400' },
              ].map((item) => (
                <div key={item.label} className="flex items-center gap-2">
                  <div className="w-24 text-xs text-muted-foreground">{item.label}</div>
                  <div className="flex-1 bg-muted rounded-full h-2">
                    <div className={cn('h-2 rounded-full', item.color)} style={{ width: `${item.pct}%` }} />
                  </div>
                  <div className="w-8 text-xs text-right font-medium">{item.pct}%</div>
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="text-sm text-muted-foreground">
            BOM detail for {family} {month}: click AW March for full breakdown.
            <div className="mt-3 rounded-lg bg-muted/40 p-3">
              <div className="font-medium text-sm text-foreground mb-1">Summary</div>
              <div className="flex justify-between text-xs"><span>Family</span><span>{family}</span></div>
              <div className="flex justify-between text-xs"><span>Month</span><span>{month}</span></div>
              <div className="flex justify-between text-xs"><span>Approx. DM Share</span><span>{((FAMILY_PCTS[family] ?? 0.02) * 100).toFixed(1)}% of Revenue</span></div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Tab 1: P&L Summary ───────────────────────────────────────────────────────

function PLSummary() {
  const rows = MONTHS.map((_, i) => {
    const rev = REVENUE_M[i];
    const dm  = rev * DM_RATIO;
    const dl  = rev * DL_RATIO;
    const oh  = rev * OH_RATIO;
    const gp  = rev - dm - dl - oh;
    const sga = rev * SGA_RATIO;
    const ebitda = gp - sga;
    const dep = DEP_M;
    const preTax = ebitda - dep;
    const tax = preTax > 0 ? preTax * TAX_RATE : 0;
    const np  = preTax - tax;
    return { rev, dm, dl, oh, gp, sga, ebitda, dep, tax, np };
  });

  const totals = {
    rev:    rows.reduce((s, r) => s + r.rev, 0),
    dm:     rows.reduce((s, r) => s + r.dm, 0),
    dl:     rows.reduce((s, r) => s + r.dl, 0),
    oh:     rows.reduce((s, r) => s + r.oh, 0),
    gp:     rows.reduce((s, r) => s + r.gp, 0),
    sga:    rows.reduce((s, r) => s + r.sga, 0),
    ebitda: rows.reduce((s, r) => s + r.ebitda, 0),
    dep:    rows.reduce((s, r) => s + r.dep, 0),
    tax:    rows.reduce((s, r) => s + r.tax, 0),
    np:     rows.reduce((s, r) => s + r.np, 0),
  };

  type RowDef = {
    key: keyof typeof totals;
    label: string;
    bold?: boolean;
    negative?: boolean;
    pctOfRev?: number;
  };

  const rowDefs: RowDef[] = [
    { key: 'rev',    label: 'Revenue',          bold: true,  pctOfRev: 100    },
    { key: 'dm',     label: 'Direct Material',  negative: true, pctOfRev: 58 },
    { key: 'dl',     label: 'Direct Labor',     negative: true, pctOfRev: 8  },
    { key: 'oh',     label: 'Overhead',         negative: true, pctOfRev: 12 },
    { key: 'gp',     label: 'Gross Profit',     bold: true,  pctOfRev: 22     },
    { key: 'sga',    label: 'SG&A',             negative: true, pctOfRev: 6  },
    { key: 'ebitda', label: 'EBITDA',           bold: true,  pctOfRev: 16     },
    { key: 'dep',    label: 'Depreciation',     negative: true               },
    { key: 'tax',    label: 'Tax (20%)',        negative: true               },
    { key: 'np',     label: 'Net Profit',       bold: true                   },
  ];

  return (
    <div className="overflow-x-auto rounded-lg border bg-card">
      <table className="w-full text-xs border-collapse">
        <thead className="border-b bg-muted/40">
          <tr>
            <th className="text-left py-2 px-3 font-medium text-muted-foreground sticky left-0 bg-muted/40 z-10" style={{ minWidth: 150 }}>
              Item (฿M)
            </th>
            {MONTHS.map((m, i) => (
              <th key={m} className="text-right py-2 px-2 font-medium text-muted-foreground whitespace-nowrap">
                <div>{m}</div>
                {i < 4 ? (
                  <div className="text-blue-500 font-normal text-xs">Actual</div>
                ) : (
                  <div className="text-amber-500 font-normal italic text-xs">Fcst</div>
                )}
              </th>
            ))}
            <th className="text-right py-2 px-2 font-medium text-muted-foreground border-l">Total</th>
            <th className="text-right py-2 px-3 font-medium text-muted-foreground">% Rev</th>
          </tr>
        </thead>
        <tbody>
          {rowDefs.map((def) => (
            <tr key={def.key} className={cn('border-b hover:bg-muted/20', def.bold && 'bg-muted/10')}>
              <td className={cn('py-2 px-3 sticky left-0 bg-background z-10', def.bold && 'font-bold bg-muted/10')}>
                {def.label}
              </td>
              {rows.map((r, i) => {
                const val = r[def.key];
                const isActual = i < 4;
                const varPct = def.key === 'rev' && isActual ? REV_VARIANCE[i]
                              : def.key === 'dm'  && isActual ? DM_VARIANCE[i]
                              : null;

                return (
                  <td
                    key={i}
                    className={cn(
                      'py-2 px-2 text-right',
                      def.negative && val > 0 ? 'text-foreground' : '',
                      def.bold && 'font-bold',
                      i >= 4 && 'italic text-muted-foreground',
                    )}
                  >
                    {fmtM(def.negative ? -val : val)}
                    {varPct !== null && varianceBadge(varPct)}
                  </td>
                );
              })}
              <td className={cn('py-2 px-2 text-right border-l', def.bold && 'font-bold')}>
                {fmtM(def.negative ? -totals[def.key] : totals[def.key])}
              </td>
              <td className="py-2 px-3 text-right text-muted-foreground">
                {def.pctOfRev !== undefined ? `${def.pctOfRev}%` : '-'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ── Tab 2: Direct Material ────────────────────────────────────────────────────

function DirectMaterial() {
  const [bomModal, setBomModal] = useState<{ family: string; month: string } | null>(null);

  return (
    <>
      <div className="overflow-x-auto rounded-lg border bg-card">
        <table className="w-full text-xs border-collapse">
          <thead className="border-b bg-muted/40">
            <tr>
              <th className="text-left py-2 px-3 font-medium text-muted-foreground sticky left-0 bg-muted/40 z-10" style={{ minWidth: 120 }}>
                Family
              </th>
              {MONTHS.map((m) => (
                <th key={m} className="text-right py-2 px-2 font-medium text-muted-foreground">{m}</th>
              ))}
              <th className="text-right py-2 px-2 font-medium text-muted-foreground border-l">Total</th>
            </tr>
          </thead>
          <tbody>
            {TOP5_FAMILIES.map((fam) => {
              const monthVals = REVENUE_M.map((rev) => rev * DM_RATIO * FAMILY_PCTS[fam]);
              const total = monthVals.reduce((s, v) => s + v, 0);
              return (
                <tr key={fam} className="border-b hover:bg-muted/20">
                  <td className="py-2 px-3 font-medium sticky left-0 bg-background z-10">{fam}</td>
                  {monthVals.map((v, i) => (
                    <td
                      key={i}
                      className="py-2 px-2 text-right cursor-pointer hover:bg-primary/10 rounded"
                      onClick={() => setBomModal({ family: fam, month: MONTHS[i] })}
                    >
                      {fmtM(v)}
                    </td>
                  ))}
                  <td className="py-2 px-2 text-right font-semibold border-l">{fmtM(total)}</td>
                </tr>
              );
            })}
            <tr className="border-b bg-muted/10 font-semibold">
              <td className="py-2 px-3 sticky left-0 bg-muted/10 z-10">Other</td>
              {REVENUE_M.map((rev, i) => {
                const topSum = TOP5_FAMILIES.reduce((s, fam) => s + rev * DM_RATIO * FAMILY_PCTS[fam], 0);
                const other = rev * DM_RATIO - topSum;
                return <td key={i} className="py-2 px-2 text-right">{fmtM(other)}</td>;
              })}
              <td className="py-2 px-2 text-right border-l">
                {fmtM(REVENUE_M.reduce((s, rev) => {
                  const topSum = TOP5_FAMILIES.reduce((ss, fam) => ss + rev * DM_RATIO * FAMILY_PCTS[fam], 0);
                  return s + rev * DM_RATIO - topSum;
                }, 0))}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted-foreground mt-1">Click any cell to view BOM cost breakdown. Values in ฿M.</p>
      {bomModal && <BOMModal family={bomModal.family} month={bomModal.month} onClose={() => setBomModal(null)} />}
    </>
  );
}

// ── Tab 3: Direct Labor ───────────────────────────────────────────────────────

function DirectLabor() {
  const rows = MONTHS.map((month, i) => {
    const workers = i < 4 ? DL_WORKERS_JAN_APR : DL_WORKERS_MAY_DEC;
    const hours = workers * DL_HRS_PD * DL_DAYS_PM;
    const total = (hours * DL_RATE) / 1_000_000;
    const planTotal = (DL_WORKERS_JAN_APR * DL_HRS_PD * DL_DAYS_PM * DL_RATE) / 1_000_000;
    const vsPlan = ((total - planTotal) / planTotal) * 100;
    return { month, workers, hours, total, vsPlan: i < 4 ? 0 : vsPlan };
  });

  return (
    <div className="overflow-x-auto rounded-lg border bg-card">
      <table className="w-full text-sm border-collapse">
        <thead className="border-b bg-muted/40">
          <tr>
            <th className="text-left py-2 px-3 font-medium text-muted-foreground">Month</th>
            <th className="text-right py-2 px-3 font-medium text-muted-foreground">Workers</th>
            <th className="text-right py-2 px-3 font-medium text-muted-foreground">DL Hours</th>
            <th className="text-right py-2 px-3 font-medium text-muted-foreground">Rate (฿/hr)</th>
            <th className="text-right py-2 px-3 font-medium text-muted-foreground">Total DL Cost (฿M)</th>
            <th className="text-right py-2 px-3 font-medium text-muted-foreground">vs Plan</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.month} className={cn('border-b hover:bg-muted/20', i < 4 ? '' : 'italic text-muted-foreground')}>
              <td className="py-2 px-3 font-medium text-foreground not-italic">{r.month}</td>
              <td className={cn('py-2 px-3 text-right', r.workers > DL_WORKERS_JAN_APR && 'text-amber-600 font-medium')}>
                {r.workers}
              </td>
              <td className="py-2 px-3 text-right">{r.hours.toLocaleString()}</td>
              <td className="py-2 px-3 text-right">{DL_RATE}</td>
              <td className="py-2 px-3 text-right font-medium text-foreground not-italic">{r.total.toFixed(2)}</td>
              <td className="py-2 px-3 text-right">
                {r.vsPlan === 0 ? (
                  <span className="text-xs text-green-600">on plan</span>
                ) : (
                  varianceBadge(r.vsPlan)
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="p-3 border-t text-xs text-muted-foreground">
        Cost center 10061112 · Rate ฿125/hr · +20 workers from May (Q3 peak demand)
      </div>
    </div>
  );
}

// ── Tab 4: Overhead ───────────────────────────────────────────────────────────

function Overhead() {
  const IDL_M = (IDL_WORKERS * DL_HRS_PD * DL_DAYS_PM * IDL_RATE) / 1_000_000;

  return (
    <div className="overflow-x-auto rounded-lg border bg-card">
      <table className="w-full text-sm border-collapse">
        <thead className="border-b bg-muted/40">
          <tr>
            <th className="text-left py-2 px-3 font-medium text-muted-foreground">Month</th>
            <th className="text-right py-2 px-3 font-medium text-muted-foreground">IDL Cost (฿M)</th>
            <th className="text-right py-2 px-3 font-medium text-muted-foreground">Energy (฿M)</th>
            <th className="text-right py-2 px-3 font-medium text-muted-foreground">Depreciation (฿M)</th>
            <th className="text-right py-2 px-3 font-medium text-muted-foreground">Other (฿M)</th>
            <th className="text-right py-2 px-3 font-medium text-muted-foreground border-l">Total OH (฿M)</th>
          </tr>
        </thead>
        <tbody>
          {MONTHS.map((month, i) => {
            const total = IDL_M + ENERGY_M + DEP_M + OH_OTHER_M;
            return (
              <tr key={month} className={cn('border-b hover:bg-muted/20', i >= 4 && 'italic text-muted-foreground')}>
                <td className="py-2 px-3 font-medium text-foreground not-italic">{month}</td>
                <td className="py-2 px-3 text-right">{IDL_M.toFixed(2)}</td>
                <td className="py-2 px-3 text-right">
                  {ENERGY_M.toFixed(1)}
                  <span className="text-xs text-muted-foreground ml-1">(KKC150109: ฿1.6M)</span>
                </td>
                <td className="py-2 px-3 text-right">{DEP_M.toFixed(1)}</td>
                <td className="py-2 px-3 text-right">{OH_OTHER_M.toFixed(1)}</td>
                <td className="py-2 px-3 text-right font-semibold border-l text-foreground not-italic">{total.toFixed(2)}</td>
              </tr>
            );
          })}
          <tr className="border-t bg-muted/10 font-semibold">
            <td className="py-2 px-3">Annual Total</td>
            <td className="py-2 px-3 text-right">{(IDL_M * 12).toFixed(1)}</td>
            <td className="py-2 px-3 text-right">{(ENERGY_M * 12).toFixed(0)}</td>
            <td className="py-2 px-3 text-right">{(DEP_M * 12).toFixed(0)}</td>
            <td className="py-2 px-3 text-right">{(OH_OTHER_M * 12).toFixed(0)}</td>
            <td className="py-2 px-3 text-right border-l">{((IDL_M + ENERGY_M + DEP_M + OH_OTHER_M) * 12).toFixed(0)}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

// ── Tab 5: SG&A ───────────────────────────────────────────────────────────────

function SGA() {
  return (
    <div className="overflow-x-auto rounded-lg border bg-card">
      <table className="w-full text-sm border-collapse">
        <thead className="border-b bg-muted/40">
          <tr>
            <th className="text-left py-2 px-3 font-medium text-muted-foreground">Month</th>
            <th className="text-right py-2 px-3 font-medium text-muted-foreground">Sales Salary (฿M)</th>
            <th className="text-right py-2 px-3 font-medium text-muted-foreground">Sales Expense (฿M)</th>
            <th className="text-right py-2 px-3 font-medium text-muted-foreground">G&A Salary (฿M)</th>
            <th className="text-right py-2 px-3 font-medium text-muted-foreground">G&A Other (฿M)</th>
            <th className="text-right py-2 px-3 font-medium text-muted-foreground border-l">Total SG&A (฿M)</th>
          </tr>
        </thead>
        <tbody>
          {MONTHS.map((month, i) => {
            const salesSalary = 16;
            const salesExpense = SALES_M - salesSalary;
            const gaSalary = 14;
            const gaOther = GA_M - gaSalary;
            const total = SALES_M + SGA_OTHER_M + GA_M;
            return (
              <tr key={month} className={cn('border-b hover:bg-muted/20', i >= 4 && 'italic text-muted-foreground')}>
                <td className="py-2 px-3 font-medium text-foreground not-italic">{month}</td>
                <td className="py-2 px-3 text-right">{salesSalary.toFixed(0)}</td>
                <td className="py-2 px-3 text-right">{salesExpense.toFixed(0)}</td>
                <td className="py-2 px-3 text-right">{gaSalary.toFixed(0)}</td>
                <td className="py-2 px-3 text-right">{gaOther.toFixed(0)}</td>
                <td className="py-2 px-3 text-right font-semibold border-l text-foreground not-italic">{total.toFixed(0)}</td>
              </tr>
            );
          })}
          <tr className="border-t bg-muted/10 font-semibold">
            <td className="py-2 px-3">Annual Total</td>
            <td className="py-2 px-3 text-right">{(16 * 12).toFixed(0)}</td>
            <td className="py-2 px-3 text-right">{((SALES_M - 16) * 12).toFixed(0)}</td>
            <td className="py-2 px-3 text-right">{(14 * 12).toFixed(0)}</td>
            <td className="py-2 px-3 text-right">{((GA_M - 14) * 12).toFixed(0)}</td>
            <td className="py-2 px-3 text-right border-l">{((SALES_M + SGA_OTHER_M + GA_M) * 12).toFixed(0)}</td>
          </tr>
        </tbody>
      </table>
      <div className="p-3 border-t text-xs text-muted-foreground space-y-0.5">
        <div>Sales cost center 10031000 · G&A cost center 10000000</div>
        <div>Other SG&A: ฿6M/month (marketing, freight, commissions)</div>
      </div>
    </div>
  );
}

// ── Main Component ─────────────────────────────────────────────────────────────

type TabId = 'pl' | 'dm' | 'dl' | 'oh' | 'sga';

const TABS: { id: TabId; label: string }[] = [
  { id: 'pl',  label: 'P&L Summary'      },
  { id: 'dm',  label: 'Direct Material'  },
  { id: 'dl',  label: 'Direct Labor'     },
  { id: 'oh',  label: 'Overhead'         },
  { id: 'sga', label: 'SG&A'             },
];

export function PlancostPage() {
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<TabId>('pl');

  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 500);
    return () => clearTimeout(t);
  }, []);

  const totalRev = REVENUE_M.reduce((s, v) => s + v, 0);
  const totalDM  = totalRev * DM_RATIO;
  const totalNP  = REVENUE_M.reduce((r, rev) => {
    const gp = rev - rev * DM_RATIO - rev * DL_RATIO - rev * OH_RATIO;
    const ebitda = gp - rev * SGA_RATIO;
    const preTax = ebitda - DEP_M;
    const tax = preTax > 0 ? preTax * TAX_RATE : 0;
    return r + preTax - tax;
  }, 0);

  if (loading) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-3 gap-4">
          {[1,2,3].map((i) => <Skeleton key={i} className="h-24 rounded-xl" />)}
        </div>
        <Skeleton className="h-80 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Plan Cost 2026</h1>
        <p className="text-sm text-muted-foreground">Planned cost of goods manufactured and overhead allocation</p>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-1 pt-4 px-4">
            <CardTitle className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Total Revenue</CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <div className="text-2xl font-bold">฿{totalRev.toFixed(0)}M</div>
            <div className="text-xs text-muted-foreground">Annual plan</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-1 pt-4 px-4">
            <CardTitle className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Direct Material</CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <div className="text-2xl font-bold">฿{totalDM.toFixed(0)}M</div>
            <div className="text-xs text-muted-foreground">58% of revenue</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-1 pt-4 px-4">
            <CardTitle className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Net Profit</CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <div className="text-2xl font-bold">฿{totalNP.toFixed(0)}M</div>
            <div className="text-xs text-muted-foreground">{((totalNP / totalRev) * 100).toFixed(1)}% margin</div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 rounded-lg border bg-muted p-1 w-fit">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={cn(
              'px-3 py-1.5 rounded text-sm font-medium transition-colors whitespace-nowrap',
              tab === t.id ? 'bg-background shadow-sm' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {tab === 'pl'  && <PLSummary />}
      {tab === 'dm'  && <DirectMaterial />}
      {tab === 'dl'  && <DirectLabor />}
      {tab === 'oh'  && <Overhead />}
      {tab === 'sga' && <SGA />}
    </div>
  );
}
