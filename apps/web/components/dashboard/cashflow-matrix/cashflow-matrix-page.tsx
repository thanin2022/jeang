'use client';

import { useState, useMemo } from 'react';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useCashflowMatrix } from '@/lib/queries/useCashflowMatrix';
import { useKpiStrip } from '@/lib/queries/useKpiStrip';
import { useScenario } from '@/contexts/scenario-context';
import { FiltersBar } from './filters-bar';
import { MatrixTable } from './matrix-table';
import { MatrixSkeleton } from './matrix-skeleton';
import { EmptyState } from './empty-state';
import { WidgetError } from '@/components/shared/widget-error';
import { RoleSwitcher } from '@/components/dashboard/cashflow-gl/role-switcher';
import { DocumentPopup } from '@/components/dashboard/cashflow-gl/document-popup';
import { MatrixSourceLegend } from '@/components/dashboard/cashflow-gl/matrix-source-legend';
import type { SelectedPartner } from '@/components/dashboard/cashflow-gl/gl-matrix.types';
import type { Granularity } from '@cashflow/shared-types';
import type { CashflowMatrix, SelectedCell } from './matrix.types';

// ── Date range helpers ────────────────────────────────────────────────────────

function currentYearMonth(): string {
  const now = new Date();
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
}

function currentYear(): string {
  return String(new Date().getUTCFullYear());
}

function resolveRange(
  granularity: Granularity,
  yearMonth: string,
  year: string,
): { from: string; to: string } {
  const now = new Date();

  if (granularity === 'day') {
    const [y, m] = yearMonth.split('-').map(Number);
    const from = `${yearMonth}-01`;
    const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
    return { from, to: `${yearMonth}-${String(lastDay).padStart(2, '0')}` };
  }

  if (granularity === 'year') {
    return { from: `${year}-01-01`, to: `${year}-12-31` };
  }

  // Month: last 12 months + next 6 months (original behaviour)
  const fromD = new Date(Date.UTC(now.getUTCFullYear() - 1, now.getUTCMonth(), 1));
  const toD   = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 7, 0));
  return { from: fromD.toISOString().slice(0, 10), to: toD.toISOString().slice(0, 10) };
}

/** Narrow a SelectedCell period+granularity to an exact date range for the popup */
function cellPeriodRange(
  period: string | null,
  granularity: Granularity,
  apiFrom: string,
  apiTo: string,
): { from: string; to: string } {
  if (!period) return { from: apiFrom, to: apiTo };
  if (granularity === 'day') return { from: period, to: period };
  if (granularity === 'year') return { from: `${period}-01-01`, to: `${period}-12-31` };
  // month
  const [y, m] = period.split('-').map(Number);
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return { from: `${period}-01`, to: `${period}-${String(lastDay).padStart(2, '0')}` };
}

// ── Component ─────────────────────────────────────────────────────────────────

export function CashflowMatrixPage() {
  const t = useTranslations('Matrix');
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const { scenario } = useScenario();

  // ── URL-derived filter state ───────────────────────────────────────────────
  const granularity = (sp.get('g') ?? 'month') as Granularity;
  const yearMonth   = sp.get('ym') ?? currentYearMonth();
  const year        = sp.get('y')  ?? currentYear();

  // Month-mode custom range — local state (NOT in URL to keep it simple)
  const defaultMonthRange = useMemo(
    () => resolveRange('month', yearMonth, year),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [], // only on mount; user can adjust via inputs
  );
  const [from, setFrom] = useState(sp.get('from') ?? defaultMonthRange.from);
  const [to,   setTo]   = useState(sp.get('to')   ?? defaultMonthRange.to);

  // ── Effective API range (granularity-aware) ────────────────────────────────
  const { from: apiFrom, to: apiTo } = useMemo(() => {
    if (granularity === 'month') return { from, to };
    return resolveRange(granularity, yearMonth, year);
  }, [granularity, from, to, yearMonth, year]);

  // ── Cell selection — drives both visual highlight and popup ────────────────
  const [selected, setSelected] = useState<SelectedCell | null>(null);
  const [popupPartner, setPopupPartner] = useState<SelectedPartner | null>(null);

  /** Date range for the DocumentPopup — narrows to the clicked period */
  const popupRange = useMemo(
    () => cellPeriodRange(selected?.period ?? null, granularity, apiFrom, apiTo),
    [selected?.period, granularity, apiFrom, apiTo],
  );

  // ── URL helpers ────────────────────────────────────────────────────────────
  function updateParam(key: string, value: string) {
    const p = new URLSearchParams(sp.toString());
    p.set(key, value);
    router.replace(`${pathname}?${p.toString()}`, { scroll: false });
  }

  function handleGranularityChange(g: Granularity) {
    updateParam('g', g);
    closePopup();
    const r = resolveRange(g, yearMonth, year);
    setFrom(r.from);
    setTo(r.to);
  }

  function handleYearMonthChange(ym: string) { updateParam('ym', ym); }
  function handleYearChange(y: string)       { updateParam('y', y); }

  function handleReset() {
    const r = resolveRange('month', currentYearMonth(), currentYear());
    setFrom(r.from);
    setTo(r.to);
    closePopup();
    router.replace(pathname, { scroll: false });
  }

  /** Cell click → highlight cell + open DocumentPopup.
   *  If a partner cell was clicked, forward partner_no / partner_name so the
   *  popup filters to that specific partner within the category. */
  function handleCellClick(cell: SelectedCell) {
    setSelected(cell);
    setPopupPartner({
      partner_no:   cell.partnerNo   ?? '',
      partner_name: cell.partnerName ?? '',
      gl_group:     '',
      period:       cell.period,
      cf_category:  cell.cfCategory,
      cf_group:     cell.cfGroup,
    });
  }

  function closePopup() {
    setPopupPartner(null);
    setSelected(null);
  }

  // ── Data queries ───────────────────────────────────────────────────────────
  const query = useCashflowMatrix({ from: apiFrom, to: apiTo, scenario, granularity });
  const kpiQ  = useKpiStrip();
  const openingBalance: number =
    (kpiQ.data?.data as { opening_balance?: { value?: number } } | undefined)
      ?.opening_balance?.value ?? 0;

  const matrixData: CashflowMatrix | null = query.data
    ? (query.data.data as CashflowMatrix)
    : null;

  const hasData =
    matrixData !== null &&
    matrixData.groups.length > 0 &&
    matrixData.periods.length > 0;

  return (
    <div className="space-y-4">
      {/* Page header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">{t('pageTitle')}</h1>
        <p className="text-sm text-muted-foreground">{t('pageSubtitle')}</p>
      </div>

      {/* Filters + Role switcher */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <FiltersBar
          granularity={granularity}
          onGranularityChange={handleGranularityChange}
          yearMonth={yearMonth}
          onYearMonthChange={handleYearMonthChange}
          year={year}
          onYearChange={handleYearChange}
          from={from}
          to={to}
          onFromChange={setFrom}
          onToChange={setTo}
          onReset={handleReset}
        />
        <RoleSwitcher />
      </div>

      {/* Forecast source legend */}
      <MatrixSourceLegend />

      {/* Full-width Matrix — no side panel */}
      {query.isLoading && <MatrixSkeleton />}
      {query.isError && <WidgetError onRetry={() => void query.refetch()} />}
      {!query.isLoading && !query.isError && !hasData && <EmptyState />}
      {hasData && matrixData && (
        <MatrixTable
          data={matrixData}
          granularity={granularity}
          openingBalance={openingBalance}
          from={apiFrom}
          to={apiTo}
          selected={selected}
          onSelectCell={handleCellClick}
        />
      )}

      {/* DocumentPopup — same component as /dashboard/cashflow-gl */}
      <DocumentPopup
        selected={popupPartner}
        from={popupRange.from}
        to={popupRange.to}
        type="forecast"
        scenario={scenario}
        granularity={granularity}
        onClose={closePopup}
      />
    </div>
  );
}
