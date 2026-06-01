'use client';

/**
 * CalculationTab — Step-by-step payment date calculation
 *
 * Supports three forecast paths:
 *   A) PO_BASED        — classic PO → Lead Time → GR → Billing → Pay Term
 *   B) MRP_PLANNED     — Requirement Date back-calculated through MRP master data
 *   C) HISTORICAL_PATTERN — recurring expense estimated from 12-month history
 */

import { Info, AlertTriangle, Factory, BarChart3, FileText } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { cn } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';
import { useShiftContext } from '@/contexts/shift-context';
import { usePartnerConfig } from '@/lib/queries/usePartnerConfigs';
import { enrichDocWithForecastSource } from './forecast-enrichment';
import type { DocumentItem, PartnerPaymentConfig } from '@cashflow/shared-types';
import type { SelectedPartner } from './gl-matrix.types';
import type { ShiftLog } from '@/contexts/shift-context';
import type { MrpData, HistoricalData } from './forecast-enrichment';

// ── Date helpers (re-exported for manual-shift-tab.tsx) ───────────────────────

function parseUTC(dateStr: string): Date {
  return new Date(dateStr + 'T00:00:00Z');
}

function fmtDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function addDaysToDate(dateStr: string, days: number): string {
  const d = parseUTC(dateStr);
  d.setUTCDate(d.getUTCDate() + days);
  return fmtDate(d);
}

export function daysBetween(from: string, to: string): number {
  const diff = parseUTC(to).getTime() - parseUTC(from).getTime();
  return Math.round(diff / 86_400_000);
}

export function displayTimestamp(iso: string): string {
  try {
    return new Date(iso).toLocaleString('th-TH', {
      year: 'numeric', month: 'short', day: 'numeric',
      hour: '2-digit', minute: '2-digit',
      timeZone: 'Asia/Bangkok',
    });
  } catch {
    return iso;
  }
}

function displayDate(dateStr: string): string {
  try {
    return parseUTC(dateStr).toLocaleDateString('th-TH', {
      year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC',
    });
  } catch {
    return dateStr;
  }
}

export function reasonLabel(code: string): string {
  switch (code) {
    case 'CASHFLOW_TIGHT': return 'Cash flow tight';
    case 'VENDOR_REQUEST': return 'Vendor request';
    case 'DISPUTE':        return 'Dispute';
    case 'OTHER':          return 'Other';
    default:               return code;
  }
}

// ── PO-based calc engine (Path A) ─────────────────────────────────────────────

type CalcStepsA = {
  poDate: string;
  poNumber: string;
  leadTimeDays: number;
  leadTimeSource: string;
  goodsReceiptDate: string;
  billingCycleDays: number;
  billingDate: string;
  payTermDays: number;
  payTermSource: string;
  payTermLabel: string;
  systemPayDate: string;
  finalPayDate: string;
  totalShiftDays: number;
  noConfig: boolean;
};

function computePoSteps(
  doc: DocumentItem,
  config: PartnerPaymentConfig | null | undefined,
  docShifts: ShiftLog[],
): CalcStepsA {
  const systemPayDate = doc.cashflow_date;
  const payTermDays   = config?.payment_term_days ?? 30;
  const noConfig      = !config;

  const docHash = doc.source_doc_no
    ? doc.source_doc_no.split('').reduce((h, c) => h * 31 + c.charCodeAt(0), 0)
    : 1234;
  const leadTimeDays    = 20 + (Math.abs(docHash) % 21);
  const billingDay      = config?.billing_day ?? 0;
  const billingCycleDays = billingDay === 0 ? 15 : Math.max(5, billingDay - 3);

  const billingDate     = addDaysToDate(systemPayDate, -payTermDays);
  const goodsReceiptDate = addDaysToDate(billingDate,  -billingCycleDays);
  const poDate          = addDaysToDate(goodsReceiptDate, -leadTimeDays);

  const poNum = `4500${String(Math.abs(docHash % 900000) + 100000).padStart(6, '0')}`;

  const totalShiftDays = docShifts.reduce((s, sh) => s + sh.daysAdded, 0);
  const finalPayDate   = totalShiftDays > 0
    ? addDaysToDate(systemPayDate, totalShiftDays)
    : systemPayDate;

  return {
    poDate, poNumber: poNum, leadTimeDays,
    leadTimeSource: 'PO_LINE',
    goodsReceiptDate, billingCycleDays, billingDate,
    payTermDays, payTermSource: noConfig ? 'DEFAULT' : 'VENDOR_MASTER',
    payTermLabel: `NET ${payTermDays}`,
    systemPayDate, finalPayDate, totalShiftDays, noConfig,
  };
}

// ── Main component ────────────────────────────────────────────────────────────

type CalculationTabProps = {
  configQ: ReturnType<typeof usePartnerConfig>;
  docs: DocumentItem[];
  selected: SelectedPartner;
};

export function CalculationTab({ configQ, docs }: CalculationTabProps) {
  const t = useTranslations('CashflowGL');
  const { getDocShifts } = useShiftContext();

  if (configQ.isLoading) {
    return (
      <div className="space-y-3 p-1">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  const firstDoc = docs[0] ?? null;
  if (!firstDoc) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 py-10 text-center">
        <Info className="h-8 w-8 text-muted-foreground/40" />
        <p className="text-sm text-muted-foreground">{t('calcNoDocuments')}</p>
      </div>
    );
  }

  const cfg = configQ.data?.data ?? null;
  const enriched = enrichDocWithForecastSource(firstDoc, cfg);
  const docShifts = getDocShifts(firstDoc.source_doc_no ?? '');

  return (
    <div className="space-y-4">
      {/* Header row */}
      <div className="flex items-center justify-between">
        <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-bold">
          {t('calcTitle')}
        </p>
        {docs.length > 1 && (
          <span className="text-[10px] text-muted-foreground bg-muted rounded px-1.5 py-0.5">
            {t('calcShowingFirst', { n: docs.length })}
          </span>
        )}
      </div>

      {/* No-config warning */}
      {!cfg && (
        <div className="flex items-start gap-2 rounded-md border border-amber-500/40 bg-amber-500/8 p-2.5">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
          <p className="text-[11px] text-amber-700 dark:text-amber-400">
            {t('calcNoConfig')} — {t('calcUsingDefault', { n: 30 })}
          </p>
        </div>
      )}

      {/* Doc reference pill */}
      <div className="rounded-md border bg-muted/30 px-3 py-2 text-[11px]">
        <span className="text-muted-foreground">{t('calcDocRef')}: </span>
        <span className="font-mono font-semibold">{firstDoc.source_doc_no || '—'}</span>
        <span className="mx-2 text-border">·</span>
        <span className="text-muted-foreground">{firstDoc.cashflow_date}</span>
      </div>

      {/* ── Path dispatch ──────────────────────────────────────────────────── */}

      {enriched.forecastSource === 'MRP_PLANNED' && enriched.mrp && (
        <MrpBasedSection mrp={enriched.mrp} docShifts={docShifts} t={t} />
      )}

      {enriched.forecastSource === 'HISTORICAL_PATTERN' && enriched.historical && (
        <HistoricalPatternSection hist={enriched.historical} docShifts={docShifts} t={t} />
      )}

      {enriched.forecastSource === 'PO_BASED' && (
        <PoBasedSection doc={firstDoc} cfg={cfg} docShifts={docShifts} t={t} />
      )}
    </div>
  );
}

// ── Path A — PO-Based ─────────────────────────────────────────────────────────

function PoBasedSection({
  doc, cfg, docShifts, t,
}: {
  doc: DocumentItem;
  cfg: PartnerPaymentConfig | null;
  docShifts: ShiftLog[];
  t: ReturnType<typeof useTranslations<'CashflowGL'>>;
}) {
  const steps = computePoSteps(doc, cfg, docShifts);
  return (
    <div className="space-y-0">
      <CalcStep number={1} icon="📄"
        label={t('calcPoDate')}
        date={steps.poDate}
        sub={`${t('calcPoNumber')}: ${steps.poNumber}`}
        first />

      <CalcAdd label={t('calcLeadTimePo')} days={steps.leadTimeDays}
        sub={t('calcLeadTimeSource', { src: steps.leadTimeSource })} />

      <CalcStep number={2} icon="🏭" label={t('calcGoodsReceipt')} date={steps.goodsReceiptDate} />

      <CalcAdd label={t('calcBillingCycle')} days={steps.billingCycleDays}
        sub={t('calcBillingCycleSub')} />

      <CalcStep number={3} icon="🗓" label={t('calcBillingDate')} date={steps.billingDate} />

      <CalcAdd
        label={`${t('calcPaymentTermLabel')}: ${steps.payTermLabel}`}
        days={steps.payTermDays}
        sub={t('calcPaymentTermSource', { src: steps.payTermSource })}
        highlight="blue" />

      <CalcStep number={4} icon="✅" label={t('calcSystemPayDate')}
        date={steps.systemPayDate} highlight="primary"
        last={docShifts.length === 0} />

      <ManualShiftRows docShifts={docShifts} systemPayDate={steps.systemPayDate}
        finalPayDate={steps.finalPayDate} totalShiftDays={steps.totalShiftDays} t={t}
        startStep={5} />
    </div>
  );
}

// ── Path B — MRP-Based ────────────────────────────────────────────────────────

function MrpBasedSection({
  mrp, docShifts, t,
}: {
  mrp: MrpData;
  docShifts: ShiftLog[];
  t: ReturnType<typeof useTranslations<'CashflowGL'>>;
}) {
  const isOverdue = mrp.poStatus === 'OVERDUE';

  // Shift totals
  const totalShiftDays = docShifts.reduce((s, sh) => s + sh.daysAdded, 0);
  const finalPayDate   = totalShiftDays > 0
    ? addDaysToDate(mrp.systemCalculatedPayDate, totalShiftDays)
    : mrp.systemCalculatedPayDate;

  const reqSourceLabel =
    mrp.requirementSource === 'PRODUCTION_ORDER' ? 'Production Order' :
    mrp.requirementSource === 'SAFETY_STOCK'     ? 'Safety Stock'     : 'Sales Order';

  return (
    <div className="space-y-3">
      {/* Material info card */}
      <div className="rounded-md border border-amber-400/30 bg-amber-50/40 dark:bg-amber-900/10 px-3 py-2 text-[11px] space-y-0.5">
        <div className="flex items-center gap-1.5 font-semibold text-amber-800 dark:text-amber-300">
          <Factory className="h-3.5 w-3.5" />
          {t('calcMrpMaterial')}: {mrp.materialCode}
          <span className="font-normal text-amber-700/80 dark:text-amber-400/80">({mrp.materialDesc})</span>
        </div>
        <div className="text-muted-foreground flex flex-wrap gap-x-3">
          <span>{t('calcMrpPlant')}: {mrp.plantCode}</span>
          <span>{t('calcMrpPlannedOrder')}: {mrp.plannedOrderNo}</span>
          <span>{t('calcMrpQty')}: {mrp.plannedQty.toLocaleString()} {mrp.plannedUOM}</span>
        </div>
      </div>

      {/* MRP OVERDUE warning */}
      {isOverdue && (
        <div className="flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/8 p-2.5">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-destructive" />
          <p className="text-[11px] text-destructive">{t('calcMrpOverdueWarning')}</p>
        </div>
      )}

      {/* Timeline */}
      <div className="space-y-0">
        <CalcStep number={1} icon="🎯"
          label={t('calcMrpRequirementDate')}
          date={mrp.requirementDate}
          sub={`${t('calcMrpRequirementSrc')} · ${reqSourceLabel}: ${mrp.productionOrderRef}`}
          first />

        <CalcAdd
          label={`${t('calcMrpPlannedDelivery')} (APLFZ)`}
          days={-mrp.plannedDeliveryDays}
          sub={`${t('calcMrpDeliverySource', { src: mrp.plannedDeliverySource })} · ${mrp.vendorName} (${mrp.vendorNo})`} />

        <CalcAdd
          label={`${t('calcMrpGrProcessing')} (WEBAZ)`}
          days={-mrp.grProcessingDays}
          sub={t('calcMrpGrSource')} />

        <CalcStep number={2}
          icon={isOverdue ? '⚠️' : '📋'}
          label={t('calcMrpSuggestedPo')}
          date={mrp.suggestedPOReleaseDate}
          sub={isOverdue ? t('calcMrpPoStatusOverdue') : t('calcMrpPoStatusNotReleased')}
          highlight={isOverdue ? 'danger' : undefined} />

        <CalcAdd
          label={t('calcMrpAfterPo')}
          days={mrp.plannedDeliveryDays} />

        <CalcStep number={3} icon="🏭"
          label={t('calcMrpExpectedGr')}
          date={mrp.expectedGRDate} />

        <CalcAdd
          label={t('calcBillingCycle')}
          days={mrp.billingCycleDays}
          sub={t('calcBillingCycleSub')} />

        <CalcStep number={4} icon="🗓"
          label={t('calcMrpExpectedBilling')}
          date={mrp.expectedBillingDate} />

        <CalcAdd
          label={`${t('calcPaymentTermLabel')}: ${mrp.paymentTerm}`}
          days={mrp.paymentTermDays}
          sub={t('calcPaymentTermSource', { src: mrp.paymentTermSource })}
          highlight="blue" />

        <CalcStep number={5} icon="✅"
          label={t('calcMrpPayDate')}
          date={mrp.systemCalculatedPayDate}
          highlight="primary"
          last={docShifts.length === 0} />

        <ManualShiftRows docShifts={docShifts} systemPayDate={mrp.systemCalculatedPayDate}
          finalPayDate={finalPayDate} totalShiftDays={totalShiftDays} t={t}
          startStep={6} />
      </div>

      {/* MRP note */}
      <div className="flex items-start gap-2 rounded-md border border-amber-400/30 bg-amber-50/30 dark:bg-amber-900/10 p-2.5">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
        <p className="text-[11px] text-amber-700 dark:text-amber-400">{t('calcMrpNote')}</p>
      </div>
    </div>
  );
}

// ── Path C — Historical Pattern ───────────────────────────────────────────────

function HistoricalPatternSection({
  hist, docShifts, t,
}: {
  hist: HistoricalData;
  docShifts: ShiftLog[];
  t: ReturnType<typeof useTranslations<'CashflowGL'>>;
}) {
  const totalShiftDays = docShifts.reduce((s, sh) => s + sh.daysAdded, 0);
  const finalPayDate   = totalShiftDays > 0
    ? addDaysToDate(hist.estimatedPayDate, totalShiftDays)
    : hist.estimatedPayDate;
  const confidencePct  = Math.round(hist.confidence * 100);

  return (
    <div className="space-y-3">
      {/* Info bar */}
      <div className="rounded-md border border-slate-400/30 bg-slate-50/40 dark:bg-slate-900/10 px-3 py-2 text-[11px] space-y-0.5">
        <div className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-300">
          <BarChart3 className="h-3.5 w-3.5" />
          {t('calcHistAnalysis')}
        </div>
        <div className="text-muted-foreground">
          {t('calcHistAvgDay', { day: hist.avgPayDay })}
          <span className="mx-2">·</span>
          {t('calcHistStdDev', { n: hist.stdDev })}
          <span className="mx-2">·</span>
          {t('calcHistSampleSize', { n: hist.sampleSize })}
        </div>
      </div>

      {/* Timeline */}
      <div className="space-y-0">
        <CalcStep number={1} icon="📅"
          label={t('calcHistRefPeriod')}
          date={hist.referenceMonth}
          first />

        <CalcAdd
          label={t('calcHistAnalysisStep')}
          days={hist.avgPayDay - 1}
          sub={`${t('calcHistAvgDay', { day: hist.avgPayDay })} (σ = ±${hist.stdDev}d)`} />

        <CalcStep number={2} icon="✅"
          label={t('calcHistEstPayDate')}
          date={hist.estimatedPayDate}
          sub={`${t('calcHistConfidence', { pct: confidencePct })} · ${t('calcHistNote', { n: hist.sampleSize })}`}
          highlight="primary"
          last={docShifts.length === 0} />

        <ManualShiftRows docShifts={docShifts} systemPayDate={hist.estimatedPayDate}
          finalPayDate={finalPayDate} totalShiftDays={totalShiftDays} t={t}
          startStep={3} />
      </div>
    </div>
  );
}

// ── Shared: Manual shift rows ─────────────────────────────────────────────────

function ManualShiftRows({
  docShifts, systemPayDate: _sp, finalPayDate, totalShiftDays, t, startStep,
}: {
  docShifts: ShiftLog[];
  systemPayDate: string;
  finalPayDate: string;
  totalShiftDays: number;
  t: ReturnType<typeof useTranslations<'CashflowGL'>>;
  startStep: number;
}) {
  if (docShifts.length === 0) return null;
  return (
    <>
      <div className="ml-4 my-1 pl-8 text-[10px] text-muted-foreground italic border-l-2 border-dashed border-purple-400/50">
        {t('calcManualShiftsBelow')}
      </div>
      {docShifts.map((sh, i) => (
        <CalcAdd
          key={sh.shiftId}
          label={`${t('calcManualShift')} #${sh.sequence} (${sh.shiftedBy}, ${displayTimestamp(sh.shiftedAt)})`}
          days={sh.daysAdded}
          sub={reasonLabel(sh.reasonCode) + (sh.reasonNote ? ` — ${sh.reasonNote}` : '')}
          highlight="purple"
          last={i === docShifts.length - 1}
        />
      ))}
      <CalcStep
        number={startStep}
        icon="⭐"
        label={t('calcFinalPayDate')}
        date={finalPayDate}
        highlight="purple"
        last
        totalShiftDays={totalShiftDays}
      />
    </>
  );
}

// ── Step sub-components ───────────────────────────────────────────────────────

type CalcStepProps = {
  number: number;
  icon: string;
  label: string;
  date: string;
  sub?: string;
  first?: boolean;
  last?: boolean;
  highlight?: 'primary' | 'purple' | 'danger';
  totalShiftDays?: number;
};

function CalcStep({ number, icon, label, date, sub, last, highlight, totalShiftDays }: CalcStepProps) {
  const isPurple  = highlight === 'purple';
  const isPrimary = highlight === 'primary';
  const isDanger  = highlight === 'danger';

  return (
    <div className="flex items-start gap-3">
      <div className="flex flex-col items-center shrink-0">
        <div className={cn(
          'flex h-8 w-8 items-center justify-center rounded-full text-sm ring-2',
          isPurple  && 'bg-purple-100 dark:bg-purple-900/40 ring-purple-400/60',
          isPrimary && 'bg-primary/15 ring-primary/40',
          isDanger  && 'bg-destructive/10 ring-destructive/40',
          !highlight && 'bg-muted ring-border/60',
        )}>
          {icon}
        </div>
        {!last && <div className="w-px flex-1 bg-border min-h-[20px] mt-1" />}
      </div>
      <div className="pt-1 pb-3 flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className={cn(
              'text-[10px] font-bold rounded px-1 py-0.5 shrink-0',
              isPurple  ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/50 dark:text-purple-300'
                        : isPrimary ? 'bg-primary/10 text-primary'
                        : isDanger  ? 'bg-destructive/10 text-destructive'
                        : 'bg-muted text-muted-foreground',
            )}>
              [{number}]
            </span>
            <p className={cn(
              'text-xs font-semibold truncate',
              isPurple  && 'text-purple-700 dark:text-purple-300',
              isPrimary && 'text-primary',
              isDanger  && 'text-destructive',
              !highlight && 'text-foreground',
            )}>
              {label}
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {totalShiftDays !== undefined && totalShiftDays > 0 && (
              <span className="text-[10px] bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300 rounded px-1.5 py-0.5 font-mono">
                +{totalShiftDays}d total
              </span>
            )}
            <span className={cn(
              'font-mono text-xs font-bold tabular-nums',
              isPurple  && 'text-purple-700 dark:text-purple-300',
              isPrimary && 'text-primary',
              isDanger  && 'text-destructive',
              !highlight && 'text-foreground',
            )}>
              {date}
            </span>
            {highlight && <span className="text-sm">{isPurple ? '⭐' : isDanger ? '⚠️' : '✓'}</span>}
          </div>
        </div>
        {sub && <p className="mt-0.5 text-[10px] text-muted-foreground pl-6 truncate">{sub}</p>}
      </div>
    </div>
  );
}

type CalcAddProps = {
  label: string;
  days: number;
  sub?: string;
  highlight?: 'blue' | 'purple';
  last?: boolean;
};

function CalcAdd({ label, days, sub, highlight }: CalcAddProps) {
  const sign = days < 0 ? '−' : '+';
  const absDays = Math.abs(days);

  return (
    <div className="flex items-start gap-3 py-0.5">
      <div className="flex flex-col items-center shrink-0 w-8">
        <div className={cn('w-px flex-1 min-h-[8px]',
          highlight === 'purple' ? 'bg-purple-400/50' : 'bg-border')} />
        <div className={cn(
          'h-4 w-4 rounded-sm flex items-center justify-center text-[9px] font-bold',
          highlight === 'blue'   && 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
          highlight === 'purple' && 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300',
          !highlight             && 'bg-muted text-muted-foreground',
        )}>
          {sign}
        </div>
        <div className={cn('w-px flex-1 min-h-[8px]',
          highlight === 'purple' ? 'bg-purple-400/50' : 'bg-border')} />
      </div>
      <div className="flex-1 min-w-0 py-0.5">
        <div className="flex items-center justify-between gap-2">
          <p className={cn(
            'text-[11px] truncate',
            highlight === 'blue'   && 'text-blue-700 dark:text-blue-300',
            highlight === 'purple' && 'text-purple-700 dark:text-purple-300',
            !highlight             && 'text-muted-foreground',
          )}>
            {label}
          </p>
          <span className={cn(
            'font-mono text-[11px] font-semibold shrink-0',
            highlight === 'blue'   && 'text-blue-700 dark:text-blue-300',
            highlight === 'purple' && 'text-purple-700 dark:text-purple-300',
            !highlight             && 'text-muted-foreground',
          )}>
            {sign} {absDays} วัน
          </span>
        </div>
        {sub && <p className="text-[10px] text-muted-foreground/70 truncate">{sub}</p>}
      </div>
    </div>
  );
}

// ── Forecast source badge (used by DocumentPopup header) ──────────────────────

export type ForecastSourceBadge = {
  source: 'PO_BASED' | 'MRP_PLANNED' | 'HISTORICAL_PATTERN';
  isOverdue: boolean;
};

export function getDocForecastBadge(
  doc: DocumentItem,
  config?: PartnerPaymentConfig | null,
): ForecastSourceBadge {
  const enriched = enrichDocWithForecastSource(doc, config);
  return {
    source: enriched.forecastSource,
    isOverdue: enriched.mrp?.poStatus === 'OVERDUE',
  };
}

export { FileText, Factory, BarChart3 };
