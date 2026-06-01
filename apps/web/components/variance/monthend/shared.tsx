'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

// ── Period types ───────────────────────────────────────────────────────────────

export type Period = '2026-01' | '2026-02' | '2026-03' | '2026-04';

export const PERIODS: { value: Period; label: string }[] = [
  { value: '2026-01', label: 'Jan 2026' },
  { value: '2026-02', label: 'Feb 2026' },
  { value: '2026-03', label: 'Mar 2026' },
  { value: '2026-04', label: 'Apr 2026' },
];

const STEP_COUNT = 10;

// ── varStatus helper ───────────────────────────────────────────────────────────

export function varStatus(pct: number): { emoji: string; textColor: string; bgColor: string } {
  const abs = Math.abs(pct);
  if (abs < 3) return { emoji: '🟢', textColor: 'text-green-700', bgColor: 'bg-green-50 dark:bg-green-950/20' };
  if (abs < 7) return { emoji: '🟡', textColor: 'text-amber-700', bgColor: 'bg-amber-50 dark:bg-amber-950/20' };
  if (abs < 15) return { emoji: '🟠', textColor: 'text-orange-700', bgColor: 'bg-orange-50 dark:bg-orange-950/20' };
  return { emoji: '🔴', textColor: 'text-red-700', bgColor: 'bg-red-50 dark:bg-red-950/20' };
}

// ── Formatters ─────────────────────────────────────────────────────────────────

export function fmtM(v: number): string {
  const sign = v >= 0 ? '+' : '';
  return `${sign}฿${(v / 1_000_000).toFixed(1)}M`;
}

export function fmtK(v: number): string {
  const abs = Math.abs(v);
  const sign = v >= 0 ? '+' : '-';
  if (abs >= 1_000_000) return `${sign}฿${(abs / 1_000_000).toFixed(1)}M`;
  return `${sign}฿${Math.round(abs / 1_000)}K`;
}

export function fmtPct(v: number): string {
  const sign = v >= 0 ? '+' : '';
  return `${sign}${v.toFixed(2)}%`;
}

// ── HeroStat ───────────────────────────────────────────────────────────────────

export function HeroStat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-lg font-bold">{value}</p>
    </div>
  );
}

// ── VarianceStatusBadge ────────────────────────────────────────────────────────

export function VarianceStatusBadge({ pct, label }: { pct: number; label?: string }) {
  const { emoji, textColor, bgColor } = varStatus(pct);
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold', bgColor, textColor)}>
      {emoji} {label ?? fmtPct(pct)}
    </span>
  );
}

// ── NotClosedBanner ────────────────────────────────────────────────────────────

export function NotClosedBanner({ period }: { period: string }) {
  const t = useTranslations('MonthEnd');
  return (
    <div className="flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-4 py-2 text-sm text-amber-800 dark:border-amber-700 dark:bg-amber-950/20 dark:text-amber-300">
      <span>⚠️</span>
      <span dangerouslySetInnerHTML={{ __html: t('notClosedMsg', { period: `<strong>${period}</strong>` }) }} />
    </div>
  );
}

// ── REASON_CATEGORIES ─────────────────────────────────────────────────────────

const REASON_CATEGORIES: Record<string, string[]> = {
  ppv: [
    'Market price increase',
    'Supplier surcharge / premium',
    'Emergency procurement (spot buy)',
    'Currency impact (FX)',
    'Quality upgrade / spec change',
    'Favorable negotiation / discount',
    'Blanket PO renegotiation',
    'Other – PPV',
  ],
  stock: [
    'Physical count error / Miscount',
    'Damage / Breakage in warehouse',
    'Shrinkage / Evaporation',
    'Mis-posting / System error',
    'Theft / Pilferage',
    'Expired / Obsolete',
    'Reclassification of stock',
    'Other – Stock',
  ],
  'material-usage': [
    'Scrap from sub-standard material',
    'Operator skill / Training issue',
    'Machine calibration / Setup',
    'Engineering change (BOM update)',
    'Batch material defect',
    'Over-issue / Under-issue',
    'Other – Material Usage',
  ],
  'production-order': [
    'Machine downtime / Breakdown',
    'Material shortage',
    'Labor overtime',
    'Rework / Repair',
    'Setup / Changeover time',
    'Engineering change',
    'Lot size deviation',
    'Other – Production Order',
  ],
  'scrap-yield': [
    'Incoming material defect',
    'Operator error',
    'Machine wear / Tooling issue',
    'Process parameter deviation',
    'Environmental / Humidity',
    'New product / Ramp-up losses',
    'Other – Scrap/Yield',
  ],
  default: [
    'Planned / Budgeted deviation',
    'One-time item',
    'Policy change',
    'External factor (market)',
    'Data / System error',
    'Other',
  ],
};

function getReasonCategories(varianceType: string): string[] {
  return REASON_CATEGORIES[varianceType] ?? REASON_CATEGORIES['default']!;
}

// ── Mock audit trail ───────────────────────────────────────────────────────────

const MOCK_AUDIT = [
  { date: '2026-05-01 08:42', user: 'somchai.p', reason: 'Market price increase', note: 'Steel global index up 6.3% in Q1. Confirmed with procurement.' },
  { date: '2026-04-30 16:15', user: 'finance.auto', reason: 'System auto-flag', note: 'Threshold exceeded >5% — auto-flagged for review.' },
];

// ── AnnotationModal ────────────────────────────────────────────────────────────

export function AnnotationModal({
  title,
  varianceType,
  onClose,
}: {
  title: string;
  varianceType: string;
  onClose: () => void;
}) {
  const t = useTranslations('MonthEnd');
  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState('');
  const [saved, setSaved] = useState(false);
  const categories = getReasonCategories(varianceType);

  function handleSave() {
    if (!reason) return;
    setSaved(true);
    setTimeout(() => {
      setSaved(false);
      onClose();
    }, 1200);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div className="w-full max-w-lg rounded-xl bg-white shadow-2xl dark:bg-gray-900" onClick={(e) => e.stopPropagation()}>
        <div className="border-b px-6 py-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-base">{t('annotModalTitle')} — {title}</h2>
            <button onClick={onClose} className="text-muted-foreground hover:text-foreground text-lg leading-none">✕</button>
          </div>
        </div>

        <div className="px-6 py-4 space-y-4">
          {/* Audit Trail */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">{t('annotAuditTrail')}</p>
            <div className="space-y-2 max-h-36 overflow-y-auto">
              {MOCK_AUDIT.map((a, i) => (
                <div key={i} className="rounded-lg border bg-muted/30 px-3 py-2 text-xs">
                  <div className="flex items-center justify-between mb-0.5">
                    <span className="font-medium">{a.user}</span>
                    <span className="text-muted-foreground">{a.date}</span>
                  </div>
                  <div className="font-semibold text-primary">{a.reason}</div>
                  <div className="text-muted-foreground">{a.note}</div>
                </div>
              ))}
            </div>
          </div>

          {/* New Annotation */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">{t('annotAddNew')}</p>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium mb-1">
                  {t('annotReasonLabel')} <span className="text-red-500">{t('annotRequired')}</span>
                </label>
                <select
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  <option value="">{t('annotReasonPh')}</option>
                  {categories.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">{t('annotNotesLabel')}</label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={3}
                  placeholder={t('annotNotesPh')}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t px-6 py-4">
          <Button variant="outline" size="sm" onClick={onClose}>{t('annotCancel')}</Button>
          <Button size="sm" onClick={handleSave} disabled={!reason}>
            {saved ? t('annotSaved') : t('annotSave')}
          </Button>
        </div>
      </div>
    </div>
  );
}

// ── RerunModal ─────────────────────────────────────────────────────────────────

function RerunModal({ period, onClose }: { period: string; onClose: () => void }) {
  const t = useTranslations('MonthEnd');
  const [step, setStep] = useState(0);
  const [done, setDone] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const RERUN_STEPS = [
    t('rerunStep1'), t('rerunStep2'), t('rerunStep3'), t('rerunStep4'), t('rerunStep5'),
    t('rerunStep6'), t('rerunStep7'), t('rerunStep8'), t('rerunStep9'), t('rerunStep10'),
  ];

  useEffect(() => {
    if (step < STEP_COUNT) {
      timerRef.current = setTimeout(() => setStep((s) => s + 1), 600);
    } else {
      setDone(true);
    }
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, [step]);

  const pct = Math.round((step / STEP_COUNT) * 100);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={done ? onClose : undefined}>
      <div className="w-full max-w-md rounded-xl bg-white shadow-2xl dark:bg-gray-900 p-6" onClick={(e) => e.stopPropagation()}>
        {!done ? (
          <>
            <h2 className="font-semibold text-base mb-1">{t('rerunTitle')}</h2>
            <p className="text-xs text-muted-foreground mb-4">
              {t('rerunPeriodLabel')} {PERIODS.find((p) => p.value === period)?.label ?? period}
            </p>
            <div className="space-y-3">
              {RERUN_STEPS.map((s, i) => (
                <div key={i} className="flex items-center gap-3 text-sm">
                  <span className={cn(
                    'flex h-5 w-5 items-center justify-center rounded-full text-xs font-bold',
                    i < step ? 'bg-green-500 text-white' : i === step ? 'bg-blue-500 text-white animate-pulse' : 'bg-muted text-muted-foreground',
                  )}>
                    {i < step ? '✓' : i + 1}
                  </span>
                  <span className={cn(i < step ? 'text-green-700 line-through' : i === step ? 'font-medium' : 'text-muted-foreground')}>
                    {s}
                  </span>
                </div>
              ))}
            </div>
            <div className="mt-4">
              <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                <div className="h-2 rounded-full bg-blue-500 transition-all duration-500" style={{ width: `${pct}%` }} />
              </div>
              <p className="mt-1 text-xs text-muted-foreground text-right">{pct}%</p>
            </div>
          </>
        ) : (
          <div className="text-center space-y-3">
            <div className="text-5xl">✅</div>
            <h2 className="font-semibold text-base">{t('rerunDoneTitle')}</h2>
            <p className="text-sm text-muted-foreground">
              {t('rerunDoneMsg')}<br />{t('rerunDoneUpdated')}
            </p>
            <Button onClick={onClose} className="w-full">{t('rerunClose')}</Button>
          </div>
        )}
      </div>
    </div>
  );
}

// ── MonthendHeader ─────────────────────────────────────────────────────────────

export function MonthendHeader({
  title,
  subtitle,
  period,
  onPeriodChange,
  varianceType,
}: {
  title: string;
  subtitle: string;
  period: Period;
  onPeriodChange: (p: Period) => void;
  varianceType: string;
}) {
  const t = useTranslations('MonthEnd');
  const [showRerun, setShowRerun] = useState(false);

  return (
    <>
      {showRerun && <RerunModal period={period} onClose={() => setShowRerun(false)} />}

      {/* Status banner */}
      <div className="flex items-center gap-2 rounded-lg bg-blue-50 px-4 py-2 text-xs text-blue-800 dark:bg-blue-950/30 dark:text-blue-300">
        <span>ℹ️</span>
        <span>
          {t('lastCalcLabel')} <strong>2026-05-01 02:15</strong> · {t('autoTrigger')}
        </span>
      </div>

      {/* Title row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
          <p className="text-sm text-muted-foreground">{subtitle}</p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={period}
            onChange={(e) => onPeriodChange(e.target.value as Period)}
            className="rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          >
            {PERIODS.map((p) => (
              <option key={p.value} value={p.value}>{p.label}</option>
            ))}
          </select>
          <Button variant="outline" size="sm" onClick={() => setShowRerun(true)}>
            🔄 {t('rerun')}
          </Button>
          <Button variant="outline" size="sm">
            ⬇ {t('export')}
          </Button>
        </div>
      </div>
    </>
  );
}
