const BKK_TZ = 'Asia/Bangkok';

/**
 * Returns true if the given period string matches today in Bangkok time.
 * period format: 'YYYY-MM-DD' (day), 'YYYY-MM' (month), 'YYYY' (year)
 */
export function isCurrentPeriod(
  period: string,
  granularity: 'day' | 'month' | 'year',
): boolean {
  const now = new Date();
  const bkk = new Intl.DateTimeFormat('en-CA', {
    timeZone: BKK_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now); // 'YYYY-MM-DD'
  if (granularity === 'day')   return period === bkk;
  if (granularity === 'month') return period === bkk.slice(0, 7); // 'YYYY-MM'
  return period === bkk.slice(0, 4); // 'YYYY'
}

/**
 * Format a number as currency (default THB)
 */
export function formatCurrency(
  value: number,
  currency = 'THB',
  locale = 'th-TH',
): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
}

/**
 * Format a large number with M/B suffix
 */
export function formatCompact(value: number, locale = 'th-TH'): string {
  return new Intl.NumberFormat(locale, {
    notation: 'compact',
    compactDisplay: 'short',
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(value);
}

/**
 * Format a number with comma separators
 */
export function formatNumber(value: number, locale = 'th-TH'): string {
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

/**
 * Format a date string (ISO or YYYYMMDD) to Bangkok local date
 */
export function formatDate(dateStr: string, locale = 'th-TH'): string {
  const date = new Date(dateStr);
  return new Intl.DateTimeFormat(locale, {
    timeZone: BKK_TZ,
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date);
}

/**
 * Format YYYY-MM to Thai/English month-year
 */
export function formatYearMonth(ym: string, locale = 'th-TH'): string {
  const [year, month] = ym.split('-');
  const date = new Date(Number(year), Number(month) - 1, 1);
  return new Intl.DateTimeFormat(locale, {
    timeZone: BKK_TZ,
    year: 'numeric',
    month: 'short',
  }).format(date);
}

/**
 * Format a percentage value
 */
export function formatPercent(value: number, locale = 'th-TH'): string {
  return new Intl.NumberFormat(locale, {
    style: 'percent',
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(value / 100);
}

/**
 * Format variance — positive = over budget (red), negative = under (green)
 */
export function varianceColor(variance: number): string {
  if (variance > 0) return 'text-destructive';
  if (variance < 0) return 'text-green-600 dark:text-green-400';
  return 'text-muted-foreground';
}

// ─── Step 5 additions ─────────────────────────────────────────────────────────

/**
 * Compact THB — แสดงเป็น ฿42.35M / ฿1.2B
 * ใช้สำหรับ KPI cards, Scenario Picker, Waterfall axis
 */
export function formatCompactTHB(value: number, locale: 'th' | 'en' = 'th'): string {
  const abs = Math.abs(value);
  if (abs >= 1_000_000_000) {
    return `฿${(value / 1_000_000_000).toFixed(2)}B`;
  }
  if (abs >= 1_000_000) {
    return `฿${(value / 1_000_000).toFixed(2)}M`;
  }
  if (abs >= 1_000) {
    return `฿${(value / 1_000).toFixed(1)}K`;
  }
  return new Intl.NumberFormat(locale === 'th' ? 'th-TH' : 'en-US', {
    style: 'currency',
    currency: 'THB',
    maximumFractionDigits: 0,
  }).format(value);
}

/**
 * Delta display — "+12.4%" / "−33%" พร้อม sign indicator
 * ใช้สำหรับ KPI sub-text และ Scenario delta badges
 */
export function formatDelta(
  value: number,
  locale: 'th' | 'en' = 'th',
): { text: string; sign: 'up' | 'down' | 'flat' } {
  const sign = value > 0.005 ? 'up' : value < -0.005 ? 'down' : 'flat';
  const pct = new Intl.NumberFormat(locale === 'th' ? 'th-TH' : 'en-US', {
    style: 'percent',
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
    signDisplay: 'always',
  }).format(value);
  return { text: pct, sign };
}

// ─── Step 7 additions ─────────────────────────────────────────────────────────

/**
 * formatTHB — full-precision THB, e.g. ฿1,234,567.89
 * ใช้ใน drilldown panel ที่ต้องการความแม่นยำ
 */
export function formatTHB(value: number, locale: 'th' | 'en' = 'th'): string {
  const sign = value < 0 ? '-' : '';
  const abs = Math.abs(value);
  const formatted = new Intl.NumberFormat(locale === 'th' ? 'th-TH' : 'en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(abs);
  return `${sign}฿${formatted}`;
}

// ─── Step 6 additions ─────────────────────────────────────────────────────────

/**
 * formatShortMonth — 'YYYY-MM-DD' หรือ ISO string → 'มี.ค.' (th) / 'Mar' (en)
 */
export function formatShortMonth(dateStr: string, locale: 'th' | 'en' = 'th'): string {
  const date = new Date(dateStr);
  return new Intl.DateTimeFormat(locale === 'th' ? 'th-TH' : 'en-US', {
    timeZone: BKK_TZ,
    month: 'short',
  }).format(date);
}

/**
 * formatShortDate — 'YYYY-MM-DD' → '15 มี.ค.' (th) / '15 Mar' (en)
 */
export function formatShortDate(dateStr: string, locale: 'th' | 'en' = 'th'): string {
  const date = new Date(dateStr);
  return new Intl.DateTimeFormat(locale === 'th' ? 'th-TH' : 'en-US', {
    timeZone: BKK_TZ,
    day: 'numeric',
    month: 'short',
  }).format(date);
}

/**
 * formatMonthYear — 'YYYY-MM-DD' → 'มี.ค. 2569' (th) / 'Mar 2026' (en)
 */
export function formatMonthYear(dateStr: string, locale: 'th' | 'en' = 'th'): string {
  const date = new Date(dateStr);
  return new Intl.DateTimeFormat(locale === 'th' ? 'th-TH' : 'en-US', {
    timeZone: BKK_TZ,
    month: 'short',
    year: 'numeric',
  }).format(date);
}

/**
 * toBkkDateKey — Date object → 'YYYY-MM-DD' in Asia/Bangkok timezone
 */
export function toBkkDateKey(date: Date): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: BKK_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const p: Record<string, string> = {};
  for (const { type, value } of parts) p[type] = value;
  return `${p.year}-${p.month}-${p.day}`;
}
