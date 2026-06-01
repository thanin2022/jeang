// Mock FX rates for ABC Compressor Manufacturing Co., Ltd.
// All 12 months 2026, deterministic values

export type FXRate = {
  month: string;   // YYYY-MM
  USD_THB: number;
  EUR_THB: number;
  CNY_THB: number;
  JPY_THB: number; // per 100 JPY
};

export const FX_RATES: FXRate[] = [
  { month: '2026-01', USD_THB: 34.15, EUR_THB: 37.20, CNY_THB: 4.38, JPY_THB: 23.10 },
  { month: '2026-02', USD_THB: 34.32, EUR_THB: 37.35, CNY_THB: 4.40, JPY_THB: 23.25 },
  { month: '2026-03', USD_THB: 34.48, EUR_THB: 37.51, CNY_THB: 4.42, JPY_THB: 23.40 },
  { month: '2026-04', USD_THB: 34.62, EUR_THB: 37.68, CNY_THB: 4.44, JPY_THB: 23.55 },
  { month: '2026-05', USD_THB: 34.75, EUR_THB: 37.82, CNY_THB: 4.46, JPY_THB: 23.68 },
  { month: '2026-06', USD_THB: 34.90, EUR_THB: 37.95, CNY_THB: 4.48, JPY_THB: 23.80 },
  { month: '2026-07', USD_THB: 35.05, EUR_THB: 37.88, CNY_THB: 4.47, JPY_THB: 23.72 },
  { month: '2026-08', USD_THB: 35.18, EUR_THB: 37.75, CNY_THB: 4.46, JPY_THB: 23.60 },
  { month: '2026-09', USD_THB: 35.30, EUR_THB: 37.62, CNY_THB: 4.44, JPY_THB: 23.48 },
  { month: '2026-10', USD_THB: 35.42, EUR_THB: 37.50, CNY_THB: 4.43, JPY_THB: 23.35 },
  { month: '2026-11', USD_THB: 35.55, EUR_THB: 37.38, CNY_THB: 4.41, JPY_THB: 23.22 },
  { month: '2026-12', USD_THB: 35.68, EUR_THB: 37.28, CNY_THB: 4.40, JPY_THB: 23.10 },
];

/** Get FX rate for a given month and currency pair */
export function getFXRate(month: string, pair: keyof Omit<FXRate, 'month'>): number {
  const row = FX_RATES.find((r) => r.month === month);
  if (!row) {
    // Fallback to nearest available
    const fallback = FX_RATES[FX_RATES.length - 1];
    return fallback[pair];
  }
  return row[pair];
}

/** Convert foreign amount to THB */
export function toTHB(
  amount: number,
  currency: 'USD' | 'EUR' | 'CNY' | 'JPY',
  month: string,
): number {
  const pairKey = `${currency}_THB` as keyof Omit<FXRate, 'month'>;
  const rate = getFXRate(month, pairKey);
  if (currency === 'JPY') {
    return (amount / 100) * rate;
  }
  return amount * rate;
}
