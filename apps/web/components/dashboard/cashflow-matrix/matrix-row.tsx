'use client';

import { useState } from 'react';
import { ChevronRight, ChevronDown } from 'lucide-react';
import { useTranslations, useLocale } from 'next-intl';
import { cn } from '@/lib/utils';
import { formatCompactTHB } from '@/lib/format';
import { Skeleton } from '@/components/ui/skeleton';
import { MatrixCell } from './matrix-cell';
import { useShiftContext } from '@/contexts/shift-context';
import { useCashflowPartners } from '@/lib/queries/useCashflowPartners';
import { getCellForecastSources, SOURCE_COLORS } from '@/components/dashboard/cashflow-gl/forecast-enrichment';
import type { ForecastSource } from '@/components/dashboard/cashflow-gl/forecast-enrichment';
import type { CSSProperties } from 'react';
import type { CashflowRow, CfGroupCode, SelectedCell } from './matrix.types';
import type { Granularity, PartnerItem } from '@cashflow/shared-types';

// ─── Category Row ─────────────────────────────────────────────────────────────

type CategoryRowProps = {
  cfGroup: CfGroupCode;
  row: CashflowRow;
  periods: string[];
  from: string;
  to: string;
  scenario: string;
  granularity: Granularity;
  selected: SelectedCell | null;
  onSelectCell: (cell: SelectedCell) => void;
};

export function CategoryRow({
  cfGroup, row, periods, from, to, scenario, granularity, selected, onSelectCell,
}: CategoryRowProps) {
  const t = useTranslations('Matrix');
  const { shiftedMatrixKeys } = useShiftContext();
  const [expanded, setExpanded] = useState(false);

  const rowHasAnyShift = periods.some((p) =>
    shiftedMatrixKeys.has(`${cfGroup}::${row.cf_category}::${p}`),
  );

  return (
    <>
      <tr className="border-b border-border/30 hover:bg-muted/20">
        {/* Label cell — chevron + name, sticky */}
        <td
          className="pl-4 pr-2 py-1.5 text-xs text-foreground sticky left-0 bg-card z-[1] max-w-[200px]"
        >
          <div className="flex items-center gap-1 min-w-0">
            <button
              type="button"
              aria-expanded={expanded}
              aria-label={expanded ? t('collapse') : t('expand')}
              onClick={() => setExpanded((v) => !v)}
              className="shrink-0 rounded p-0.5 text-muted-foreground hover:text-foreground hover:bg-muted/60 focus:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              {expanded
                ? <ChevronDown className="h-3 w-3" />
                : <ChevronRight className="h-3 w-3" />}
            </button>
            <span className="truncate" title={row.cf_category}>
              {row.cf_category}
            </span>
          </div>
        </td>

        {/* Per-period amount cells */}
        {periods.map((period) => {
          const val = row.values.find((v) => v.period === period);
          const amt = val?.amount ?? 0;
          const isSel =
            selected?.cfGroup === cfGroup &&
            selected.cfCategory === row.cf_category &&
            selected.period === period &&
            !selected.partnerNo;
          const isShifted = shiftedMatrixKeys.has(`${cfGroup}::${row.cf_category}::${period}`);
          return (
            <MatrixCell
              key={period}
              amount={amt}
              isSelected={isSel}
              isShifted={isShifted}
              sourceTypes={getCellForecastSources({ cfCategory: row.cf_category, glGroup: cfGroup, period })}
              onClick={() => onSelectCell({ cfGroup, cfCategory: row.cf_category, period })}
              ariaLabel={`${row.cf_category} ${period}: ${amt}`}
            />
          );
        })}

        {/* Total column */}
        <MatrixCell
          amount={row.total}
          isTotal
          isShifted={rowHasAnyShift}
          isSelected={
            selected?.cfGroup === cfGroup &&
            selected.cfCategory === row.cf_category &&
            selected.period === null &&
            !selected.partnerNo
          }
          onClick={() => onSelectCell({ cfGroup, cfCategory: row.cf_category, period: null })}
          ariaLabel={`${row.cf_category} total: ${row.total}`}
        />
      </tr>

      {/* Level 3 — partner rows (lazy-fetched when expanded) */}
      {expanded && (
        <CategoryPartnerRows
          cfGroup={cfGroup}
          cfCategory={row.cf_category}
          periods={periods}
          from={from}
          to={to}
          scenario={scenario}
          granularity={granularity}
          selected={selected}
          onSelectCell={onSelectCell}
        />
      )}
    </>
  );
}

// ─── Category Partner Rows (lazy fetch) ──────────────────────────────────────

type CategoryPartnerRowsProps = {
  cfGroup: CfGroupCode;
  cfCategory: string;
  periods: string[];
  from: string;
  to: string;
  scenario: string;
  granularity: Granularity;
  selected: SelectedCell | null;
  onSelectCell: (cell: SelectedCell) => void;
};

function CategoryPartnerRows({
  cfGroup, cfCategory, periods, from, to, scenario, granularity, selected, onSelectCell,
}: CategoryPartnerRowsProps) {
  const t = useTranslations('Matrix');
  const colSpan = periods.length + 2; // label + period cols + total col

  const q = useCashflowPartners({
    type: 'actual',
    cf_category: cfCategory,
    cf_group: cfGroup,
    from,
    to,
    scenario,
    granularity,
    limit: 30,
  });

  if (q.isLoading) {
    return (
      <tr>
        <td colSpan={colSpan} className="py-2 pl-12 pr-2">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Skeleton className="h-3 w-36" />
            <span>{t('loadPartners')}</span>
          </div>
        </td>
      </tr>
    );
  }

  if (q.isError || !q.data) {
    return (
      <tr>
        <td colSpan={colSpan} className="py-2 pl-12 pr-2 text-xs text-destructive">
          {t('errorPartners')}
        </td>
      </tr>
    );
  }

  const partners = q.data.data.partners;

  if (partners.length === 0) {
    return (
      <tr>
        <td colSpan={colSpan} className="py-2 pl-12 pr-2 text-xs text-muted-foreground italic">
          {t('noPartners')}
        </td>
      </tr>
    );
  }

  return (
    <>
      {partners.map((p) => (
        <MatrixPartnerRow
          key={`${p.partner_no}-${p.direction}`}
          partner={p}
          cfGroup={cfGroup}
          cfCategory={cfCategory}
          periods={periods}
          selected={selected}
          onSelectCell={onSelectCell}
        />
      ))}
    </>
  );
}

// ─── Matrix Partner Row (Level 3) ────────────────────────────────────────────

type MatrixPartnerRowProps = {
  partner: PartnerItem;
  cfGroup: CfGroupCode;
  cfCategory: string;
  periods: string[];
  selected: SelectedCell | null;
  onSelectCell: (cell: SelectedCell) => void;
};

function MatrixPartnerRow({
  partner, cfGroup, cfCategory, periods, selected, onSelectCell,
}: MatrixPartnerRowProps) {
  const t = useTranslations('Matrix');
  const locale = useLocale() as 'th' | 'en';
  const isOutflow = partner.direction === 'OUTFLOW';

  // Sign amounts: outflow → negative (matches matrix convention)
  function signedAmt(raw: number) {
    return isOutflow ? -Math.abs(raw) : raw;
  }

  const rowIsSelected =
    selected?.cfGroup === cfGroup &&
    selected.cfCategory === cfCategory &&
    selected.partnerNo === partner.partner_no;

  return (
    <tr className="border-b border-border/20 bg-muted/10 hover:bg-accent/10">
      {/* Partner name label — sticky, indent deeper than category */}
      <td
        className="sticky left-0 z-[1] bg-inherit py-1 pl-10 pr-2 text-[11px]"
      >
        <button
          type="button"
          className="flex items-start gap-0 text-left w-full hover:bg-transparent focus:outline-none"
          onClick={() =>
            onSelectCell({
              cfGroup,
              cfCategory,
              period: null,
              partnerNo: partner.partner_no,
              partnerName: partner.partner_name,
            })
          }
        >
          {/* indent dot */}
          <span className="mr-1.5 mt-0.5 shrink-0 text-muted-foreground/40">└</span>
          <span className="min-w-0">
            <span className={cn(
              'font-medium',
              isOutflow ? 'text-destructive/80' : 'text-[hsl(var(--chart-2))]/80',
            )}>
              {partner.partner_name || t('unknownPartner')}
            </span>
            {partner.partner_no && (
              <span className="ml-1 text-muted-foreground/60">({partner.partner_no})</span>
            )}
            <span className="ml-1.5 text-muted-foreground/50">
              · {t('items', { n: partner.transaction_count })}
            </span>
          </span>
        </button>
      </td>

      {/* Per-period cells */}
      {periods.map((period) => {
        const raw = partner.amounts_by_period?.find((a) => a.period === period)?.amount ?? 0;
        const amt = signedAmt(raw);
        const isSel = rowIsSelected && selected?.period === period;
        return (
          <PartnerAmountCell
            key={period}
            amount={amt}
            isSelected={isSel}
            sourceTypes={getCellForecastSources({ cfCategory, glGroup: cfGroup, partnerNo: partner.partner_no, period })}
            onClick={() =>
              onSelectCell({
                cfGroup,
                cfCategory,
                period,
                partnerNo: partner.partner_no,
                partnerName: partner.partner_name,
              })
            }
            ariaLabel={`${partner.partner_name} ${period}: ${amt}`}
          />
        );
      })}

      {/* Total column — no source colour (aggregates all periods) */}
      <PartnerAmountCell
        amount={signedAmt(partner.total_amount)}
        isTotal
        isSelected={rowIsSelected && selected?.period === null}
        onClick={() =>
          onSelectCell({
            cfGroup,
            cfCategory,
            period: null,
            partnerNo: partner.partner_no,
            partnerName: partner.partner_name,
          })
        }
        ariaLabel={`${partner.partner_name} total: ${partner.total_amount}`}
      />
    </tr>
  );
}

// ─── Partner Amount Cell (lightweight, no shift indicator) ───────────────────

function PartnerAmountCell({
  amount,
  isTotal,
  isSelected,
  sourceTypes,
  onClick,
  ariaLabel,
}: {
  amount: number;
  isTotal?: boolean;
  isSelected?: boolean;
  sourceTypes?: ForecastSource[];
  onClick: () => void;
  ariaLabel: string;
}) {
  const locale = useLocale() as 'th' | 'en';
  const display =
    amount === 0
      ? '—'
      : formatCompactTHB(Math.abs(amount), locale).replace('฿', '').replace('฿', '');

  const singleSource = !isSelected && sourceTypes?.length === 1 ? sourceTypes[0] : null;
  const multiSource  = !isSelected && (sourceTypes?.length ?? 0) > 1;

  const sourceStyle: CSSProperties | undefined = singleSource
    ? {
        backgroundColor: SOURCE_COLORS[singleSource].bg,
        boxShadow: `inset 0 0 0 1px ${SOURCE_COLORS[singleSource].border}`,
      }
    : undefined;

  return (
    <td
      role="gridcell"
      aria-label={ariaLabel}
      aria-selected={isSelected ?? false}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(); }
      }}
      tabIndex={0}
      style={sourceStyle}
      className={cn(
        'relative px-2 py-1 text-right text-[11px] tabular-nums whitespace-nowrap transition-colors',
        'cursor-pointer hover:bg-muted/60 focus:bg-muted focus:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring',
        isTotal && 'border-l border-border/40 font-medium',
        isSelected && 'ring-2 ring-inset ring-primary bg-primary/10',
        amount < 0 && !isSelected && 'text-destructive/80',
        amount > 0 && !isSelected && 'text-foreground/70',
        amount === 0 && 'text-muted-foreground/30',
      )}
    >
      {multiSource && sourceTypes && (
        <span className="absolute top-0.5 right-0.5 flex gap-[2px]">
          {sourceTypes.map((src) => (
            <span
              key={src}
              aria-hidden
              style={{ backgroundColor: SOURCE_COLORS[src].dot }}
              className="h-1.5 w-1.5 rounded-full"
            />
          ))}
        </span>
      )}
      {display}
    </td>
  );
}

// ─── Group Header Row ─────────────────────────────────────────────────────────

type GroupHeaderRowProps = {
  cfGroup: CfGroupCode;
  subtotalByPeriod: Array<{ period: string; amount: number }>;
  periods: string[];
  expanded: boolean;
  onToggle: () => void;
  selected: SelectedCell | null;
  onSelectCell: (cell: SelectedCell) => void;
};

export function GroupHeaderRow({
  cfGroup,
  subtotalByPeriod,
  periods,
  expanded,
  onToggle,
  selected,
  onSelectCell,
}: GroupHeaderRowProps) {
  const t = useTranslations('Matrix');
  const groupLabel =
    cfGroup === 'OPERATING' ? t('groupOperating') :
    cfGroup === 'INVESTING' ? t('groupInvesting') : t('groupFinancing');

  const total = subtotalByPeriod.reduce((s, p) => s + p.amount, 0);

  return (
    <tr className="border-b border-border bg-muted/40">
      <td className="px-2 py-1.5 text-xs sticky left-0 bg-muted/40 z-[1]">
        <button
          type="button"
          aria-expanded={expanded}
          aria-label={`${expanded ? t('collapse') : t('expand')} ${groupLabel}`}
          onClick={onToggle}
          className={cn(
            'inline-flex items-center gap-1.5 font-semibold text-foreground',
            'hover:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded px-1 -ml-1',
          )}
        >
          {expanded
            ? <ChevronDown className="h-3.5 w-3.5 shrink-0" />
            : <ChevronRight className="h-3.5 w-3.5 shrink-0" />}
          {groupLabel}
        </button>
      </td>
      {periods.map((period) => {
        const amt = subtotalByPeriod.find((p) => p.period === period)?.amount ?? 0;
        const isSel =
          selected?.cfGroup === cfGroup &&
          selected.cfCategory === null &&
          selected.period === period;
        return (
          <MatrixCell
            key={period}
            amount={amt}
            isSubtotal
            isSelected={isSel}
            sourceTypes={getCellForecastSources({ glGroup: cfGroup, period })}
            onClick={() => onSelectCell({ cfGroup, cfCategory: null, period })}
            ariaLabel={`${groupLabel} ${period}: ${amt}`}
          />
        );
      })}
      <MatrixCell
        amount={total}
        isTotal
        isSubtotal
        isSelected={
          selected?.cfGroup === cfGroup &&
          selected.cfCategory === null &&
          selected.period === null
        }
        onClick={() => onSelectCell({ cfGroup, cfCategory: null, period: null })}
        ariaLabel={`${groupLabel} total: ${total}`}
      />
    </tr>
  );
}
