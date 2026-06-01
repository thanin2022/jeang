'use client';

import { useTranslations, useLocale } from 'next-intl';

type PeriodPickerProps =
  | { mode: 'day'; value: string; onChange: (ym: string) => void }   // value = YYYY-MM
  | { mode: 'year'; value: string; onChange: (y: string) => void };  // value = YYYY

function listYears(): string[] {
  const now = new Date().getUTCFullYear();
  const years: string[] = [];
  for (let y = now - 3; y <= now + 1; y++) years.push(String(y));
  return years;
}

const MONTHS: Array<{ value: string; th: string; en: string }> = [
  { value: '01', th: 'ม.ค.', en: 'Jan' },
  { value: '02', th: 'ก.พ.', en: 'Feb' },
  { value: '03', th: 'มี.ค.', en: 'Mar' },
  { value: '04', th: 'เม.ย.', en: 'Apr' },
  { value: '05', th: 'พ.ค.', en: 'May' },
  { value: '06', th: 'มิ.ย.', en: 'Jun' },
  { value: '07', th: 'ก.ค.', en: 'Jul' },
  { value: '08', th: 'ส.ค.', en: 'Aug' },
  { value: '09', th: 'ก.ย.', en: 'Sep' },
  { value: '10', th: 'ต.ค.', en: 'Oct' },
  { value: '11', th: 'พ.ย.', en: 'Nov' },
  { value: '12', th: 'ธ.ค.', en: 'Dec' },
];

const SELECT_CLASS =
  'rounded-md border border-input bg-background px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-ring';

export function PeriodPicker(props: PeriodPickerProps) {
  const t = useTranslations('CashflowGL');
  const locale = useLocale() as 'th' | 'en';

  if (props.mode === 'year') {
    return (
      <div className="flex items-center gap-2">
        <label className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          {t('selectYear')}
        </label>
        <select
          value={props.value}
          onChange={(e) => props.onChange(e.target.value)}
          className={SELECT_CLASS}
        >
          {listYears().map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
      </div>
    );
  }

  // mode === 'day' — pick YYYY + MM
  const parts = props.value.split('-');
  const year = parts[0] ?? String(new Date().getUTCFullYear());
  const month = parts[1] ?? '01';

  return (
    <div className="flex items-center gap-2">
      <label className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
        {t('selectMonth')}
      </label>
      <select
        value={year}
        onChange={(e) => props.onChange(`${e.target.value}-${month}`)}
        className={SELECT_CLASS}
      >
        {listYears().map((y) => (
          <option key={y} value={y}>
            {y}
          </option>
        ))}
      </select>
      <select
        value={month}
        onChange={(e) => props.onChange(`${year}-${e.target.value}`)}
        className={SELECT_CLASS}
      >
        {MONTHS.map((m) => (
          <option key={m.value} value={m.value}>
            {locale === 'th' ? m.th : m.en}
          </option>
        ))}
      </select>
    </div>
  );
}
