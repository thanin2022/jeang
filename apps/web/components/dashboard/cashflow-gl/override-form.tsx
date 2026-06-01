'use client';

import React, { useState } from 'react';
import { Loader2, Check, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useCreateOverride } from '@/lib/queries/usePartnerConfigs';
import type { DocumentItem, OverrideType } from '@cashflow/shared-types';
import { useTranslations } from 'next-intl';

type OverrideFormProps = {
  doc: DocumentItem;
  partnerNo: string;
  partnerName: string;
  cfGroup: string;
  scenario: string;
  onDone: () => void;
  t: ReturnType<typeof useTranslations<'CashflowGL'>>;
};

const OVERRIDE_TYPES: OverrideType[] = ['date', 'amount', 'both', 'cancel'];

const OVERRIDE_TYPE_KEYS: Record<OverrideType, string> = {
  date:   'overrideTypeDate',
  amount: 'overrideTypeAmount',
  both:   'overrideTypeBoth',
  cancel: 'overrideTypeCancel',
};

export function OverrideForm({
  doc, partnerNo, partnerName, cfGroup, scenario, onDone, t,
}: OverrideFormProps) {
  const create = useCreateOverride();
  const [overrideType, setOverrideType] = useState<OverrideType>('date');
  const [newDate, setNewDate] = useState(doc.cashflow_date);
  const [newAmount, setNewAmount] = useState(String(Math.abs(doc.amount_local)));
  const [reason, setReason] = useState('');
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const needsDate   = overrideType === 'date'   || overrideType === 'both';
  const needsAmount = overrideType === 'amount' || overrideType === 'both';
  const isCancel    = overrideType === 'cancel';

  async function handleSave() {
    if (!reason.trim() || reason.trim().length < 3) {
      setError('Please provide a reason (min 3 chars)');
      return;
    }
    setError(null);

    try {
      await create.mutateAsync({
        source_doc_no:    doc.source_doc_no || undefined,
        partner_no:       partnerNo,
        partner_name:     partnerName,
        cf_group:         cfGroup,
        cf_category:      doc.cf_category,
        scenario_code:    scenario,
        override_type:    overrideType,
        original_date:    doc.cashflow_date,
        new_date:         needsDate ? newDate : undefined,
        original_amount:  doc.amount_local,
        new_amount:       (needsAmount && !isCancel) ? Number(newAmount) : undefined,
        reason:           reason.trim(),
        created_by:       'WEB_USER',
      });
      setSaved(true);
      setTimeout(() => {
        setSaved(false);
        onDone();
      }, 1200);
    } catch (err) {
      setError(String(err));
    }
  }

  return (
    <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 space-y-3">
      <p className="text-xs font-bold text-amber-700 dark:text-amber-300">
        {t('overrideTitle')} — {doc.source_doc_no || '—'}
      </p>

      {/* Override type */}
      <div>
        <label className="text-[10px] uppercase tracking-wider text-muted-foreground block mb-1">
          {t('overrideType')}
        </label>
        <div className="flex flex-wrap gap-1">
          {OVERRIDE_TYPES.map((ot) => (
            <button
              key={ot}
              type="button"
              onClick={() => setOverrideType(ot)}
              className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                overrideType === ot
                  ? 'border-amber-500 bg-amber-500/20 text-amber-700 dark:text-amber-300'
                  : 'border-input bg-background text-muted-foreground hover:bg-muted'
              }`}
            >
              {t(OVERRIDE_TYPE_KEYS[ot])}
            </button>
          ))}
        </div>
      </div>

      {/* New date */}
      {needsDate && (
        <div>
          <label className="text-[10px] uppercase tracking-wider text-muted-foreground block mb-1">
            {t('overrideNewDate')}
          </label>
          <Input
            type="date"
            className="h-7 text-xs w-40"
            value={newDate}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setNewDate(e.target.value)}
          />
        </div>
      )}

      {/* New amount */}
      {needsAmount && !isCancel && (
        <div>
          <label className="text-[10px] uppercase tracking-wider text-muted-foreground block mb-1">
            {t('overrideNewAmount')}
          </label>
          <Input
            type="number"
            className="h-7 text-xs w-40"
            min={0}
            step={1000}
            value={newAmount}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setNewAmount(e.target.value)}
          />
        </div>
      )}

      {/* Reason */}
      <div>
        <label className="text-[10px] uppercase tracking-wider text-muted-foreground block mb-1">
          {t('overrideReason')}
        </label>
        <Input
          className="h-7 text-xs"
          placeholder={t('overrideReasonPlaceholder')}
          value={reason}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setReason(e.target.value)}
        />
      </div>

      {error && <p className="text-xs text-destructive">{error}</p>}

      {/* Actions */}
      <div className="flex items-center gap-2">
        <Button
          size="sm"
          className="h-7 text-xs"
          onClick={handleSave}
          disabled={create.isPending || saved}
        >
          {create.isPending
            ? <Loader2 className="h-3 w-3 animate-spin mr-1" />
            : saved
            ? <Check className="h-3 w-3 mr-1 text-green-600" />
            : null}
          {saved ? t('overrideSuccess') : t('overrideSave')}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          className="h-7 text-xs"
          onClick={onDone}
        >
          <X className="h-3 w-3 mr-1" />
          {t('overrideCancel')}
        </Button>
      </div>
    </div>
  );
}
