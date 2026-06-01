'use client';

import { useState, useCallback, useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useScenario } from '@/contexts/scenario-context';
import { useCashflowByGlGroup } from '@/lib/queries/useCashflowByGlGroup';
import { GlFiltersBar } from './gl-filters-bar';
import { GlMatrixTable } from './gl-matrix-table';
import { GlMatrixSkeleton } from './gl-matrix-skeleton';
import { DocumentPopup } from './document-popup';
import { RoleSwitcher } from './role-switcher';
import { MatrixSourceLegend } from './matrix-source-legend';
import type { ExpansionState, SelectedPartner, Granularity } from './gl-matrix.types';

// ── Props ─────────────────────────────────────────────────────────────────────

type CashflowGlPageProps = {
  type?: 'actual' | 'forecast';  // default 'forecast' (original behaviour)
};

// ── Date range helpers ────────────────────────────────────────────────────────

function currentYearMonth(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

function currentYear(): string {
  return String(new Date().getFullYear());
}

/**
 * Compute the API date range from current filter state.
 * - actual + month: Jan 1 → Dec 31 of selected year (full calendar year)
 * - forecast + month: selected month → selected month + 11 (12 months forward)
 */
function resolveRange(
  granularity: Granularity,
  yearMonth: string,
  year: string,
  type: 'actual' | 'forecast',
): { from: string; to: string } {
  if (granularity === 'day') {
    const [y, m] = yearMonth.split('-').map(Number);
    const from = `${yearMonth}-01`;
    const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
    return { from, to: `${yearMonth}-${String(lastDay).padStart(2, '0')}` };
  }

  if (granularity === 'year') {
    return { from: `${year}-01-01`, to: `${year}-12-31` };
  }

  // Month granularity ─────────────────────────────────────────────────────────
  if (type === 'actual') {
    // Full calendar year — Jan 1 to Dec 31 of selected year
    return { from: `${year}-01-01`, to: `${year}-12-31` };
  }

  // Forecast: 12 months starting from selected month (yearMonth = YYYY-MM)
  const [fy, fm] = yearMonth.split('-').map(Number);
  const fromD = new Date(Date.UTC(fy, fm - 1, 1));                    // 1st of start month
  const toD   = new Date(Date.UTC(fy, fm - 1 + 12, 0));               // last day 12 months later
  return { from: fromD.toISOString().slice(0, 10), to: toD.toISOString().slice(0, 10) };
}

/** Convert a selected period + granularity to a document from/to date range */
function periodToDocRange(
  period: string | null | undefined,
  granularity: Granularity,
  fallbackFrom: string,
  fallbackTo: string,
): { docFrom: string; docTo: string } {
  if (!period) return { docFrom: fallbackFrom, docTo: fallbackTo };
  if (granularity === 'day') return { docFrom: period, docTo: period };
  if (granularity === 'year') return { docFrom: `${period}-01-01`, docTo: `${period}-12-31` };
  // month: 'YYYY-MM'
  const [y, m] = period.split('-').map(Number);
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return {
    docFrom: `${period}-01`,
    docTo: `${period}-${String(lastDay).padStart(2, '0')}`,
  };
}

// ── Component ─────────────────────────────────────────────────────────────────

export function CashflowGlPage({ type = 'forecast' }: CashflowGlPageProps) {
  const t = useTranslations('CashflowGL');
  const router = useRouter();
  const params = useSearchParams();
  const { scenario } = useScenario();

  const isActual = type === 'actual';

  // ── URL state ──────────────────────────────────────────────────────────────
  const granularity = (params.get('gran') ?? 'month') as Granularity;
  const yearMonth = params.get('ym') ?? currentYearMonth();
  const year = params.get('y') ?? currentYear();

  function setParam(key: string, value: string) {
    const sp = new URLSearchParams(params.toString());
    sp.set(key, value);
    router.replace(`?${sp.toString()}`, { scroll: false });
  }

  function handleGranularityChange(g: Granularity) {
    setParam('gran', g);
  }
  function handleYearMonthChange(ym: string) {
    setParam('ym', ym);
  }
  function handleYearChange(y: string) {
    setParam('y', y);
  }

  // ── Date range for API ─────────────────────────────────────────────────────
  const { from, to } = useMemo(
    () => resolveRange(granularity, yearMonth, year, type),
    [granularity, yearMonth, year, type],
  );

  // ── Expansion state ────────────────────────────────────────────────────────
  const [expansion, setExpansion] = useState<ExpansionState>({ groups: {} });

  const handleToggleGroup = useCallback((groupCode: string) => {
    setExpansion((prev) => ({
      groups: {
        ...prev.groups,
        [groupCode]: !prev.groups[groupCode],
      },
    }));
  }, []);

  // ── Document popup ─────────────────────────────────────────────────────────
  const [selectedPartner, setSelectedPartner] = useState<SelectedPartner | null>(null);
  const [docFrom, setDocFrom] = useState(from);
  const [docTo,   setDocTo]   = useState(to);

  const handlePartnerClick = useCallback((partner: SelectedPartner) => {
    const { docFrom: pFrom, docTo: pTo } = periodToDocRange(
      partner.period, granularity, from, to,
    );
    setDocFrom(pFrom);
    setDocTo(pTo);
    setSelectedPartner(partner);
  }, [granularity, from, to]);

  const handlePopupClose = useCallback(() => {
    setSelectedPartner(null);
  }, []);

  // ── Data query ─────────────────────────────────────────────────────────────
  const q = useCashflowByGlGroup({
    type,
    granularity,
    from,
    to,
    scenario,
  });

  return (
    <div className="flex flex-col gap-4">
      {/* Filters + Role switcher */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <GlFiltersBar
          granularity={granularity}
          onGranularityChange={handleGranularityChange}
          yearMonth={yearMonth}
          onYearMonthChange={handleYearMonthChange}
          year={year}
          onYearChange={handleYearChange}
          showScenario={!isActual}
          dataType={type}
        />
        {!isActual && <RoleSwitcher />}
      </div>

      {/* Forecast source legend — forecast only */}
      {!isActual && <MatrixSourceLegend />}

      {/* Matrix */}
      {q.isLoading && <GlMatrixSkeleton />}

      {q.isError && (
        <div className="rounded-lg border bg-card p-6 text-center">
          <p className="text-sm text-destructive">{t('errorLoad')}</p>
          <button
            type="button"
            onClick={() => q.refetch()}
            className="mt-2 text-xs text-muted-foreground underline hover:text-foreground"
          >
            {t('retry')}
          </button>
        </div>
      )}

      {q.data && (
        <GlMatrixTable
          data={q.data.data}
          expansion={expansion}
          onToggleGroup={handleToggleGroup}
          onPartnerClick={handlePartnerClick}
          type={type}
          scenario={scenario}
          from={from}
          to={to}
          granularity={granularity}
        />
      )}

      {/* Document popup (portal-like fixed overlay) */}
      <DocumentPopup
        selected={selectedPartner}
        from={docFrom}
        to={docTo}
        type={type}
        scenario={scenario}
        granularity={granularity}
        onClose={handlePopupClose}
      />
    </div>
  );
}
