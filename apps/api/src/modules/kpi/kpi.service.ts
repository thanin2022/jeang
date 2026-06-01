import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { KpiStrip } from '@cashflow/shared-types';
import { toBkkDateString } from '../../common/util/date';

interface DirTotal {
  direction: string;
  total: number;
}

interface MonthTotal {
  ym: string;
  direction: string;
  total: number;
}

@Injectable()
export class KpiService {
  constructor(private readonly prisma: PrismaService) {}

  // คำนวณ 5 KPI cards สำหรับ top strip ของ dashboard
  async getStrip(): Promise<KpiStrip> {
    const bkkToday = toBkkDateString(new Date());
    const currentYm = bkkToday.slice(0, 7);
    const currentMonthStart = `${currentYm}-01`;

    // หา start ของ 12 เดือนที่แล้ว
    const d12 = new Date(currentMonthStart + 'T00:00:00+07:00');
    d12.setMonth(d12.getMonth() - 12);
    const twelveMonthsAgo = toBkkDateString(d12).slice(0, 7) + '-01';

    // Opening balance: ยอดสะสมทั้งหมดก่อนเดือนปัจจุบัน
    const openingRows = await this.prisma.$queryRaw<DirTotal[]>`
      SELECT direction, COALESCE(SUM(amount_local)::float8, 0) AS total
      FROM cf_cashflow_actual
      WHERE cashflow_date < ${currentMonthStart}::date
      GROUP BY direction
    `;

    // Inflow/Outflow ใน 12 เดือนล่าสุด
    const twelveMonthRows = await this.prisma.$queryRaw<DirTotal[]>`
      SELECT direction, COALESCE(SUM(amount_local)::float8, 0) AS total
      FROM cf_cashflow_actual
      WHERE cashflow_date >= ${twelveMonthsAgo}::date
        AND cashflow_date <  ${currentMonthStart}::date
      GROUP BY direction
    `;

    // รายเดือนสำหรับคำนวณ min balance
    const monthlyRows = await this.prisma.$queryRaw<MonthTotal[]>`
      SELECT cashflow_year_month AS ym,
             direction,
             COALESCE(SUM(amount_local)::float8, 0) AS total
      FROM cf_cashflow_actual
      WHERE cashflow_date >= ${twelveMonthsAgo}::date
        AND cashflow_date <  ${currentMonthStart}::date
      GROUP BY cashflow_year_month, direction
      ORDER BY cashflow_year_month
    `;

    // คำนวณ opening balance
    let openInflow = 0, openOutflow = 0;
    for (const r of openingRows) {
      if (r.direction === 'INFLOW') openInflow = r.total;
      if (r.direction === 'OUTFLOW') openOutflow = r.total;
    }
    const openingBalance = openInflow - openOutflow;

    // คำนวณ 12-month totals
    let inflow12m = 0, outflow12m = 0;
    for (const r of twelveMonthRows) {
      if (r.direction === 'INFLOW') inflow12m = r.total;
      if (r.direction === 'OUTFLOW') outflow12m = r.total;
    }
    const closingBalance = openingBalance + inflow12m - outflow12m;

    // สร้าง map เดือน → net
    const monthNetMap = new Map<string, number>();
    for (const r of monthlyRows) {
      const prev = monthNetMap.get(r.ym) ?? 0;
      monthNetMap.set(
        r.ym,
        prev + (r.direction === 'INFLOW' ? r.total : -r.total),
      );
    }

    // Walk เพื่อหา min balance
    let runningBalance = openingBalance;
    let minBalance = openingBalance;
    let minOccursAt = currentYm;

    const sortedMonths = Array.from(monthNetMap.keys()).sort();
    for (const ym of sortedMonths) {
      runningBalance += monthNetMap.get(ym)!;
      if (runningBalance < minBalance) {
        minBalance = runningBalance;
        minOccursAt = ym;
      }
    }

    return {
      opening_balance: { value: openingBalance, currency: 'THB' },
      total_inflow_12m: { value: inflow12m, currency: 'THB' },
      total_outflow_12m: { value: outflow12m, currency: 'THB' },
      closing_balance: { value: closingBalance, currency: 'THB' },
      min_balance_12m: {
        value: minBalance,
        currency: 'THB',
        occurs_at: minOccursAt,
      },
    };
  }
}
