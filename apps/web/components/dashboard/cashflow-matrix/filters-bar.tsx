'use client';

import { useTranslations } from 'next-intl';
import { Calendar } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useScenario } from '@/contexts/scenario-context';
import type { ScenarioCode } from '@/contexts/scenario-context';
import { PeriodPicker } from '@/components/dashboard/cashflow-gl/period-picker';
import type { Granularity } from '@cashflow/shared-types';

type FiltersBarProps = {
  granularity: Granularity;
  onGranularityChange: (g: Granularity) => void;
  yearMonth: string;
  onYearMonthChange: (ym: string) => void;
  year: string;
  onYearChange: (y: string) => void;
  from: string;
  to: string;
  onFromChange: (v: string) => void;
  onToChange: (v: string) => void;
  onReset: () => void;
};

const GRAN_OPTS: Array<{
  value: Granularity;
  key: 'granularityDay' | 'granularityMonth' | 'granularityYear';
}> = [
  { value: 'day',   key: 'granularityDay' },
  { value: 'month', key: 'granularityMonth' },
  { value: 'year',  key: 'granularityYear' },
];

const SCENARIOS: { code: ScenarioCode; labelKey: 'PESSIMISTIC' | 'BASE' | 'OPTIMISTIC' }[] = [
  { code: 'PESSIMISTIC', labelKey: 'PESSIMISTIC' },
  { code: 'BASE',        labelKey: 'BASE' },
  { code: 'OPTIMISTIC',  labelKey: 'OPTIMISTIC' },
];

const BTN_BASE    = 'rounded-md border px-3 py-1.5 text-xs font-medium transition-colors';
const BTN_ACTIVE  = 'border-primary bg-primary/10 font-bold text-primary';
const BTN_INACTIVE = 'border-input bg-background text-muted-foreground hover:bg-muted';

export function FiltersBar({
  granularity,
  onGranularityChange,
  yearMonth,
  onYearMonthChange,
  year,
  onYearChange,
  from,
  to,
  onFromChange,
  onToChange,
  onReset,
}: FiltersBarProps) {
  const t = useTranslations('Matrix');
  const tScenario = useTranslations('Scenario');
  const { scenario, setScenario } = useScenario();

  return (
    <div className="flex flex-wrap items-end gap-3 rounded-lg border bg-card p-3">

      {/* ── Granularity toggle ── */}
      <div className="flex flex-col gap-1">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          {t('filterView')}
        </span>
        <div className="flex gap-1">
          {GRAN_OPTS.map((o) => (
            <button
              key={o.value}
              type="button"
              onClick={() => onGranularityChange(o.value)}
              className={`${BTN_BASE} ${granularity === o.value ? BTN_ACTIVE : BTN_INACTIVE}`}
            >
              {t(o.key)}
            </button>
          ))}
        </div>
      </div>

      {/* ── Period picker — shown for day and year modes ── */}
      {granularity === 'day' && (
        <PeriodPicker mode="day" value={yearMonth} onChange={onYearMonthChange} />
      )}
      {granularity === 'year' && (
        <PeriodPicker mode="year" value={year} onChange={onYearChange} />
      )}

      {/* ── Custom date range — month mode only ── */}
      {granularity === 'month' && (
        <>
          <div className="flex flex-col gap-1">
            <label
              htmlFor="matrix-from"
              className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground"
            >
              {t('filterFrom')}
            </label>
            <div className="relative">
              <Calendar className="pointer-events-none absolute left-2 top-2 h-3.5 w-3.5 text-muted-foreground" />
              <input
                id="matrix-from"
                type="date"
                value={from}
                onChange={(e) => onFromChange(e.target.value)}
                className="rounded-md border border-input bg-background py-1.5 pl-7 pr-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="matrix-to"
              className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground"
            >
              {t('filterTo')}
            </label>
            <div className="relative">
              <Calendar className="pointer-events-none absolute left-2 top-2 h-3.5 w-3.5 text-muted-foreground" />
              <input
                id="matrix-to"
                type="date"
                value={to}
                onChange={(e) => onToChange(e.target.value)}
                className="rounded-md border border-input bg-background py-1.5 pl-7 pr-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
          </div>
        </>
      )}

      {/* ── Scenario toggle ── */}
      <div className="flex flex-col gap-1">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          {t('filterScenario')}
        </span>
        <div className="flex gap-1">
          {SCENARIOS.map((s) => (
            <button
              key={s.code}
              type="button"
              onClick={() => setScenario(s.code)}
              className={`${BTN_BASE} ${scenario === s.code ? BTN_ACTIVE : BTN_INACTIVE}`}
            >
              {tScenario(s.labelKey)}
            </button>
          ))}
        </div>
      </div>

      {/* ── Reset ── */}
      <div className="ml-auto flex items-end">
        <Button variant="ghost" size="sm" onClick={onReset}>
          {t('resetFilters')}
        </Button>
      </div>
    </div>
  );
}
