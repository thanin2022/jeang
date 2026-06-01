'use client';

import React, { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Pencil, Check, X, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import {
  usePartnerConfigs,
  useUpdatePartnerConfig,
} from '@/lib/queries/usePartnerConfigs';
import type { PartnerPaymentConfig, TradeType } from '@cashflow/shared-types';

type PartnerConfigTableProps = {
  partnerType: 'C' | 'V';
};

const TRADE_TYPE_KEYS: Record<TradeType, string> = {
  domestic: 'tradeTypeDomestic',
  fob:      'tradeTypeFob',
  cif:      'tradeTypeCif',
  lc:       'tradeTypeLc',
  tt:       'tradeTypeTt',
};

const TRADE_TYPES: TradeType[] = ['domestic', 'fob', 'cif', 'lc', 'tt'];

type EditState = Partial<PartnerPaymentConfig>;

type ChangeInput = React.ChangeEvent<HTMLInputElement>;
type ChangeSelect = React.ChangeEvent<HTMLSelectElement>;

export function PartnerConfigTable({ partnerType }: PartnerConfigTableProps) {
  const t = useTranslations('Configure');
  const q = usePartnerConfigs(partnerType);
  const update = useUpdatePartnerConfig();

  const [editingNo, setEditingNo] = useState<string | null>(null);
  const [editState, setEditState] = useState<EditState>({});
  const [savedNo, setSavedNo] = useState<string | null>(null);
  const [errorNo, setErrorNo] = useState<string | null>(null);

  function startEdit(cfg: PartnerPaymentConfig) {
    setEditingNo(cfg.partner_no);
    setEditState({ ...cfg });
    setSavedNo(null);
    setErrorNo(null);
  }

  function cancelEdit() {
    setEditingNo(null);
    setEditState({});
  }

  function set<K extends keyof EditState>(key: K, value: EditState[K]) {
    setEditState((prev) => ({ ...prev, [key]: value }));
  }

  async function saveEdit() {
    if (!editingNo) return;
    try {
      await update.mutateAsync({ partnerNo: editingNo, dto: editState });
      setSavedNo(editingNo);
      setEditingNo(null);
      setEditState({});
      setTimeout(() => setSavedNo(null), 2000);
    } catch {
      setErrorNo(editingNo);
      setTimeout(() => setErrorNo(null), 3000);
    }
  }

  const configs = q.data?.data.configs ?? [];

  if (q.isLoading) {
    return (
      <div className="space-y-2">
        {[...Array(5)].map((_, i) => (
          <Skeleton key={i} className="h-10 w-full" />
        ))}
      </div>
    );
  }

  if (q.isError) {
    return (
      <p className="text-sm text-destructive py-4">
        {t('errorMsg')} — {String(q.error)}
      </p>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full text-xs">
        <thead className="border-b bg-muted/50 text-[10px] uppercase tracking-wider text-muted-foreground">
          <tr>
            <th className="px-3 py-2 text-left">{t('colPartnerNo')}</th>
            <th className="px-3 py-2 text-left">{t('colPartnerName')}</th>
            <th className="px-3 py-2 text-center">{t('colBillingDay')}</th>
            <th className="px-3 py-2 text-center">{t('colPaymentTerm')}</th>
            <th className="px-3 py-2 text-center">{t('colTradeType')}</th>
            <th className="px-3 py-2 text-center">{t('colTransitDays')}</th>
            <th className="px-3 py-2 text-center">{t('colDownPct')}</th>
            <th className="px-3 py-2 text-center">{t('colUsance')}</th>
            <th className="px-3 py-2 text-center">{t('colRoundEOM')}</th>
            <th className="px-3 py-2 text-center">{t('colIncoterm')}</th>
            <th className="px-3 py-2 text-center">{t('colCurrency')}</th>
            <th className="px-3 py-2 text-left">{t('colNotes')}</th>
            <th className="px-3 py-2 text-right"></th>
          </tr>
        </thead>
        <tbody>
          {configs.map((cfg) => {
            const isEditing = editingNo === cfg.partner_no;
            const isSaved   = savedNo   === cfg.partner_no;
            const isError   = errorNo   === cfg.partner_no;
            const e = isEditing ? editState : cfg;

            return (
              <tr
                key={cfg.partner_no}
                className={cn(
                  'border-b transition-colors',
                  isEditing ? 'bg-primary/5' : 'hover:bg-muted/30',
                  isSaved   && 'bg-green-500/10',
                  isError   && 'bg-destructive/10',
                )}
              >
                <td className="px-3 py-1.5 font-mono font-semibold text-foreground">
                  {cfg.partner_no}
                </td>

                <td className="px-3 py-1.5 max-w-[180px]">
                  {isEditing ? (
                    <Input
                      className="h-7 text-xs"
                      value={e.partner_name ?? ''}
                      onChange={(ev: ChangeInput) => set('partner_name', ev.target.value)}
                    />
                  ) : (
                    <span className="line-clamp-1">{cfg.partner_name}</span>
                  )}
                </td>

                <td className="px-3 py-1.5 text-center">
                  {isEditing ? (
                    <Input
                      type="number"
                      className="h-7 w-16 text-xs text-center"
                      min={0} max={31}
                      value={e.billing_day ?? 0}
                      onChange={(ev: ChangeInput) => set('billing_day', Number(ev.target.value))}
                    />
                  ) : (
                    <span className="font-mono">
                      {cfg.billing_day === 0
                        ? t('billingDayEOM')
                        : t('billingDayValue', { day: cfg.billing_day })}
                    </span>
                  )}
                </td>

                <td className="px-3 py-1.5 text-center">
                  {isEditing ? (
                    <Input
                      type="number"
                      className="h-7 w-16 text-xs text-center"
                      min={0} max={360}
                      value={e.payment_term_days ?? 30}
                      onChange={(ev: ChangeInput) => set('payment_term_days', Number(ev.target.value))}
                    />
                  ) : (
                    <span className="font-mono">Net {cfg.payment_term_days}</span>
                  )}
                </td>

                <td className="px-3 py-1.5 text-center">
                  {isEditing ? (
                    <select
                      className="h-7 rounded border border-input bg-background px-1 text-xs"
                      value={e.trade_type ?? 'domestic'}
                      onChange={(ev: ChangeSelect) => set('trade_type', ev.target.value as TradeType)}
                    >
                      {TRADE_TYPES.map((tt) => (
                        <option key={tt} value={tt}>{t(TRADE_TYPE_KEYS[tt])}</option>
                      ))}
                    </select>
                  ) : (
                    <TradeTypeBadge type={cfg.trade_type} label={t(TRADE_TYPE_KEYS[cfg.trade_type])} />
                  )}
                </td>

                <td className="px-3 py-1.5 text-center">
                  {isEditing ? (
                    <Input
                      type="number"
                      className="h-7 w-14 text-xs text-center"
                      min={0}
                      value={e.transit_days ?? 0}
                      onChange={(ev: ChangeInput) => set('transit_days', Number(ev.target.value))}
                    />
                  ) : (
                    <span className="font-mono text-muted-foreground">
                      {cfg.transit_days > 0 ? `${cfg.transit_days}d` : '—'}
                    </span>
                  )}
                </td>

                <td className="px-3 py-1.5 text-center">
                  {isEditing ? (
                    <Input
                      type="number"
                      className="h-7 w-14 text-xs text-center"
                      min={0} max={100} step={5}
                      value={e.down_payment_pct ?? 0}
                      onChange={(ev: ChangeInput) => set('down_payment_pct', Number(ev.target.value))}
                    />
                  ) : (
                    <span className="font-mono text-muted-foreground">
                      {cfg.down_payment_pct > 0 ? `${cfg.down_payment_pct}%` : '—'}
                    </span>
                  )}
                </td>

                <td className="px-3 py-1.5 text-center">
                  {isEditing ? (
                    <Input
                      type="number"
                      className="h-7 w-14 text-xs text-center"
                      min={0}
                      value={e.usance_days ?? 0}
                      onChange={(ev: ChangeInput) => set('usance_days', Number(ev.target.value))}
                    />
                  ) : (
                    <span className="font-mono text-muted-foreground">
                      {cfg.usance_days > 0 ? `${cfg.usance_days}d` : '—'}
                    </span>
                  )}
                </td>

                <td className="px-3 py-1.5 text-center">
                  {isEditing ? (
                    <input
                      type="checkbox"
                      className="h-4 w-4"
                      checked={e.round_to_eom ?? false}
                      onChange={(ev: ChangeInput) => set('round_to_eom', ev.target.checked)}
                    />
                  ) : (
                    <span className={cfg.round_to_eom ? 'text-primary' : 'text-muted-foreground'}>
                      {cfg.round_to_eom ? '✓' : '—'}
                    </span>
                  )}
                </td>

                <td className="px-3 py-1.5 text-center">
                  {isEditing ? (
                    <Input
                      className="h-7 w-16 text-xs text-center"
                      value={e.incoterm ?? ''}
                      placeholder="FOB"
                      onChange={(ev: ChangeInput) => set('incoterm', ev.target.value || null)}
                    />
                  ) : (
                    <span className="font-mono text-muted-foreground">
                      {cfg.incoterm ?? '—'}
                    </span>
                  )}
                </td>

                <td className="px-3 py-1.5 text-center">
                  {isEditing ? (
                    <Input
                      className="h-7 w-16 text-xs text-center"
                      value={e.currency ?? 'THB'}
                      onChange={(ev: ChangeInput) => set('currency', ev.target.value)}
                    />
                  ) : (
                    <span className="font-mono text-muted-foreground">{cfg.currency}</span>
                  )}
                </td>

                <td className="px-3 py-1.5 max-w-[200px] text-muted-foreground">
                  {isEditing ? (
                    <Input
                      className="h-7 text-xs"
                      value={e.notes ?? ''}
                      onChange={(ev: ChangeInput) => set('notes', ev.target.value || null)}
                    />
                  ) : (
                    <span className="line-clamp-1">{cfg.notes ?? '—'}</span>
                  )}
                </td>

                <td className="px-3 py-1.5 text-right">
                  {isEditing ? (
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-6 w-6"
                        onClick={saveEdit}
                        disabled={update.isPending}
                      >
                        {update.isPending
                          ? <Loader2 className="h-3 w-3 animate-spin" />
                          : <Check className="h-3 w-3 text-green-600" />}
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-6 w-6"
                        onClick={cancelEdit}
                      >
                        <X className="h-3 w-3 text-destructive" />
                      </Button>
                    </div>
                  ) : (
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-6 w-6"
                      onClick={() => startEdit(cfg)}
                      aria-label={t('editBtn')}
                    >
                      <Pencil className="h-3 w-3" />
                    </Button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function TradeTypeBadge({ type, label }: { type: TradeType; label: string }) {
  const color: Record<TradeType, string> = {
    domestic: 'bg-blue-500/15 text-blue-700 dark:text-blue-300',
    fob:      'bg-amber-500/15 text-amber-700 dark:text-amber-300',
    cif:      'bg-purple-500/15 text-purple-700 dark:text-purple-300',
    lc:       'bg-rose-500/15 text-rose-700 dark:text-rose-300',
    tt:       'bg-teal-500/15 text-teal-700 dark:text-teal-300',
  };
  return (
    <span className={cn('rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider', color[type])}>
      {label}
    </span>
  );
}
