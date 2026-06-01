'use client';

/**
 * ManualShiftTab — Shift document payment date manually
 * Visible only to FM / Treasury roles
 */

import { useState } from 'react';
import { CalendarDays, Clock, Lock, ChevronDown } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { useShiftContext, type ReasonCode } from '@/contexts/shift-context';
import { daysBetween, displayTimestamp, reasonLabel } from './calculation-tab';
import type { DocumentItem } from '@cashflow/shared-types';
import type { SelectedPartner } from './gl-matrix.types';

// ── Types ─────────────────────────────────────────────────────────────────────

type ShiftFormState = {
  documentId: string;
  currentPayDate: string;
  newDate: string;
  reasonCode: ReasonCode | '';
  reasonNote: string;
};

const REASON_OPTIONS: { code: ReasonCode; label: string }[] = [
  { code: 'CASHFLOW_TIGHT',  label: 'Cash flow tight' },
  { code: 'VENDOR_REQUEST',  label: 'Vendor request' },
  { code: 'DISPUTE',         label: 'Dispute' },
  { code: 'OTHER',           label: 'Other' },
];

// ── Main component ────────────────────────────────────────────────────────────

type ManualShiftTabProps = {
  docs: DocumentItem[];
  selected: SelectedPartner;
  isLoading: boolean;
};

export function ManualShiftTab({ docs, selected, isLoading }: ManualShiftTabProps) {
  const t = useTranslations('CashflowGL');
  const { currentUser, getDocShifts, getDocFinalDate, isDocShifted, addShift } = useShiftContext();

  const [form, setForm] = useState<ShiftFormState | null>(null);
  const [confirmDoc, setConfirmDoc] = useState<string | null>(null); // doc being confirmed
  const [successDoc, setSuccessDoc] = useState<string | null>(null);

  const canEdit = currentUser.role === 'FM' || currentUser.role === 'Treasury';

  if (!canEdit) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-10 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
          <Lock className="h-5 w-5 text-muted-foreground" />
        </div>
        <p className="text-sm font-medium text-foreground">{t('shiftNoPermission')}</p>
        <p className="text-xs text-muted-foreground">
          {t('shiftNoPermissionSub', { role: currentUser.role })}
        </p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-16 w-full rounded-md bg-muted animate-pulse" />
        ))}
      </div>
    );
  }

  if (docs.length === 0) {
    return (
      <p className="py-6 text-center text-sm text-muted-foreground">{t('shiftNoDocs')}</p>
    );
  }

  function openForm(doc: DocumentItem) {
    const currentPayDate = getDocFinalDate(doc.source_doc_no ?? '', doc.cashflow_date);
    setForm({
      documentId: doc.source_doc_no ?? '',
      currentPayDate,
      newDate: '',
      reasonCode: '',
      reasonNote: '',
    });
    setConfirmDoc(null);
    setSuccessDoc(null);
  }

  function closeForm() {
    setForm(null);
    setConfirmDoc(null);
  }

  function requestConfirm() {
    if (!form?.newDate || !form.reasonCode) return;
    setConfirmDoc(form.documentId);
  }

  function confirmAndSave() {
    if (!form || !form.reasonCode || !confirmDoc) return;
    const daysAdded = daysBetween(form.currentPayDate, form.newDate);
    addShift({
      documentId: form.documentId,
      fromDate: form.currentPayDate,
      toDate: form.newDate,
      daysAdded,
      reasonCode: form.reasonCode as ReasonCode,
      reasonNote: form.reasonNote,
      contextPartnerNo: selected.partner_no,
      contextPeriod: selected.period ?? null,
      // Activity-Group matrix highlighting (set when opened from /dashboard/cashflow)
      contextCfGroup:    selected.cf_group    ?? null,
      contextCfCategory: selected.cf_category ?? null,
    });
    setSuccessDoc(form.documentId);
    setForm(null);
    setConfirmDoc(null);
  }

  // Compute min date for date picker (must be after currentPayDate)
  const minNewDate = form
    ? (() => {
        const d = new Date(form.currentPayDate + 'T00:00:00Z');
        d.setUTCDate(d.getUTCDate() + 1);
        return d.toISOString().slice(0, 10);
      })()
    : '';

  const formDaysAdded = (form?.newDate && form.currentPayDate)
    ? daysBetween(form.currentPayDate, form.newDate)
    : null;

  // Collect all shift history for docs in this selection
  const allShifts = docs.flatMap((d) => getDocShifts(d.source_doc_no ?? ''));
  allShifts.sort((a, b) => b.sequence - a.sequence || new Date(b.shiftedAt).getTime() - new Date(a.shiftedAt).getTime());

  return (
    <div className="space-y-5">
      {/* Document list with shift buttons */}
      <div>
        <p className="mb-2 text-[10px] uppercase tracking-wider text-muted-foreground font-bold">
          {t('shiftDocList')} ({docs.length})
        </p>
        <div className="space-y-1.5">
          {docs.map((doc) => {
            const docId = doc.source_doc_no ?? '';
            const finalDate = getDocFinalDate(docId, doc.cashflow_date);
            const shifted = isDocShifted(docId);
            const docShifts = getDocShifts(docId);
            const totalDays = docShifts.reduce((s, sh) => s + sh.daysAdded, 0);
            const isFormOpen = form?.documentId === docId;
            const isSuccess = successDoc === docId;

            return (
              <div
                key={`${docId}-${doc.cashflow_date}`}
                className={cn(
                  'rounded-md border transition-all',
                  shifted
                    ? 'border-purple-400/40 bg-[rgba(168,85,247,0.06)]'
                    : 'border-border bg-card',
                  isFormOpen && 'border-purple-400/60 shadow-sm',
                )}
              >
                {/* Doc row */}
                <div className="flex items-center gap-2 px-3 py-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-xs font-medium text-foreground">
                        {docId || '—'}
                      </span>
                      {shifted && (
                        <span className="rounded-full bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300 text-[9px] font-bold px-1.5 py-0.5">
                          +{totalDays}d
                        </span>
                      )}
                      {isSuccess && (
                        <span className="text-[9px] font-bold text-green-600 animate-in fade-in">
                          ✓ {t('shiftSaved')}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                      <span>{doc.cashflow_date} {t('shiftSystemDate')}</span>
                      {shifted && (
                        <>
                          <span>→</span>
                          <span className="font-semibold text-purple-700 dark:text-purple-400">{finalDate}</span>
                        </>
                      )}
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant={isFormOpen ? 'default' : 'outline'}
                    className={cn(
                      'h-6 px-2 text-[10px] shrink-0',
                      !isFormOpen && 'text-purple-700 border-purple-400/50 hover:bg-purple-50 dark:text-purple-400 dark:hover:bg-purple-900/20',
                    )}
                    onClick={() => isFormOpen ? closeForm() : openForm(doc)}
                  >
                    <CalendarDays className="mr-1 h-3 w-3" />
                    {isFormOpen ? t('shiftCancel') : t('shiftBtn')}
                    {!isFormOpen && <ChevronDown className="ml-1 h-3 w-3" />}
                  </Button>
                </div>

                {/* Inline shift form */}
                {isFormOpen && form && (
                  <div className="border-t border-purple-400/20 bg-purple-50/30 dark:bg-purple-900/10 px-3 py-3 space-y-3">
                    <div className="text-[11px] text-muted-foreground">
                      {t('shiftCurrentDate')}:{' '}
                      <span className="font-mono font-semibold text-foreground">{form.currentPayDate}</span>
                    </div>

                    {/* Date picker */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
                        {t('shiftNewDate')}
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="date"
                          value={form.newDate}
                          min={minNewDate}
                          onChange={(e) => setForm({ ...form, newDate: e.target.value, })}
                          className="h-7 rounded border border-input bg-background px-2 text-xs focus:outline-none focus:ring-1 focus:ring-ring"
                        />
                        {formDaysAdded !== null && formDaysAdded > 0 && (
                          <span className="text-[11px] font-semibold text-purple-700 dark:text-purple-400 bg-purple-100 dark:bg-purple-900/30 rounded px-1.5 py-0.5">
                            + {formDaysAdded} {t('shiftDays')}
                          </span>
                        )}
                        {formDaysAdded !== null && formDaysAdded <= 0 && (
                          <span className="text-[11px] text-destructive">{t('shiftDateInvalid')}</span>
                        )}
                      </div>
                    </div>

                    {/* Reason dropdown */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
                        {t('shiftReason')} *
                      </label>
                      <select
                        value={form.reasonCode}
                        onChange={(e) => setForm({ ...form, reasonCode: e.target.value as ReasonCode | '' })}
                        className="h-7 w-full rounded border border-input bg-background px-2 text-xs focus:outline-none focus:ring-1 focus:ring-ring"
                      >
                        <option value="">{t('shiftReasonPlaceholder')}</option>
                        {REASON_OPTIONS.map((r) => (
                          <option key={r.code} value={r.code}>{r.label}</option>
                        ))}
                      </select>
                    </div>

                    {/* Notes */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
                        {t('shiftNote')}
                      </label>
                      <textarea
                        value={form.reasonNote}
                        onChange={(e) => setForm({ ...form, reasonNote: e.target.value })}
                        placeholder={t('shiftNotePlaceholder')}
                        rows={2}
                        className="w-full rounded border border-input bg-background px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-ring resize-none"
                      />
                    </div>

                    {/* Confirm dialog inline */}
                    {confirmDoc === docId ? (
                      <div className="rounded border border-purple-400/40 bg-purple-50 dark:bg-purple-900/20 p-2.5 space-y-2">
                        <p className="text-[11px] font-medium text-purple-800 dark:text-purple-200">
                          {t('shiftConfirmText', {
                            from: form.currentPayDate,
                            to: form.newDate,
                            days: formDaysAdded ?? 0,
                          })}
                        </p>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            className="h-6 px-3 text-[10px] bg-purple-600 hover:bg-purple-700 text-white"
                            onClick={confirmAndSave}
                          >
                            {t('shiftConfirmBtn')}
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-6 px-3 text-[10px]"
                            onClick={() => setConfirmDoc(null)}
                          >
                            {t('shiftCancel')}
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex gap-2 pt-1">
                        <Button
                          size="sm"
                          className="h-7 px-3 text-[11px] bg-purple-600 hover:bg-purple-700 text-white"
                          disabled={!form.newDate || !form.reasonCode || (formDaysAdded ?? 0) <= 0}
                          onClick={requestConfirm}
                        >
                          {t('shiftSaveBtn')}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 px-3 text-[11px]"
                          onClick={closeForm}
                        >
                          {t('shiftCancel')}
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Shift history */}
      {allShifts.length > 0 && (
        <div>
          <p className="mb-2 text-[10px] uppercase tracking-wider text-muted-foreground font-bold flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {t('shiftHistory')}
          </p>
          <div className="rounded-md border overflow-hidden">
            {allShifts.map((sh, i) => (
              <div
                key={sh.shiftId}
                className={cn(
                  'px-3 py-2.5 text-[11px]',
                  i > 0 && 'border-t border-border/50',
                  i % 2 === 0 ? 'bg-card' : 'bg-muted/20',
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-muted-foreground">#{sh.sequence}</span>
                    <span className="font-mono text-foreground/70">{sh.documentId}</span>
                  </div>
                  <div className="text-right text-[10px] text-muted-foreground shrink-0">
                    <div>{displayTimestamp(sh.shiftedAt)}</div>
                    <div className="font-medium text-foreground">{sh.shiftedBy} ({sh.shiftedByRole})</div>
                  </div>
                </div>
                <div className="mt-1 flex items-center gap-2">
                  <span className="font-mono text-muted-foreground line-through">{sh.fromDate}</span>
                  <span className="text-foreground">→</span>
                  <span className="font-mono font-semibold text-purple-700 dark:text-purple-400">{sh.toDate}</span>
                  <span className="rounded bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300 text-[9px] font-bold px-1 py-0.5">
                    +{sh.daysAdded}d
                  </span>
                </div>
                <div className="mt-0.5 text-muted-foreground">
                  {reasonLabel(sh.reasonCode)}
                  {sh.reasonNote && <span className="text-muted-foreground/70"> — {sh.reasonNote}</span>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {allShifts.length === 0 && (
        <div className="rounded-md border border-dashed p-4 text-center">
          <p className="text-xs text-muted-foreground">{t('shiftNoHistory')}</p>
        </div>
      )}
    </div>
  );
}
