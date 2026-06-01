'use client';

import { useEffect, useRef, useState } from 'react';
import { X, Pencil, Calculator, CalendarDays } from 'lucide-react';
import { useTranslations, useLocale } from 'next-intl';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useCashflowDocuments } from '@/lib/queries/useCashflowDocuments';
import { usePartnerConfig } from '@/lib/queries/usePartnerConfigs';
import { formatTHB } from '@/lib/format';
import { OverrideForm } from './override-form';
import { CalculationTab, getDocForecastBadge } from './calculation-tab';
import { ManualShiftTab } from './manual-shift-tab';
import { useShiftContext } from '@/contexts/shift-context';
import { AlertTriangle } from 'lucide-react';
import type { SelectedPartner } from './gl-matrix.types';
import type { DocumentItem } from '@cashflow/shared-types';

type DocumentPopupProps = {
  selected: SelectedPartner | null;
  from: string;
  to: string;
  type?: 'actual' | 'forecast';
  scenario?: string;
  granularity?: 'day' | 'month' | 'year';
  onClose: () => void;
};

type PopupTab = 'docs' | 'calc' | 'shift';

export function DocumentPopup({
  selected, from, to, type = 'actual', scenario = 'BASE', granularity = 'month', onClose,
}: DocumentPopupProps) {
  const t = useTranslations('CashflowGL');
  const locale = useLocale() as 'th' | 'en';
  const closeRef = useRef<HTMLButtonElement>(null);
  const [tab, setTab] = useState<PopupTab>('docs');
  const [overridingDoc, setOverridingDoc] = useState<DocumentItem | null>(null);
  const { currentUser, isDocShifted } = useShiftContext();

  // Reset tab when popup re-opens for a new selection
  useEffect(() => {
    if (selected) {
      setTab('docs');
      setOverridingDoc(null);
    }
  }, [
    selected?.partner_no,
    selected?.gl_group,
    selected?.period,
    selected?.cf_category,
    selected?.cf_group,
  ]);

  // Focus trap: focus close button when popup opens
  useEffect(() => {
    if (selected) {
      setTimeout(() => closeRef.current?.focus(), 50);
    }
  }, [selected]);

  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (overridingDoc) {
          setOverridingDoc(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose, overridingDoc]);

  // Fetch documents — supports both GL mode (gl_group+partner_no) and
  // Activity-Group mode (cf_category+cf_group) depending on what's set.
  const q = useCashflowDocuments({
    gl_group:    selected?.gl_group    || null,
    partner_no:  selected?.partner_no  || null,
    cf_category: selected?.cf_category ?? null,
    cf_group:    selected?.cf_group    ?? null,
    type,
    scenario: type === 'forecast' ? scenario : undefined,
    from,
    to,
    limit: 200,
  });

  // Fetch partner payment config (for calculation tab)
  const configQ = usePartnerConfig(selected?.partner_no ?? null);

  if (!selected) return null;

  const docs = q.data?.data.documents ?? [];
  const totalAmount = docs.reduce((s, d) => s + d.amount_local, 0);

  // Forecast-source badge — computed lazily once docs are loaded
  const forecastBadge =
    type === 'forecast' && docs.length > 0
      ? getDocForecastBadge(docs[0], configQ.data?.data ?? null)
      : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="doc-popup-title"
    >
      <div
        className="max-h-[85vh] w-full max-w-3xl overflow-hidden rounded-lg border bg-card shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-2 border-b p-4 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2
                id="doc-popup-title"
                className="text-base font-bold text-foreground"
              >
                {t('popupTitle')}
              </h2>
              {type === 'forecast' && (
                <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary">
                  Forecast
                </span>
              )}
              {/* Forecast-source badge — appears once docs are loaded */}
              {forecastBadge?.source === 'PO_BASED' && (
                <span className="rounded-full bg-blue-100 dark:bg-blue-900/30 px-2 py-0.5 text-[10px] font-semibold text-blue-700 dark:text-blue-300">
                  📄 {t('calcSourcePoBased')}
                </span>
              )}
              {forecastBadge?.source === 'MRP_PLANNED' && (
                <span className="rounded-full bg-amber-100 dark:bg-amber-900/30 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                  🏭 {t('calcSourceMrpBased')}
                </span>
              )}
              {forecastBadge?.source === 'HISTORICAL_PATTERN' && (
                <span className="rounded-full bg-slate-100 dark:bg-slate-800/60 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:text-slate-400">
                  📊 {t('calcSourceHistorical')}
                </span>
              )}
            </div>
            <p className="mt-0.5 truncate text-xs text-muted-foreground">
              {(() => {
                const groupDisplay = selected.cf_category ?? selected.gl_group;
                const parts: string[] = [];
                if (selected.partner_name) {
                  parts.push(
                    selected.partner_name +
                    (selected.partner_no ? ` (${selected.partner_no})` : ''),
                  );
                }
                // only add group if it's different from what's already shown as the name
                if (groupDisplay && groupDisplay !== selected.partner_name) {
                  parts.push(groupDisplay);
                }
                if (selected.period) parts.push(selected.period);
                return parts.join(' · ');
              })()}
            </p>
          </div>
          <Button
            ref={closeRef}
            variant="ghost"
            size="icon"
            className="h-7 w-7 shrink-0"
            onClick={onClose}
            aria-label={t('popupClose')}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Tab bar */}
        <div className="flex gap-0 border-b shrink-0 px-4">
          <TabBtn active={tab === 'docs'} onClick={() => setTab('docs')}>
            {t('tabDocuments')} {q.data && docs.length > 0 && `(${docs.length})`}
          </TabBtn>
          <TabBtn active={tab === 'calc'} onClick={() => setTab('calc')}>
            <Calculator className="mr-1 h-3.5 w-3.5 inline-block" />
            {t('tabCalc')}
          </TabBtn>
          {(currentUser.role === 'FM' || currentUser.role === 'Treasury') && (
            <TabBtn active={tab === 'shift'} onClick={() => setTab('shift')} purple>
              <CalendarDays className="mr-1 h-3.5 w-3.5 inline-block" />
              {t('tabShift')}
              {docs.some((d) => isDocShifted(d.source_doc_no ?? '')) && (
                <span className="ml-1 inline-flex h-4 w-4 items-center justify-center rounded-full bg-purple-500 text-[9px] font-bold text-white">
                  {docs.filter((d) => isDocShifted(d.source_doc_no ?? '')).length}
                </span>
              )}
            </TabBtn>
          )}
        </div>

        {/* MRP overdue warning — shown on every tab when relevant */}
        {forecastBadge?.isOverdue && (
          <div className="flex items-center gap-2 border-b border-destructive/30 bg-destructive/8 px-4 py-2 shrink-0">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-destructive" />
            <p className="text-[11px] font-medium text-destructive">
              {t('calcMrpOverdueWarning')}
            </p>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4">
          {tab === 'docs' && (
            <DocsTab
              q={q}
              docs={docs}
              totalAmount={totalAmount}
              locale={locale}
              type={type}
              scenario={scenario}
              overridingDoc={overridingDoc}
              setOverridingDoc={setOverridingDoc}
              selected={selected}
              t={t}
            />
          )}
          {tab === 'calc' && (
            <CalculationTab
              configQ={configQ}
              docs={docs}
              selected={selected}
            />
          )}
          {tab === 'shift' && (
            <ManualShiftTab
              docs={docs}
              selected={selected}
              isLoading={q.isLoading}
            />
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Sub-components ────────────────────────────────────────────────────────────

function TabBtn({
  active, onClick, children, purple,
}: { active: boolean; onClick: () => void; children: React.ReactNode; purple?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex items-center px-4 py-2.5 text-xs font-medium border-b-2 transition-colors -mb-px',
        active && !purple && 'border-primary text-primary',
        active && purple  && 'border-purple-500 text-purple-700 dark:text-purple-400',
        !active && 'border-transparent text-muted-foreground hover:text-foreground',
      )}
    >
      {children}
    </button>
  );
}

function DocsTab({
  q, docs, totalAmount, locale, type, scenario, overridingDoc, setOverridingDoc, selected, t,
}: {
  q: ReturnType<typeof useCashflowDocuments>;
  docs: DocumentItem[];
  totalAmount: number;
  locale: 'th' | 'en';
  type: string;
  scenario: string;
  overridingDoc: DocumentItem | null;
  setOverridingDoc: (doc: DocumentItem | null) => void;
  selected: SelectedPartner;
  t: ReturnType<typeof useTranslations<'CashflowGL'>>;
}) {
  return (
    <>
      {q.isLoading && (
        <div className="space-y-2">
          {[...Array(5)].map((_, i) => (
            <Skeleton key={i} className="h-8 w-full" />
          ))}
        </div>
      )}
      {q.isError && (
        <p className="text-sm text-destructive">{t('errorLoad')}</p>
      )}
      {q.data && docs.length === 0 && (
        <p className="text-sm text-muted-foreground">{t('popupEmpty')}</p>
      )}
      {q.data && docs.length > 0 && (
        <table className="w-full text-xs">
          <thead className="border-b text-[10px] uppercase tracking-wider text-muted-foreground">
            <tr>
              <th className="py-2 text-left">{t('colDocNo')}</th>
              <th className="py-2 text-left">{t('colDate')}</th>
              {type !== 'forecast' && (
                <th className="py-2 text-left">{t('colGlAccount')}</th>
              )}
              <th className="py-2 text-left">{t('colGroup')}</th>
              <th className="py-2 text-left">{t('colCategory')}</th>
              <th className="py-2 text-right">{t('colAmount')}</th>
              {type === 'forecast' && (
                <th className="py-2 text-right w-8"></th>
              )}
            </tr>
          </thead>
          <tbody>
            {docs.map((d, idx) => (
              <>
                <tr
                  key={`${d.source_doc_no}-${idx}`}
                  className="border-b border-border/30 group"
                >
                  <td className="py-1 font-mono text-foreground/80">
                    {d.source_doc_no || '—'}
                  </td>
                  <td className="py-1 text-muted-foreground">
                    {d.cashflow_date}
                  </td>
                  {type !== 'forecast' && (
                    <td className="py-1 font-mono text-muted-foreground">{d.gl_account}</td>
                  )}
                  <td className="py-1 text-muted-foreground">{d.cf_group}</td>
                  <td className="py-1 text-muted-foreground">{d.cf_category}</td>
                  <td
                    className={cn(
                      'py-1 text-right font-semibold tabular-nums',
                      d.direction === 'INFLOW'
                        ? 'text-[hsl(var(--chart-2))]'
                        : 'text-destructive',
                    )}
                  >
                    {formatTHB(d.amount_local, locale)}
                  </td>
                  {type === 'forecast' && (
                    <td className="py-1 text-right">
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-5 w-5 opacity-0 group-hover:opacity-100 transition-opacity"
                        title={t('overrideBtn')}
                        onClick={() => setOverridingDoc(overridingDoc?.source_doc_no === d.source_doc_no ? null : d)}
                      >
                        <Pencil className="h-3 w-3 text-amber-500" />
                      </Button>
                    </td>
                  )}
                </tr>
                {/* Inline override form */}
                {type === 'forecast' && overridingDoc?.source_doc_no === d.source_doc_no && (
                  <tr key={`override-${d.source_doc_no}-${idx}`}>
                    <td colSpan={6} className="py-2">
                      <OverrideForm
                        doc={d}
                        partnerNo={selected.partner_no}
                        partnerName={selected.partner_name}
                        cfGroup={selected.gl_group}
                        scenario={scenario}
                        onDone={() => setOverridingDoc(null)}
                        t={t}
                      />
                    </td>
                  </tr>
                )}
              </>
            ))}
          </tbody>
          {docs.length > 1 && (
            <tfoot className="border-t font-bold">
              <tr>
                <td colSpan={type === 'forecast' ? 5 : 5} className="py-2 text-xs">
                  {t('popupTotal')} ({t('items', { n: docs.length })})
                </td>
                <td
                  className={cn(
                    'py-2 text-right tabular-nums',
                    totalAmount >= 0
                      ? 'text-[hsl(var(--chart-2))]'
                      : 'text-destructive',
                  )}
                >
                  {formatTHB(totalAmount, locale)}
                </td>
              </tr>
            </tfoot>
          )}
        </table>
      )}
    </>
  );
}

// Legacy CalcTab removed — replaced by CalculationTab component (calculation-tab.tsx)
