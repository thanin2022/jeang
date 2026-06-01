'use client';

import { useTranslations } from 'next-intl';
import { useScenario } from '@/contexts/scenario-context';
import type { ScenarioCode } from '@/contexts/scenario-context';
import { PeriodPicker } from './period-picker';
import type { Granularity } from '@cashflow/shared-types';

type GlFiltersBarProps = {
  granularity: Granularity;
  onGranularityChange: (g: Granularity) => void;
  yearMonth: string;   // YYYY-MM (used for day mode AND forecast month start)
  onYearMonthChange: (ym: string) => void;
  year: string;        // YYYY (used for year mode AND actual month-year select)
  onYearChange: (y: string) => void;
  showScenario?: boolean;  // default true — set false for actual data
  dataType?: 'actual' | 'forecast';  // controls period picker in month mode
};

const GRAN_OPTIONS: Array<{
  value: Granularity;
  labelKey: 'granularityDay' | 'granularityMonth' | 'granularityYear';
}> = [
  { value: 'day',   labelKey: 'granularityDay' },
  { value: 'month', labelKey: 'granularityMonth' },
  { value: 'year',  labelKey: 'granularityYear' },
];

const SCN_OPTIONS: Array<{
  code: ScenarioCode;
  labelKey: 'PESSIMISTIC' | 'BASE' | 'OPTIMISTIC';
}> = [
  { code: 'PESSIMISTIC', labelKey: 'PESSIMISTIC' },
  { code: 'BASE',        labelKey: 'BASE' },
  { code: 'OPTIMISTIC',  labelKey: 'OPTIMISTIC' },
];

const BTN_BASE =
  'rounded-md border px-3 py-1.5 text-xs font-medium transition-colors';
const BTN_ACTIVE =
  'border-primary bg-primary/10 font-bold text-primary';
const BTN_INACTIVE =
  'border-input bg-background text-muted-foreground hover:bg-muted';

export function GlFiltersBar({
  granularity,
  onGranularityChange,
  yearMonth,
  onYearMonthChange,
  year,
  onYearChange,
  showScenario = true,
  dataType = 'forecast',
}: GlFiltersBarProps) {
  const t = useTranslations('CashflowGL');
  const tScn = useTranslations('Scenario');
  const { scenario, setScenario } = useScenario();

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-lg border bg-card p-3">
      {/* Granularity toggle */}
      <div className="flex gap-1">
        {GRAN_OPTIONS.map((o) => (
          <button
            key={o.value}
            type="button"
            onClick={() => onGranularityChange(o.value)}
            className={`${BTN_BASE} ${granularity === o.value ? BTN_ACTIVE : BTN_INACTIVE}`}
          >
            {t(o.labelKey)}
          </button>
        ))}
      </div>

      {/* Period picker — day mode: month picker, year mode: year picker */}
      {granularity === 'day' && (
        <PeriodPicker mode="day" value={yearMonth} onChange={onYearMonthChange} />
      )}
      {granularity === 'year' && (
        <PeriodPicker mode="year" value={year} onChange={onYearChange} />
      )}
      {/* Month mode: actual → year picker (JAN-DEC of selected year),
                     forecast → month picker (12 months starting from selected month) */}
      {granularity === 'month' && dataType === 'actual' && (
        <PeriodPicker mode="year" value={year} onChange={onYearChange} />
      )}
      {granularity === 'month' && dataType === 'forecast' && (
        <PeriodPicker mode="day" value={yearMonth} onChange={onYearMonthChange} />
      )}

      {/* Scenario picker — hidden for actual data */}
      {showScenario && (
        <div className="ml-auto flex items-center gap-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            {t('scenarioLabel')}
          </span>
          <div className="flex gap-1">
            {SCN_OPTIONS.map((s) => (
              <button
                key={s.code}
                type="button"
                onClick={() => setScenario(s.code)}
                className={`rounded-md border px-2 py-1 text-xs font-medium transition-colors ${
                  scenario === s.code ? BTN_ACTIVE : BTN_INACTIVE
                }`}
              >
                {tScn(s.labelKey)}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
