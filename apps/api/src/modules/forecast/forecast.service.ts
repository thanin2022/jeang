import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  ForecastPipeline,
  ForecastPipelineRow,
  ForecastSummaryBySource,
  ScenarioList,
} from '@cashflow/shared-types';
import { toBkkDateString } from '../../common/util/date';
import { decimalToNumber } from '../../common/util/decimal';

// ประเภท raw row จาก SQL UNION
interface RawForecastRow {
  forecast_date: Date | string;
  source: string;
  direction: string;
  partner_no: string | null;
  document_no: string;
  amount: number | string | null;
  currency: string;
  confidence: string;
}

@Injectable()
export class ForecastService {
  constructor(private readonly prisma: PrismaService) {}

  // รายการ scenario ทั้งหมด
  async getScenarios(): Promise<ScenarioList> {
    const rows = await this.prisma.cfCashflowScenario.findMany({
      orderBy: [{ is_default: 'desc' }, { scenario_code: 'asc' }],
    });

    return {
      scenarios: rows.map((r) => ({
        code: r.scenario_code,
        name: r.scenario_name ?? '',
        description: r.description ?? null,
        adjustment_factor: decimalToNumber(r.adjustment_factor),
        is_default: r.is_default ?? false,
      })),
    };
  }

  // pipeline รวม 4 แหล่ง: OPEN_AR, OPEN_AP, SO_SCHEDULE, PO_SCHEDULE
  async getPipeline(
    from: string,
    to: string,
    scenario: string,
  ): Promise<ForecastPipeline> {
    // หา adjustment_factor ถ้าไม่ใช่ BASE
    let adjustmentFactor = 1.0;
    if (scenario !== 'BASE') {
      const sc = await this.prisma.cfCashflowScenario.findUnique({
        where: { scenario_code: scenario },
      });
      if (!sc) {
        throw new NotFoundException(`Scenario '${scenario}' not found`);
      }
      adjustmentFactor = decimalToNumber(sc.adjustment_factor);
    }

    // UNION query รวม 4 แหล่ง — จำกัด 1000 rows, เรียง forecast_date
    const rows = await this.prisma.$queryRaw<RawForecastRow[]>`
      SELECT *
      FROM (
        -- แหล่ง 1: Open AR จาก raw_bsid
        SELECT
          (zfbdt + COALESCE(zbd3t, 30))::date              AS forecast_date,
          'OPEN_AR'                                          AS source,
          'INFLOW'                                           AS direction,
          kunnr                                              AS partner_no,
          belnr                                              AS document_no,
          dmbtr::float8                                      AS amount,
          waers                                              AS currency,
          'HIGH'                                             AS confidence
        FROM raw_bsid
        WHERE bukrs = '1000'
          AND zfbdt IS NOT NULL

        UNION ALL

        -- แหล่ง 2: Open AP จาก raw_bsik
        SELECT
          (zfbdt + COALESCE(zbd3t, 30))::date              AS forecast_date,
          'OPEN_AP'                                          AS source,
          'OUTFLOW'                                          AS direction,
          lifnr                                              AS partner_no,
          belnr                                              AS document_no,
          dmbtr::float8                                      AS amount,
          waers                                              AS currency,
          'HIGH'                                             AS confidence
        FROM raw_bsik
        WHERE bukrs = '1000'
          AND zfbdt IS NOT NULL

        UNION ALL

        -- แหล่ง 3: Sales Order Schedule จาก raw_vbep + raw_vbap + raw_vbak
        -- forecast_date = edatu + 30 วัน (proxy payment term)
        SELECT
          (ep.edatu + 30)::date                             AS forecast_date,
          'SO_SCHEDULE'                                      AS source,
          'INFLOW'                                           AS direction,
          ak.kunnr                                           AS partner_no,
          ep.vbeln                                           AS document_no,
          (ap.netwr * (ep.wmeng / NULLIF(ap.kwmeng, 0)))
            ::float8                                         AS amount,
          ak.waerk                                           AS currency,
          'MEDIUM'                                           AS confidence
        FROM raw_vbep ep
        JOIN raw_vbap ap ON ep.vbeln = ap.vbeln AND ep.posnr = ap.posnr
        JOIN raw_vbak ak ON ep.vbeln = ak.vbeln
        WHERE ep.edatu IS NOT NULL
          AND ap.kwmeng > 0
          AND ak.augru IS NULL

        UNION ALL

        -- แหล่ง 4: PO Schedule จาก raw_eket + raw_ekpo + raw_ekko
        -- forecast_date = eindt + 30 วัน (proxy payment term)
        SELECT
          (et.eindt + 30)::date                             AS forecast_date,
          'PO_SCHEDULE'                                      AS source,
          'OUTFLOW'                                          AS direction,
          ko.lifnr                                           AS partner_no,
          et.ebeln                                           AS document_no,
          po.netwr::float8                                   AS amount,
          ko.waers                                           AS currency,
          'MEDIUM'                                           AS confidence
        FROM raw_eket et
        JOIN raw_ekpo po ON et.ebeln = po.ebeln AND et.ebelp = po.ebelp
        JOIN raw_ekko ko ON et.ebeln = ko.ebeln
        WHERE et.eindt IS NOT NULL

      ) all_rows
      WHERE forecast_date >= ${from}::date
        AND forecast_date <= ${to}::date
      ORDER BY forecast_date
      LIMIT 1000
    `;

    // รวบรวม partner_no ที่ไม่ซ้ำเพื่อ lookup ชื่อ
    const arPartners = new Set<string>();
    const apPartners = new Set<string>();
    const soPartners = new Set<string>();
    for (const r of rows) {
      if (!r.partner_no) continue;
      if (r.source === 'OPEN_AR' || r.source === 'SO_SCHEDULE')
        arPartners.add(r.partner_no);
      if (r.source === 'OPEN_AP' || r.source === 'PO_SCHEDULE')
        apPartners.add(r.partner_no);
    }

    // Lookup ชื่อ customer
    const [customers, vendors] = await Promise.all([
      arPartners.size > 0
        ? this.prisma.rawKna1.findMany({
            where: { kunnr: { in: Array.from(arPartners) } },
            select: { kunnr: true, name1: true },
          })
        : Promise.resolve([]),
      apPartners.size > 0
        ? this.prisma.rawLfa1.findMany({
            where: { lifnr: { in: Array.from(apPartners) } },
            select: { lifnr: true, name1: true },
          })
        : Promise.resolve([]),
    ]);

    const customerMap = new Map(customers.map((c) => [c.kunnr, c.name1 ?? '']));
    const vendorMap = new Map(vendors.map((v) => [v.lifnr, v.name1 ?? '']));

    // สร้าง pipeline rows พร้อม partner_name และ apply adjustment_factor
    const pipelineRows: ForecastPipelineRow[] = rows.map((r) => {
      const rawAmount =
        typeof r.amount === 'number' ? r.amount : parseFloat(String(r.amount ?? '0'));
      const adjustedAmount =
        scenario !== 'BASE' ? rawAmount * adjustmentFactor : rawAmount;

      let partnerName: string | null = null;
      if (r.partner_no) {
        if (r.source === 'OPEN_AR' || r.source === 'SO_SCHEDULE') {
          partnerName = customerMap.get(r.partner_no) ?? null;
        } else {
          partnerName = vendorMap.get(r.partner_no) ?? null;
        }
      }

      const forecastDate =
        r.forecast_date instanceof Date
          ? r.forecast_date.toISOString().slice(0, 10)
          : String(r.forecast_date).slice(0, 10);

      return {
        forecast_date: forecastDate,
        source: r.source as ForecastPipelineRow['source'],
        direction: r.direction as 'INFLOW' | 'OUTFLOW',
        partner_no: r.partner_no ?? null,
        partner_name: partnerName,
        document_no: r.document_no ?? '',
        amount: adjustedAmount,
        currency: r.currency?.trim() ?? 'THB',
        confidence: r.confidence as 'HIGH' | 'MEDIUM' | 'LOW',
      };
    });

    // สรุปตาม source + direction
    const summaryMap = new Map<string, ForecastSummaryBySource>();
    for (const r of pipelineRows) {
      const key = `${r.source}|${r.direction}`;
      if (!summaryMap.has(key)) {
        summaryMap.set(key, {
          source: r.source,
          direction: r.direction,
          count: 0,
          total_amount: 0,
        });
      }
      const s = summaryMap.get(key)!;
      s.count++;
      s.total_amount += r.amount;
    }

    return {
      scenario,
      date_range: { from, to },
      rows: pipelineRows,
      summary_by_source: Array.from(summaryMap.values()),
    };
  }
}
