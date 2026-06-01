import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { BudgetVsActual, BudgetRow, BudgetTotals } from '@cashflow/shared-types';
import { toBkkDateString } from '../../common/util/date';

// กำหนด month range จาก period parameter
function resolvePeriodMonths(period: string, bkkToday: string): number[] {
  const currentMonth = parseInt(bkkToday.slice(5, 7), 10);

  if (period === 'ytd') {
    return Array.from({ length: currentMonth }, (_, i) => i + 1);
  }
  if (period === 'q1') return [1, 2, 3];
  if (period === 'q2') return [4, 5, 6];
  if (period === 'q3') return [7, 8, 9];
  if (period === 'q4') return [10, 11, 12];

  const m = parseInt(period, 10);
  if (!isNaN(m) && m >= 1 && m <= 12) return [m];

  throw new BadRequestException(
    `Invalid period '${period}'. Use ytd, q1-q4, or 1-12.`,
  );
}

// สร้าง SQL expression สำหรับรวม period columns
function buildMonthsSumSql(months: number[], prefix: 'wtg' | 'wkg'): string {
  return months
    .map((m) => `COALESCE(${prefix}${String(m).padStart(3, '0')}, 0)`)
    .join(' + ');
}

// ประเมิน status จากอัตราส่วน actual/budget
function calcStatus(actual: number, budget: number): BudgetRow['status'] {
  if (budget === 0) return 'near';
  const ratio = actual / budget;
  if (ratio > 1.1) return 'over';
  if (ratio >= 0.9) return 'near';
  return 'under';
}

@Injectable()
export class BudgetService {
  constructor(private readonly prisma: PrismaService) {}

  async getVsActual(year: number, period: string): Promise<BudgetVsActual> {
    const bkkToday = toBkkDateString(new Date());
    const months = resolvePeriodMonths(period, bkkToday);

    const budgetExpr = buildMonthsSumSql(months, 'wtg');
    const actualExpr = buildMonthsSumSql(months, 'wkg');

    // ดึง budget จาก raw_bpja (wrttp='01', versn='0')
    const budgetRows = await this.prisma.$queryRawUnsafe<
      Array<{ kstar: string; budget: number }>
    >(
      `SELECT kstar, SUM(${budgetExpr})::float8 AS budget
       FROM raw_bpja
       WHERE gjahr = $1
         AND wrttp = '01'
         AND versn = '0'
       GROUP BY kstar`,
      year,
    );

    // ดึง actual จาก raw_cosp (wrttp='04')
    const actualRows = await this.prisma.$queryRawUnsafe<
      Array<{ kstar: string; actual: number }>
    >(
      `SELECT kstar, SUM(${actualExpr})::float8 AS actual
       FROM raw_cosp
       WHERE gjahr = $1
         AND wrttp = '04'
       GROUP BY kstar`,
      year,
    );

    // ดึงคำอธิบาย cost element จาก raw_skat
    const kstarSet = new Set([
      ...budgetRows.map((r) => r.kstar),
      ...actualRows.map((r) => r.kstar),
    ]);
    const skatRows = await this.prisma.rawSkat.findMany({
      where: {
        saknr: { in: Array.from(kstarSet) },
        spras: { in: ['T', 'E'] },
      },
      select: { saknr: true, spras: true, txt50: true },
    });

    // สร้าง map: saknr → description (Thai ก่อน, fallback English)
    const descMap = new Map<string, string>();
    for (const s of skatRows) {
      if (s.spras === 'E' && !descMap.has(s.saknr)) {
        descMap.set(s.saknr, s.txt50 ?? s.saknr);
      }
      if (s.spras === 'T') {
        descMap.set(s.saknr, s.txt50 ?? s.saknr); // Thai override
      }
    }

    // Merge budget + actual
    const budgetMap = new Map(budgetRows.map((r) => [r.kstar, r.budget]));
    const actualMap = new Map(actualRows.map((r) => [r.kstar, r.actual]));

    const allKstar = new Set([...budgetMap.keys(), ...actualMap.keys()]);
    const rows: BudgetRow[] = [];

    for (const kstar of allKstar) {
      const budget = budgetMap.get(kstar) ?? 0;
      const actual = actualMap.get(kstar) ?? 0;
      const variance = actual - budget;
      const variancePct =
        budget !== 0 ? Math.round((variance / budget) * 10000) / 100 : 0;

      rows.push({
        cost_element: kstar,
        cost_element_desc: descMap.get(kstar) ?? kstar,
        budget_amount: budget,
        actual_amount: actual,
        variance_amount: variance,
        variance_pct: variancePct,
        status: calcStatus(actual, budget),
      });
    }

    rows.sort((a, b) => a.cost_element.localeCompare(b.cost_element));

    const totals: BudgetTotals = rows.reduce<BudgetTotals>(
      (acc, r) => {
        acc.budget += r.budget_amount;
        acc.actual += r.actual_amount;
        acc.variance += r.variance_amount;
        return acc;
      },
      { budget: 0, actual: 0, variance: 0, variance_pct: 0 },
    );
    totals.variance_pct =
      totals.budget !== 0
        ? Math.round((totals.variance / totals.budget) * 10000) / 100
        : 0;

    // สร้าง period label
    const periodLabel = resolvePeriodLabel(period, months, year);

    return {
      fiscal_year: year,
      period_label: periodLabel,
      rows,
      totals,
    };
  }
}

function resolvePeriodLabel(
  period: string,
  months: number[],
  year: number,
): string {
  if (period === 'ytd') return `${year} YTD (M1-M${months[months.length - 1]})`;
  if (['q1', 'q2', 'q3', 'q4'].includes(period))
    return `${year} ${period.toUpperCase()}`;
  return `${year} M${months[0]}`;
}
