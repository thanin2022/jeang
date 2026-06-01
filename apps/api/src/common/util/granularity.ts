// granularity.ts — Period builder + date truncation helpers
// ใช้ร่วมกันใน /cashflow/matrix และ endpoints ที่รองรับ granularity
import { BKK_TZ, toBkkDateString } from './date';

export type Granularity = 'day' | 'month' | 'year';

// Re-export BKK_TZ so callers only need one import
export { BKK_TZ };

// YYYY-MM-DD in Bangkok TZ (alias for toBkkDateString from date.ts)
export function toBkkDateKey(d: Date): string {
  return toBkkDateString(d);
}

// YYYY-MM in Bangkok TZ
export function toBkkYearMonth(d: Date): string {
  return toBkkDateString(d).slice(0, 7);
}

// YYYY in Bangkok TZ
export function toBkkYear(d: Date): string {
  return toBkkDateString(d).slice(0, 4);
}

// แปลง granularity → PostgreSQL TO_CHAR format string
export function granularityToSqlFormat(g: Granularity): string {
  switch (g) {
    case 'day':   return 'YYYY-MM-DD';
    case 'month': return 'YYYY-MM';
    case 'year':  return 'YYYY';
  }
}

// ดึง period key จาก Date ตาม granularity
export function dateToPeriodKey(d: Date, g: Granularity): string {
  switch (g) {
    case 'day':   return toBkkDateKey(d);
    case 'month': return toBkkYearMonth(d);
    case 'year':  return toBkkYear(d);
  }
}

// สร้างรายการ period strings ครบทุก period ใน range (สำหรับ fill zeros)
export function buildPeriodList(from: Date, to: Date, granularity: Granularity): string[] {
  const periods: string[] = [];
  // Normalize cursor ให้เป็น UTC midnight ของ period แรก
  const cursor = new Date(Date.UTC(
    from.getUTCFullYear(),
    granularity === 'year' ? 0 : from.getUTCMonth(),
    granularity !== 'day' ? 1 : from.getUTCDate(),
  ));

  const toTime = to.getTime();

  while (cursor.getTime() <= toTime) {
    periods.push(dateToPeriodKey(cursor, granularity));

    if (granularity === 'day') {
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    } else if (granularity === 'month') {
      cursor.setUTCMonth(cursor.getUTCMonth() + 1);
    } else {
      cursor.setUTCFullYear(cursor.getUTCFullYear() + 1);
    }
  }

  // Deduplicate while preserving order (safety for TZ edge cases)
  return Array.from(new Set(periods));
}

// คำนวณ default date range ตาม granularity (Bangkok TZ)
export function defaultDateRange(
  granularity: Granularity,
  now: Date = new Date(),
): { from: Date; to: Date } {
  // Get current date key in BKK TZ, parse back as UTC midnight
  const bkkKey = toBkkDateString(now);
  const [yr, mo, dy] = bkkKey.split('-').map(Number);

  if (granularity === 'day') {
    // Current month: 1st → last day
    const from = new Date(Date.UTC(yr, mo - 1, 1));
    const to = new Date(Date.UTC(yr, mo, 0));   // last day of month (day 0 of next)
    return { from, to };
  }

  if (granularity === 'year') {
    // Current year + 2 prior years
    const from = new Date(Date.UTC(yr - 2, 0, 1));
    const to = new Date(Date.UTC(yr, 11, 31));
    return { from, to };
  }

  // month default — last 12 months + next 6 months
  const from = new Date(Date.UTC(yr, mo - 1 - 12, 1));
  const to = new Date(Date.UTC(yr, mo - 1 + 7, 0));  // last day of 6 months ahead
  return { from, to };
}

// Parse ISO date string → Date (Bangkok midnight → UTC equivalent)
export function parseBkkDate(s: string): Date {
  // Accept YYYY-MM-DD, YYYY-MM (normalized to 1st), YYYY (normalized to Jan 1)
  if (/^\d{4}$/.test(s)) return new Date(`${s}-01-01T00:00:00+07:00`);
  if (/^\d{4}-\d{2}$/.test(s)) return new Date(`${s}-01T00:00:00+07:00`);
  return new Date(`${s}T00:00:00+07:00`);
}

// Normalize a from/to date pair to period boundaries based on granularity
// e.g. year granularity + from='2025-05-15' → from normalized to '2025-01-01'
export function normalizeRange(
  from: Date,
  to: Date,
  granularity: Granularity,
): { from: Date; to: Date } {
  if (granularity === 'day') return { from, to };

  if (granularity === 'month') {
    // Snap from to 1st of that month, to to last day of that month
    const normFrom = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), 1));
    const normTo = new Date(Date.UTC(to.getUTCFullYear(), to.getUTCMonth() + 1, 0));
    return { from: normFrom, to: normTo };
  }

  // year — snap to Jan 1 and Dec 31
  const normFrom = new Date(Date.UTC(from.getUTCFullYear(), 0, 1));
  const normTo = new Date(Date.UTC(to.getUTCFullYear(), 11, 31));
  return { from: normFrom, to: normTo };
}
