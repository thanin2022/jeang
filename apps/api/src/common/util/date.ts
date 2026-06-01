// แปลง Date → 'YYYY-MM-DD' ใน timezone Asia/Bangkok
// ใช้ Intl.DateTimeFormat แทน library เพื่อเลี่ยง dep เพิ่ม
export const BKK_TZ = 'Asia/Bangkok';

export function toBkkDateString(d: Date): string {
  const f = new Intl.DateTimeFormat('en-CA', {
    timeZone: BKK_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return f.format(d);
}

export function toBkkYearMonth(d: Date): string {
  return toBkkDateString(d).slice(0, 7);
}

export function bkkStartOfMonth(yearMonth: string): Date {
  // yearMonth = 'YYYY-MM'
  return new Date(`${yearMonth}-01T00:00:00+07:00`);
}

export function bkkEndOfMonth(yearMonth: string): Date {
  const [y, m] = yearMonth.split('-').map(Number);
  const last = new Date(Date.UTC(y, m, 0));
  return new Date(`${toBkkDateString(last)}T23:59:59+07:00`);
}

// แปลง Date → 'YYYYMMDD' สำหรับเปรียบเทียบกับ SAP gdatu string
export function toSapDateString(d: Date): string {
  return toBkkDateString(d).replace(/-/g, '');
}

// แปลง 'YYYYMMDD' → 'YYYY-MM-DD'
export function sapDateToIso(s: string): string {
  return `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`;
}
