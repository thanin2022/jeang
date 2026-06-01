import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AgingResponse, AgingBucket, CccMetrics } from '@cashflow/shared-types';
import { toBkkDateString } from '../../common/util/date';
import { decimalToNumber } from '../../common/util/decimal';

// ขนาดช่วงเวลา aging
const BUCKETS: Array<{
  id: AgingBucket['bucket'];
  label: string;
  min: number;
  max: number;
}> = [
  { id: 'current', label: 'ยังไม่ถึงกำหนด', min: -Infinity, max: 0 },
  { id: '1_30', label: 'เกินกำหนด 1-30 วัน', min: 1, max: 30 },
  { id: '31_60', label: 'เกินกำหนด 31-60 วัน', min: 31, max: 60 },
  { id: '61_90', label: 'เกินกำหนด 61-90 วัน', min: 61, max: 90 },
  { id: 'over_90', label: 'เกินกำหนด > 90 วัน', min: 91, max: Infinity },
];

@Injectable()
export class ArApService {
  constructor(private readonly prisma: PrismaService) {}

  async getAging(type: 'ar' | 'ap'): Promise<AgingResponse> {
    const todayBkk = toBkkDateString(new Date());
    const todayMs = new Date(todayBkk + 'T00:00:00+07:00').getTime();

    if (type === 'ar') {
      return this.buildArAging(todayBkk, todayMs);
    }
    return this.buildApAging(todayBkk, todayMs);
  }

  private async buildArAging(
    todayBkk: string,
    todayMs: number,
  ): Promise<AgingResponse> {
    // ดึง open AR items ทั้งหมด
    const items = await this.prisma.rawBsid.findMany({
      where: { bukrs: '1000' },
      select: {
        kunnr: true,
        dmbtr: true,
        shkzg: true,
        waers: true,
        zfbdt: true,
        zbd3t: true,
      },
    });

    // ดึงชื่อ customer
    const kunnrSet = new Set(items.map((i) => i.kunnr));
    const customers = await this.prisma.rawKna1.findMany({
      where: { kunnr: { in: Array.from(kunnrSet) } },
      select: { kunnr: true, name1: true },
    });
    const nameMap = new Map(customers.map((c) => [c.kunnr, c.name1 ?? '']));

    return buildAgingResponse('ar', items, todayBkk, todayMs, nameMap, 'kunnr');
  }

  private async buildApAging(
    todayBkk: string,
    todayMs: number,
  ): Promise<AgingResponse> {
    // ดึง open AP items ทั้งหมด
    const items = await this.prisma.rawBsik.findMany({
      where: { bukrs: '1000' },
      select: {
        lifnr: true,
        dmbtr: true,
        shkzg: true,
        waers: true,
        zfbdt: true,
        zbd3t: true,
      },
    });

    // ดึงชื่อ vendor
    const lifnrSet = new Set(items.map((i) => i.lifnr));
    const vendors = await this.prisma.rawLfa1.findMany({
      where: { lifnr: { in: Array.from(lifnrSet) } },
      select: { lifnr: true, name1: true },
    });
    const nameMap = new Map(vendors.map((v) => [v.lifnr, v.name1 ?? '']));

    return buildAgingResponse('ap', items, todayBkk, todayMs, nameMap, 'lifnr');
  }

  async getCcc(): Promise<CccMetrics> {
    const todayBkk = toBkkDateString(new Date());

    // Open AR รวม
    const arRows = await this.prisma.rawBsid.findMany({
      where: { bukrs: '1000' },
      select: { dmbtr: true },
    });
    const totalOpenAr = arRows.reduce(
      (sum, r) => sum + decimalToNumber(r.dmbtr),
      0,
    );

    // Open AP รวม
    const apRows = await this.prisma.rawBsik.findMany({
      where: { bukrs: '1000' },
      select: { dmbtr: true },
    });
    const totalOpenAp = apRows.reduce(
      (sum, r) => sum + decimalToNumber(r.dmbtr),
      0,
    );

    // รายรับ 90 วันล่าสุด (INFLOW จาก cf_cashflow_actual)
    const ninetyDaysAgo = new Date(todayBkk + 'T00:00:00+07:00');
    ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);
    const ninetyIso = ninetyDaysAgo.toISOString().slice(0, 10);

    const salesRows = await this.prisma.$queryRaw<Array<{ total: number }>>`
      SELECT COALESCE(SUM(amount_local)::float8, 0) AS total
      FROM cf_cashflow_actual
      WHERE direction = 'INFLOW'
        AND cashflow_date >= ${ninetyIso}::date
        AND cashflow_date < ${todayBkk}::date
    `;
    const sales90 = salesRows[0]?.total ?? 0;

    // รายจ่าย 90 วันล่าสุด (OUTFLOW)
    const purchaseRows = await this.prisma.$queryRaw<Array<{ total: number }>>`
      SELECT COALESCE(SUM(amount_local)::float8, 0) AS total
      FROM cf_cashflow_actual
      WHERE direction = 'OUTFLOW'
        AND cashflow_date >= ${ninetyIso}::date
        AND cashflow_date < ${todayBkk}::date
    `;
    const purchases90 = purchaseRows[0]?.total ?? 0;

    // คำนวณ DSO / DPO (ป้องกัน division-by-zero)
    const dso = sales90 > 0 ? Math.round((totalOpenAr / sales90) * 90) : 0;
    const dpo = purchases90 > 0 ? Math.round((totalOpenAp / purchases90) * 90) : 0;
    const dio = 0; // Step 3 placeholder — ต้องการข้อมูล inventory movement

    return {
      as_of_date: todayBkk,
      dso,
      dpo,
      dio,
      ccc: dso + dio - dpo,
    };
  }
}

// =====================================
// Helper ร่วมสำหรับ AR และ AP aging
// =====================================

type AgingItem = {
  dmbtr: import('@cashflow/database').Prisma.Decimal | null;
  shkzg: string | null;
  waers: string | null;
  zfbdt: Date | null;
  zbd3t: number | null;
  [key: string]: unknown;
};

function buildAgingResponse(
  type: 'ar' | 'ap',
  items: AgingItem[],
  todayBkk: string,
  todayMs: number,
  nameMap: Map<string, string>,
  partnerKey: 'kunnr' | 'lifnr',
): AgingResponse {
  const buckets = BUCKETS.map((b) => ({
    bucket: b.id,
    bucket_label: b.label,
    count: 0,
    amount: 0,
    currency: 'THB',
  }));

  const partnerAccum = new Map<
    string,
    { open: number; overdue: number; oldestDue: number }
  >();

  let totalAmount = 0;

  for (const item of items) {
    const amount = decimalToNumber(item.dmbtr);
    const partnerNo = String(item[partnerKey] ?? '');

    // คำนวณ due date
    let dueMs: number;
    if (item.zfbdt) {
      const baseDays = item.zbd3t ?? 0;
      const dueDate = new Date(item.zfbdt.getTime() + baseDays * 86400000);
      dueMs = dueDate.getTime();
    } else {
      dueMs = todayMs; // ถ้าไม่มีวัน baseline ถือว่า current
    }

    const daysOverdue = Math.floor((todayMs - dueMs) / 86400000);

    // หา bucket ที่เหมาะสม
    const bucket = BUCKETS.find(
      (b) => daysOverdue >= b.min && daysOverdue <= b.max,
    ) ?? BUCKETS[BUCKETS.length - 1];
    const bi = buckets.findIndex((b) => b.bucket === bucket.id);
    buckets[bi].count++;
    buckets[bi].amount += amount;
    totalAmount += amount;

    // รวม per-partner
    if (!partnerAccum.has(partnerNo)) {
      partnerAccum.set(partnerNo, { open: 0, overdue: 0, oldestDue: Infinity });
    }
    const pa = partnerAccum.get(partnerNo)!;
    pa.open += amount;
    if (daysOverdue > 0) pa.overdue += amount;
    if (dueMs < pa.oldestDue) pa.oldestDue = dueMs;
  }

  // Top 10 partners
  const topPartners = Array.from(partnerAccum.entries())
    .sort((a, b) => b[1].open - a[1].open)
    .slice(0, 10)
    .map(([partnerNo, acc]) => ({
      partner_no: partnerNo,
      partner_name: nameMap.get(partnerNo) ?? '',
      open_amount: acc.open,
      overdue_amount: acc.overdue,
      oldest_due_date:
        acc.oldestDue === Infinity
          ? todayBkk
          : new Date(acc.oldestDue).toISOString().slice(0, 10),
    }));

  return {
    type,
    as_of_date: todayBkk,
    total_amount: totalAmount,
    total_count: items.length,
    buckets,
    top_partners: topPartners,
  };
}
