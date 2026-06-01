import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  ByGlGroupResponse,
  CashflowGroup,
  CashflowMatrix,
  CashflowRow,
  DocumentItem,
  DocumentsResponse,
  Granularity,
  GlGroupRow,
  PartnerItem,
  PartnersResponse,
  Waterfall,
  WaterfallStep,
} from '@cashflow/shared-types';
import { toBkkDateString } from '../../common/util/date';
import { decimalToNumber } from '../../common/util/decimal';
import {
  buildPeriodList,
  dateToPeriodKey,
  defaultDateRange,
  granularityToSqlFormat,
  normalizeRange,
  parseBkkDate,
} from '../../common/util/granularity';

interface MatrixDbRow {
  cf_group: string;
  cf_category: string;
  period: string;   // bucketed period key (day/month/year)
  direction: string;
  total: number;
}

interface WaterfallDbRow {
  cf_group: string;
  direction: string;
  total: number;
}

@Injectable()
export class CashflowService {
  constructor(private readonly prisma: PrismaService) {}

  // Matrix: รวมตาม cf_group / cf_category / period (รองรับ day|month|year)
  async getMatrix(
    fromParam: string | undefined,
    toParam: string | undefined,
    scenario: string,
    granularity: Granularity = 'month',
  ): Promise<CashflowMatrix> {
    const fmt = granularityToSqlFormat(granularity);
    const defaults = defaultDateRange(granularity);

    // Parse & normalize from/to to period boundaries
    const rawFrom = fromParam ? parseBkkDate(fromParam) : defaults.from;
    const rawTo = toParam ? parseBkkDate(toParam) : defaults.to;
    const { from: fromDate, to: toDate } = normalizeRange(rawFrom, rawTo, granularity);

    // period key for "today" — used to identify future periods for scenario adjustment
    const todayPeriodKey = dateToPeriodKey(new Date(), granularity);

    // หา adjustment_factor สำหรับ scenario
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

    // Dynamic period bucketing via TO_CHAR.
    // Use a subquery so ${fmt} appears only once — each $queryRaw template
    // variable becomes a distinct $N binding; repeating ${fmt} would create
    // two different parameters that PostgreSQL can't correlate in GROUP BY.
    const rows = await this.prisma.$queryRaw<MatrixDbRow[]>`
      SELECT cf_group,
             cf_category,
             period,
             direction,
             COALESCE(SUM(total)::float8, 0) AS total
      FROM (
        SELECT cf_group,
               cf_category,
               TO_CHAR(cashflow_date, ${fmt}) AS period,
               direction,
               amount_local                   AS total
        FROM cf_cashflow_actual
        WHERE cashflow_date >= ${fromDate}::date
          AND cashflow_date <= ${toDate}::date
          AND cf_group IS NOT NULL
      ) sub
      GROUP BY cf_group, cf_category, period, direction
      ORDER BY cf_group, cf_category, period
    `;

    // สร้าง canonical period list (zero-fill สำหรับ periods ที่ไม่มีข้อมูล)
    const periods = buildPeriodList(fromDate, toDate, granularity);

    // Apply scenario factor ต่อ period ที่อยู่ในอนาคต
    const adjusted = rows.map((r) => ({
      ...r,
      total:
        scenario !== 'BASE' && r.period > todayPeriodKey
          ? r.total * adjustmentFactor
          : r.total,
    }));

    // สร้าง groupMap: cf_group → category → period → net
    type CategoryMap = Map<string, Map<string, number>>;
    const groupMap = new Map<string, CategoryMap>();

    for (const r of adjusted) {
      if (!groupMap.has(r.cf_group)) groupMap.set(r.cf_group, new Map());
      const catMap = groupMap.get(r.cf_group)!;
      if (!catMap.has(r.cf_category ?? ''))
        catMap.set(r.cf_category ?? '', new Map());
      const periodMap = catMap.get(r.cf_category ?? '')!;
      const prev = periodMap.get(r.period) ?? 0;
      const delta = r.direction === 'INFLOW' ? r.total : -r.total;
      periodMap.set(r.period, prev + delta);
    }

    // สร้าง groups
    const groups: CashflowGroup[] = [];
    for (const [cfGroup, catMap] of groupMap) {
      const cfRows: CashflowRow[] = [];
      const subtotalMap = new Map<string, number>();

      for (const [cfCat, periodMap] of catMap) {
        const values = periods.map((p) => ({
          period: p,
          amount: periodMap.get(p) ?? 0,
          currency: 'THB',
        }));
        const total = values.reduce((s, v) => s + v.amount, 0);

        for (const v of values) {
          subtotalMap.set(v.period, (subtotalMap.get(v.period) ?? 0) + v.amount);
        }

        cfRows.push({ cf_category: cfCat, values, total });
      }

      groups.push({
        cf_group: cfGroup,
        rows: cfRows,
        subtotal_by_period: periods.map((p) => ({
          period: p,
          amount: subtotalMap.get(p) ?? 0,
        })),
      });
    }

    // totals_by_period รวมทุก group
    const totalsByPeriod = periods.map((p) => ({
      period: p,
      net: groups.reduce(
        (sum, g) =>
          sum + (g.subtotal_by_period.find((s) => s.period === p)?.amount ?? 0),
        0,
      ),
    }));

    return {
      scenario,
      granularity,
      periods,
      groups,
      totals_by_period: totalsByPeriod,
    };
  }

  // Waterfall: 6 ขั้นตอน (opening → operating → investing → financing → closing)
  async getWaterfall(scenario: string): Promise<Waterfall> {
    const bkkToday = toBkkDateString(new Date());
    const twelveMonthsAgo = this.shiftMonth(bkkToday, -12, true);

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

    // Opening balance (ทุก history ก่อน 12 เดือนย้อนหลัง)
    const openRows = await this.prisma.$queryRaw<
      Array<{ direction: string; total: number }>
    >`
      SELECT direction, COALESCE(SUM(amount_local)::float8, 0) AS total
      FROM cf_cashflow_actual
      WHERE cashflow_date < ${twelveMonthsAgo}::date
      GROUP BY direction
    `;
    let openInflow = 0, openOutflow = 0;
    for (const r of openRows) {
      if (r.direction === 'INFLOW') openInflow = r.total;
      if (r.direction === 'OUTFLOW') openOutflow = r.total;
    }
    const openingBalance = openInflow - openOutflow;

    // Aggregates สำหรับ 12 เดือนล่าสุด แยก cf_group + direction
    const aggRows = await this.prisma.$queryRaw<WaterfallDbRow[]>`
      SELECT cf_group, direction, COALESCE(SUM(amount_local)::float8, 0) AS total
      FROM cf_cashflow_actual
      WHERE cashflow_date >= ${twelveMonthsAgo}::date
        AND cashflow_date <  ${bkkToday}::date
        AND cf_group IS NOT NULL
      GROUP BY cf_group, direction
    `;

    // สะสม per group
    type GroupAgg = { inflow: number; outflow: number };
    const groupAgg = new Map<string, GroupAgg>();
    for (const r of aggRows) {
      if (!groupAgg.has(r.cf_group))
        groupAgg.set(r.cf_group, { inflow: 0, outflow: 0 });
      const g = groupAgg.get(r.cf_group)!;
      if (r.direction === 'INFLOW')
        g.inflow += scenario !== 'BASE' ? r.total * adjustmentFactor : r.total;
      else
        g.outflow += scenario !== 'BASE' ? r.total * adjustmentFactor : r.total;
    }

    const getNet = (grp: string) => {
      const g = groupAgg.get(grp) ?? { inflow: 0, outflow: 0 };
      return g.inflow - g.outflow;
    };
    const getInflow = (grp: string) =>
      groupAgg.get(grp)?.inflow ?? 0;
    const getOutflow = (grp: string) =>
      groupAgg.get(grp)?.outflow ?? 0;

    const opInflow = getInflow('OPERATING');
    const opOutflow = getOutflow('OPERATING');
    const invNet = getNet('INVESTING');
    const finNet = getNet('FINANCING');
    const closingBalance =
      openingBalance + opInflow - opOutflow + invNet + finNet;

    const steps: WaterfallStep[] = [
      { order: 1, label: 'ยอดคงเหลือต้นงวด', value: openingBalance, type: 'START' },
      { order: 2, label: 'รับจากการดำเนินงาน', value: opInflow, type: 'INFLOW' },
      { order: 3, label: 'จ่ายจากการดำเนินงาน', value: -opOutflow, type: 'OUTFLOW' },
      { order: 4, label: 'กิจกรรมการลงทุน (สุทธิ)', value: invNet, type: invNet >= 0 ? 'INFLOW' : 'OUTFLOW' },
      { order: 5, label: 'กิจกรรมการจัดหาเงิน (สุทธิ)', value: finNet, type: finNet >= 0 ? 'INFLOW' : 'OUTFLOW' },
      { order: 6, label: 'ยอดคงเหลือปลายงวด', value: closingBalance, type: 'END' },
    ];

    return { scenario, steps };
  }

  // ─── By-GL-Group: ดู cashflow แยกตาม GL hierarchy (CFOI/CFOO) ────────────
  async getByGlGroup(
    fromParam: string | undefined,
    toParam: string | undefined,
    type: 'actual' | 'forecast',
    scenario: string,
    granularity: Granularity = 'month',
  ): Promise<ByGlGroupResponse> {
    const bkkToday = toBkkDateString(new Date());
    const todayYm = bkkToday.slice(0, 7);

    // Resolve + normalize date range per granularity
    const defaultFrom = parseBkkDate(this.shiftMonth(bkkToday, -12, true));
    const defaultTo   = parseBkkDate(this.shiftMonth(bkkToday, 6, false));
    const fromDate = fromParam ? parseBkkDate(fromParam) : defaultFrom;
    const toDate   = toParam   ? parseBkkDate(toParam)   : defaultTo;
    const { from: normFrom, to: normTo } = normalizeRange(fromDate, toDate, granularity);
    const from = normFrom.toISOString().slice(0, 10);
    const to   = normTo.toISOString().slice(0, 10);

    // Build period list from normalized range
    const periods = buildPeriodList(normFrom, normTo, granularity);

    // SQL format string for TO_CHAR
    const fmt = granularityToSqlFormat(granularity);

    let adjustmentFactor = 1.0;
    if (scenario !== 'BASE') {
      const sc = await this.prisma.cfCashflowScenario.findUnique({
        where: { scenario_code: scenario },
      });
      if (!sc) throw new NotFoundException(`Scenario '${scenario}' not found`);
      adjustmentFactor = decimalToNumber(sc.adjustment_factor);
    }

    // ดึง map_cf_group สำหรับ CFOI/CFOO groups
    const cfGroupMeta = await this.prisma.mapCfGroup.findMany({
      where: { cf_group: { startsWith: 'CFO' } },
      orderBy: { display_order: 'asc' },
    });

    interface GlDbRow {
      cf_group: string;
      ym: string;
      direction: string;
      total: number;
      gl_count?: number;
    }

    let rawRows: GlDbRow[] = [];

    if (type === 'actual') {
      // Subquery pattern: ${fmt} appears exactly once → no PostgreSQL GROUP BY ambiguity (error 42803)
      rawRows = await this.prisma.$queryRaw<GlDbRow[]>`
        SELECT cf_group, ym, direction,
               COALESCE(SUM(total)::float8, 0) AS total,
               SUM(gl_count)::int               AS gl_count
        FROM (
          SELECT m.cf_group,
                 TO_CHAR(a.cashflow_date, ${fmt}) AS ym,
                 a.direction,
                 a.amount_local                   AS total,
                 1                                AS gl_count
          FROM cf_cashflow_actual a
          JOIN map_gl_cashflow_category m
            ON a.gl_account = m.saknr
           AND m.ktopl = 'INT'
           AND m.cf_group LIKE 'CFO%'
           AND m.active = true
          WHERE a.cashflow_date >= ${from}::date
            AND a.cashflow_date <= ${to}::date
        ) sub
        GROUP BY cf_group, ym, direction
        ORDER BY cf_group, ym
      `;
    } else {
      // Forecast: use forecast_date with same subquery pattern
      rawRows = await this.prisma.$queryRaw<GlDbRow[]>`
        SELECT cf_group, ym, direction,
               COALESCE(SUM(total)::float8, 0) AS total
        FROM (
          SELECT cf_group,
                 TO_CHAR(forecast_date, ${fmt}) AS ym,
                 direction,
                 amount_local                   AS total
          FROM cf_cashflow_forecast
          WHERE forecast_date >= ${from}::date
            AND forecast_date <= ${to}::date
            AND cf_group LIKE 'CFO%'
            AND scenario_code = ${scenario}
        ) sub
        GROUP BY cf_group, ym, direction
        ORDER BY cf_group, ym
      `;
    }

    // Build groupMap: cf_group → period → net amount
    const groupNetMap = new Map<string, Map<string, number>>();
    const groupGlCount = new Map<string, number>();

    for (const r of rawRows) {
      if (!groupNetMap.has(r.cf_group)) groupNetMap.set(r.cf_group, new Map());
      const periodMap = groupNetMap.get(r.cf_group)!;
      const prev = periodMap.get(r.ym) ?? 0;
      const applyFactor =
        scenario !== 'BASE' && type === 'forecast' && r.ym > todayYm
          ? adjustmentFactor
          : 1.0;
      const delta =
        r.direction === 'INFLOW' ? r.total * applyFactor : -(r.total * applyFactor);
      periodMap.set(r.ym, prev + delta);
      if (r.gl_count) {
        groupGlCount.set(r.cf_group, (groupGlCount.get(r.cf_group) ?? 0) + Number(r.gl_count));
      }
    }

    const groups: GlGroupRow[] = cfGroupMeta.map((meta) => {
      const periodMap = groupNetMap.get(meta.cf_group) ?? new Map();
      const amountsByPeriod = periods.map((p) => ({
        period: p,
        amount: periodMap.get(p) ?? 0,
      }));
      const total = amountsByPeriod.reduce((s, v) => s + v.amount, 0);
      return {
        cf_group: meta.cf_group,
        cf_group_name_en: meta.cf_group_name_en ?? meta.cf_group,
        cf_group_name_th: meta.cf_group_name_th ?? meta.cf_group,
        direction: (meta.cf_group.startsWith('CFOI') ? 'INFLOW' : 'OUTFLOW') as 'INFLOW' | 'OUTFLOW',
        color_hex: meta.color_hex ?? '#888888',
        amounts_by_period: amountsByPeriod,
        total,
        gl_account_count: groupGlCount.get(meta.cf_group) ?? 0,
      };
    });

    return { type, scenario, granularity, periods, groups };
  }

  // ─── Partners: top partners สำหรับ gl_group ──────────────────────────────
  async getPartners(
    fromParam: string | undefined,
    toParam: string | undefined,
    type: 'actual' | 'forecast',
    scenario: string,
    glGroup: string | undefined,
    cfCategory: string | undefined,
    cfGroup: string | undefined,
    limit: number,
    granularity: Granularity = 'month',
  ): Promise<PartnersResponse> {
    const bkkToday = toBkkDateString(new Date());
    const rawFrom = fromParam ?? this.shiftMonth(bkkToday, -12, true);
    const rawTo   = toParam   ?? this.shiftMonth(bkkToday, 6, false);

    // Normalize date range and build period list for the granularity
    const { from: fromDate, to: toDate } = normalizeRange(parseBkkDate(rawFrom), parseBkkDate(rawTo), granularity);
    const from = fromDate.toISOString().slice(0, 10);
    const to   = toDate.toISOString().slice(0, 10);
    const periods = buildPeriodList(fromDate, toDate, granularity);
    const fmt = granularityToSqlFormat(granularity);

    interface PartnerDbRow {
      partner_no: string;
      partner_name: string;
      direction: string;
      transaction_count: number;
      total_amount: number;
      cf_groups: string;
    }

    interface PeriodDbRow {
      partner_no: string;
      ym: string;
      total: number;
    }

    let rows: PartnerDbRow[] = [];
    let periodRows: PeriodDbRow[] = [];

    if (type === 'actual') {
      if (glGroup) {
        rows = await this.prisma.$queryRaw<PartnerDbRow[]>`
          SELECT a.partner_no,
                 a.partner_name,
                 a.direction,
                 COUNT(*)::int                             AS transaction_count,
                 COALESCE(SUM(a.amount_local)::float8, 0) AS total_amount,
                 STRING_AGG(DISTINCT m.cf_group, ',')      AS cf_groups
          FROM cf_cashflow_actual a
          JOIN map_gl_cashflow_category m
            ON a.gl_account = m.saknr
           AND m.ktopl = 'INT'
           AND m.cf_group = ${glGroup}
           AND m.active = true
          WHERE a.cashflow_date >= ${from}::date
            AND a.cashflow_date <= ${to}::date
            AND a.partner_no IS NOT NULL
          GROUP BY a.partner_no, a.partner_name, a.direction
          ORDER BY total_amount DESC
          LIMIT ${limit}
        `;
        // Per-period amounts for the same partners (subquery avoids error 42803)
        periodRows = await this.prisma.$queryRaw<PeriodDbRow[]>`
          SELECT partner_no,
                 ym,
                 COALESCE(SUM(total)::float8, 0) AS total
          FROM (
            SELECT a.partner_no,
                   TO_CHAR(a.cashflow_date, ${fmt}) AS ym,
                   a.amount_local AS total
            FROM cf_cashflow_actual a
            JOIN map_gl_cashflow_category m
              ON a.gl_account = m.saknr
             AND m.ktopl = 'INT'
             AND m.cf_group = ${glGroup}
             AND m.active = true
            WHERE a.cashflow_date >= ${from}::date
              AND a.cashflow_date <= ${to}::date
              AND a.partner_no IS NOT NULL
          ) sub
          GROUP BY partner_no, ym
        `;
      } else if (cfCategory) {
        // Activity-group drilldown: partners for a specific cf_category
        // Reads cf_group / cf_category directly from cf_cashflow_actual (same source as the matrix)
        const cfGroupFilter: string | null = cfGroup ?? null;
        rows = await this.prisma.$queryRaw<PartnerDbRow[]>`
          SELECT a.partner_no,
                 a.partner_name,
                 a.direction,
                 COUNT(*)::int                             AS transaction_count,
                 COALESCE(SUM(a.amount_local)::float8, 0) AS total_amount,
                 STRING_AGG(DISTINCT a.cf_group, ',')      AS cf_groups
          FROM cf_cashflow_actual a
          WHERE a.cashflow_date >= ${from}::date
            AND a.cashflow_date <= ${to}::date
            AND a.cf_category = ${cfCategory}
            AND (${cfGroupFilter}::text IS NULL OR a.cf_group = ${cfGroupFilter})
            AND a.partner_no IS NOT NULL
          GROUP BY a.partner_no, a.partner_name, a.direction
          ORDER BY total_amount DESC
          LIMIT ${limit}
        `;
        periodRows = await this.prisma.$queryRaw<PeriodDbRow[]>`
          SELECT partner_no,
                 ym,
                 COALESCE(SUM(total)::float8, 0) AS total
          FROM (
            SELECT a.partner_no,
                   TO_CHAR(a.cashflow_date, ${fmt}) AS ym,
                   a.amount_local AS total
            FROM cf_cashflow_actual a
            WHERE a.cashflow_date >= ${from}::date
              AND a.cashflow_date <= ${to}::date
              AND a.cf_category = ${cfCategory}
              AND (${cfGroupFilter}::text IS NULL OR a.cf_group = ${cfGroupFilter})
              AND a.partner_no IS NOT NULL
          ) sub
          GROUP BY partner_no, ym
        `;
      } else {
        rows = await this.prisma.$queryRaw<PartnerDbRow[]>`
          SELECT a.partner_no,
                 a.partner_name,
                 a.direction,
                 COUNT(*)::int                             AS transaction_count,
                 COALESCE(SUM(a.amount_local)::float8, 0) AS total_amount,
                 STRING_AGG(DISTINCT m.cf_group, ',')      AS cf_groups
          FROM cf_cashflow_actual a
          JOIN map_gl_cashflow_category m
            ON a.gl_account = m.saknr
           AND m.ktopl = 'INT'
           AND m.cf_group LIKE 'CFO%'
           AND m.active = true
          WHERE a.cashflow_date >= ${from}::date
            AND a.cashflow_date <= ${to}::date
            AND a.partner_no IS NOT NULL
          GROUP BY a.partner_no, a.partner_name, a.direction
          ORDER BY total_amount DESC
          LIMIT ${limit}
        `;
        periodRows = await this.prisma.$queryRaw<PeriodDbRow[]>`
          SELECT partner_no,
                 ym,
                 COALESCE(SUM(total)::float8, 0) AS total
          FROM (
            SELECT a.partner_no,
                   TO_CHAR(a.cashflow_date, ${fmt}) AS ym,
                   a.amount_local AS total
            FROM cf_cashflow_actual a
            JOIN map_gl_cashflow_category m
              ON a.gl_account = m.saknr
             AND m.ktopl = 'INT'
             AND m.cf_group LIKE 'CFO%'
             AND m.active = true
            WHERE a.cashflow_date >= ${from}::date
              AND a.cashflow_date <= ${to}::date
              AND a.partner_no IS NOT NULL
          ) sub
          GROUP BY partner_no, ym
        `;
      }
    } else {
      // forecast — no gl_account join, filter by cf_group directly
      const groupFilter = glGroup ?? 'CFO%';
      const useExact = !!glGroup;
      if (useExact) {
        rows = await this.prisma.$queryRaw<PartnerDbRow[]>`
          SELECT partner_no,
                 partner_name,
                 direction,
                 COUNT(*)::int                             AS transaction_count,
                 COALESCE(SUM(amount_local)::float8, 0)   AS total_amount,
                 STRING_AGG(DISTINCT cf_group, ',')        AS cf_groups
          FROM cf_cashflow_forecast
          WHERE forecast_date >= ${from}::date
            AND forecast_date <= ${to}::date
            AND scenario_code = ${scenario}
            AND cf_group = ${groupFilter}
            AND partner_no IS NOT NULL
          GROUP BY partner_no, partner_name, direction
          ORDER BY total_amount DESC
          LIMIT ${limit}
        `;
        periodRows = await this.prisma.$queryRaw<PeriodDbRow[]>`
          SELECT partner_no,
                 ym,
                 COALESCE(SUM(total)::float8, 0) AS total
          FROM (
            SELECT partner_no,
                   TO_CHAR(forecast_date, ${fmt}) AS ym,
                   amount_local AS total
            FROM cf_cashflow_forecast
            WHERE forecast_date >= ${from}::date
              AND forecast_date <= ${to}::date
              AND scenario_code = ${scenario}
              AND cf_group = ${groupFilter}
              AND partner_no IS NOT NULL
          ) sub
          GROUP BY partner_no, ym
        `;
      } else {
        rows = await this.prisma.$queryRaw<PartnerDbRow[]>`
          SELECT partner_no,
                 partner_name,
                 direction,
                 COUNT(*)::int                             AS transaction_count,
                 COALESCE(SUM(amount_local)::float8, 0)   AS total_amount,
                 STRING_AGG(DISTINCT cf_group, ',')        AS cf_groups
          FROM cf_cashflow_forecast
          WHERE forecast_date >= ${from}::date
            AND forecast_date <= ${to}::date
            AND scenario_code = ${scenario}
            AND cf_group LIKE 'CFO%'
            AND partner_no IS NOT NULL
          GROUP BY partner_no, partner_name, direction
          ORDER BY total_amount DESC
          LIMIT ${limit}
        `;
        periodRows = await this.prisma.$queryRaw<PeriodDbRow[]>`
          SELECT partner_no,
                 ym,
                 COALESCE(SUM(total)::float8, 0) AS total
          FROM (
            SELECT partner_no,
                   TO_CHAR(forecast_date, ${fmt}) AS ym,
                   amount_local AS total
            FROM cf_cashflow_forecast
            WHERE forecast_date >= ${from}::date
              AND forecast_date <= ${to}::date
              AND scenario_code = ${scenario}
              AND cf_group LIKE 'CFO%'
              AND partner_no IS NOT NULL
          ) sub
          GROUP BY partner_no, ym
        `;
      }
    }

    // Build per-partner period map
    const periodMap = new Map<string, Map<string, number>>();
    for (const r of periodRows) {
      if (!periodMap.has(r.partner_no)) periodMap.set(r.partner_no, new Map());
      periodMap.get(r.partner_no)!.set(r.ym, Number(r.total));
    }

    const partners: PartnerItem[] = rows.map((r) => ({
      partner_no: r.partner_no ?? '',
      partner_name: r.partner_name ?? '',
      direction: r.direction as 'INFLOW' | 'OUTFLOW',
      transaction_count: Number(r.transaction_count),
      total_amount: Number(r.total_amount),
      cf_groups: r.cf_groups ? r.cf_groups.split(',') : [],
      amounts_by_period: periods.map((p) => ({
        period: p,
        amount: periodMap.get(r.partner_no)?.get(p) ?? 0,
      })),
    }));

    return { type, from, to, partners };
  }

  // ─── Documents: ดูรายการเอกสารแยกตาม GL account / partner / cf_category ─
  async getDocuments(
    fromParam: string | undefined,
    toParam: string | undefined,
    glGroup: string | undefined,
    glAccount: string | undefined,
    partnerNo: string | undefined,
    cfCategory: string | undefined,
    cfGroup: string | undefined,   // OPERATING | INVESTING | FINANCING (matrix drilldown)
    type: 'actual' | 'forecast' = 'actual',
    scenario = 'BASE',
    limit: number,
  ): Promise<DocumentsResponse> {
    const bkkToday = toBkkDateString(new Date());
    const from = fromParam ?? this.shiftMonth(bkkToday, -3, true);
    const to = toParam ?? bkkToday;

    interface DocDbRow {
      source_doc_no: string;
      cashflow_date: Date;
      gl_account: string;
      cf_group: string;
      cf_category: string;
      direction: string;
      partner_name: string;
      amount_local: number;
    }

    interface CountRow { total: number }

    let docs: DocDbRow[] = [];
    let countRow: CountRow[] = [];

    // ── Forecast documents branch ──────────────────────────────────────────────
    if (type === 'forecast' && glGroup && partnerNo) {
      docs = await this.prisma.$queryRaw<DocDbRow[]>`
        SELECT COALESCE(source_doc_no, cf_id::text)    AS source_doc_no,
               forecast_date                           AS cashflow_date,
               ''::text                                AS gl_account,
               cf_group,
               cf_category,
               direction,
               COALESCE(partner_name, '')              AS partner_name,
               COALESCE(amount_local::float8, 0)       AS amount_local
        FROM cf_cashflow_forecast
        WHERE forecast_date >= ${from}::date
          AND forecast_date <= ${to}::date
          AND cf_group = ${glGroup}
          AND partner_no = ${partnerNo}
          AND scenario_code = ${scenario}
        ORDER BY forecast_date ASC, cf_id ASC
        LIMIT ${limit}
      `;
      countRow = await this.prisma.$queryRaw<CountRow[]>`
        SELECT COUNT(*)::int AS total
        FROM cf_cashflow_forecast
        WHERE forecast_date >= ${from}::date
          AND forecast_date <= ${to}::date
          AND cf_group = ${glGroup}
          AND partner_no = ${partnerNo}
          AND scenario_code = ${scenario}
      `;
    } else if (glAccount) {
      docs = await this.prisma.$queryRaw<DocDbRow[]>`
        SELECT a.source_doc_no,
               a.cashflow_date,
               a.gl_account,
               m.cf_group,
               m.cf_category,
               a.direction,
               COALESCE(a.partner_name, '') AS partner_name,
               COALESCE(a.amount_local::float8, 0) AS amount_local
        FROM cf_cashflow_actual a
        JOIN map_gl_cashflow_category m
          ON a.gl_account = m.saknr
         AND m.ktopl = 'INT'
         AND m.active = true
        WHERE a.cashflow_date >= ${from}::date
          AND a.cashflow_date <= ${to}::date
          AND a.gl_account = ${glAccount}
        ORDER BY a.partner_name ASC, a.cashflow_date DESC, a.cf_id DESC
        LIMIT ${limit}
      `;
      countRow = await this.prisma.$queryRaw<CountRow[]>`
        SELECT COUNT(*)::int AS total
        FROM cf_cashflow_actual a
        JOIN map_gl_cashflow_category m
          ON a.gl_account = m.saknr
         AND m.ktopl = 'INT'
         AND m.active = true
        WHERE a.cashflow_date >= ${from}::date
          AND a.cashflow_date <= ${to}::date
          AND a.gl_account = ${glAccount}
      `;
    } else if (glGroup && partnerNo) {
      // Filter by GL group + specific partner (document popup drill-down)
      docs = await this.prisma.$queryRaw<DocDbRow[]>`
        SELECT a.source_doc_no,
               a.cashflow_date,
               a.gl_account,
               m.cf_group,
               m.cf_category,
               a.direction,
               COALESCE(a.partner_name, '') AS partner_name,
               COALESCE(a.amount_local::float8, 0) AS amount_local
        FROM cf_cashflow_actual a
        JOIN map_gl_cashflow_category m
          ON a.gl_account = m.saknr
         AND m.ktopl = 'INT'
         AND m.cf_group = ${glGroup}
         AND m.active = true
        WHERE a.cashflow_date >= ${from}::date
          AND a.cashflow_date <= ${to}::date
          AND a.partner_no = ${partnerNo}
        ORDER BY a.cashflow_date DESC, a.cf_id DESC
        LIMIT ${limit}
      `;
      countRow = await this.prisma.$queryRaw<CountRow[]>`
        SELECT COUNT(*)::int AS total
        FROM cf_cashflow_actual a
        JOIN map_gl_cashflow_category m
          ON a.gl_account = m.saknr
         AND m.ktopl = 'INT'
         AND m.cf_group = ${glGroup}
         AND m.active = true
        WHERE a.cashflow_date >= ${from}::date
          AND a.cashflow_date <= ${to}::date
          AND a.partner_no = ${partnerNo}
      `;
    } else if (glGroup) {
      docs = await this.prisma.$queryRaw<DocDbRow[]>`
        SELECT a.source_doc_no,
               a.cashflow_date,
               a.gl_account,
               m.cf_group,
               m.cf_category,
               a.direction,
               COALESCE(a.partner_name, '') AS partner_name,
               COALESCE(a.amount_local::float8, 0) AS amount_local
        FROM cf_cashflow_actual a
        JOIN map_gl_cashflow_category m
          ON a.gl_account = m.saknr
         AND m.ktopl = 'INT'
         AND m.cf_group = ${glGroup}
         AND m.active = true
        WHERE a.cashflow_date >= ${from}::date
          AND a.cashflow_date <= ${to}::date
        ORDER BY a.partner_name ASC, a.cashflow_date DESC, a.cf_id DESC
        LIMIT ${limit}
      `;
      countRow = await this.prisma.$queryRaw<CountRow[]>`
        SELECT COUNT(*)::int AS total
        FROM cf_cashflow_actual a
        JOIN map_gl_cashflow_category m
          ON a.gl_account = m.saknr
         AND m.ktopl = 'INT'
         AND m.cf_group = ${glGroup}
         AND m.active = true
        WHERE a.cashflow_date >= ${from}::date
          AND a.cashflow_date <= ${to}::date
      `;
    } else if (cfCategory && partnerNo) {
      // Activity-group drilldown to a specific partner within a category.
      // Uses JOIN to stay consistent with the existing cfCategory-only branch.
      const groupFilter = cfGroup ?? null;
      docs = await this.prisma.$queryRaw<DocDbRow[]>`
        SELECT a.source_doc_no,
               a.cashflow_date,
               a.gl_account,
               m.cf_group,
               m.cf_category,
               a.direction,
               COALESCE(a.partner_name, '') AS partner_name,
               COALESCE(a.amount_local::float8, 0) AS amount_local
        FROM cf_cashflow_actual a
        JOIN map_gl_cashflow_category m
          ON a.gl_account = m.saknr
         AND m.ktopl = 'INT'
         AND m.cf_category = ${cfCategory}
         AND m.active = true
        WHERE a.cashflow_date >= ${from}::date
          AND a.cashflow_date <= ${to}::date
          AND (${groupFilter}::text IS NULL OR a.cf_group = ${groupFilter})
          AND a.partner_no = ${partnerNo}
        ORDER BY a.cashflow_date DESC, a.cf_id DESC
        LIMIT ${limit}
      `;
      countRow = await this.prisma.$queryRaw<CountRow[]>`
        SELECT COUNT(*)::int AS total
        FROM cf_cashflow_actual a
        JOIN map_gl_cashflow_category m
          ON a.gl_account = m.saknr
         AND m.ktopl = 'INT'
         AND m.cf_category = ${cfCategory}
         AND m.active = true
        WHERE a.cashflow_date >= ${from}::date
          AND a.cashflow_date <= ${to}::date
          AND (${groupFilter}::text IS NULL OR a.cf_group = ${groupFilter})
          AND a.partner_no = ${partnerNo}
      `;
    } else if (cfCategory) {
      // Filter by cf_category + optional cf_group (OPERATING|INVESTING|FINANCING)
      // Used by the cashflow matrix drilldown panel.
      // cf_group is stored on cf_cashflow_actual directly (activity group),
      // so we filter a.cf_group to avoid cross-group category collisions
      // (e.g. "Loan Drawdown" exists in both OPERATING and FINANCING).
      const groupFilter = cfGroup ?? null;
      docs = await this.prisma.$queryRaw<DocDbRow[]>`
        SELECT a.source_doc_no,
               a.cashflow_date,
               a.gl_account,
               m.cf_group,
               m.cf_category,
               a.direction,
               COALESCE(a.partner_name, '') AS partner_name,
               COALESCE(a.amount_local::float8, 0) AS amount_local
        FROM cf_cashflow_actual a
        JOIN map_gl_cashflow_category m
          ON a.gl_account = m.saknr
         AND m.ktopl = 'INT'
         AND m.cf_category = ${cfCategory}
         AND m.active = true
        WHERE a.cashflow_date >= ${from}::date
          AND a.cashflow_date <= ${to}::date
          AND (${groupFilter}::text IS NULL OR a.cf_group = ${groupFilter})
        ORDER BY a.partner_name ASC, a.cashflow_date DESC, a.cf_id DESC
        LIMIT ${limit}
      `;
      countRow = await this.prisma.$queryRaw<CountRow[]>`
        SELECT COUNT(*)::int AS total
        FROM cf_cashflow_actual a
        JOIN map_gl_cashflow_category m
          ON a.gl_account = m.saknr
         AND m.ktopl = 'INT'
         AND m.cf_category = ${cfCategory}
         AND m.active = true
        WHERE a.cashflow_date >= ${from}::date
          AND a.cashflow_date <= ${to}::date
          AND (${groupFilter}::text IS NULL OR a.cf_group = ${groupFilter})
      `;
    } else {
      docs = await this.prisma.$queryRaw<DocDbRow[]>`
        SELECT a.source_doc_no,
               a.cashflow_date,
               a.gl_account,
               m.cf_group,
               m.cf_category,
               a.direction,
               COALESCE(a.partner_name, '') AS partner_name,
               COALESCE(a.amount_local::float8, 0) AS amount_local
        FROM cf_cashflow_actual a
        JOIN map_gl_cashflow_category m
          ON a.gl_account = m.saknr
         AND m.ktopl = 'INT'
         AND m.cf_group LIKE 'CFO%'
         AND m.active = true
        WHERE a.cashflow_date >= ${from}::date
          AND a.cashflow_date <= ${to}::date
        ORDER BY a.partner_name ASC, a.cashflow_date DESC, a.cf_id DESC
        LIMIT ${limit}
      `;
      countRow = await this.prisma.$queryRaw<CountRow[]>`
        SELECT COUNT(*)::int AS total
        FROM cf_cashflow_actual a
        JOIN map_gl_cashflow_category m
          ON a.gl_account = m.saknr
         AND m.ktopl = 'INT'
         AND m.cf_group LIKE 'CFO%'
         AND m.active = true
        WHERE a.cashflow_date >= ${from}::date
          AND a.cashflow_date <= ${to}::date
      `;
    }

    const documents: DocumentItem[] = docs.map((r) => ({
      source_doc_no: r.source_doc_no ?? '',
      cashflow_date: r.cashflow_date instanceof Date
        ? r.cashflow_date.toISOString().slice(0, 10)
        : String(r.cashflow_date),
      gl_account: r.gl_account ?? '',
      cf_group: r.cf_group ?? '',
      cf_category: r.cf_category ?? '',
      direction: r.direction as 'INFLOW' | 'OUTFLOW',
      partner_name: r.partner_name ?? '',
      amount_local: Number(r.amount_local),
    }));

    return {
      from,
      to,
      total_count: Number(countRow[0]?.total ?? 0),
      documents,
    };
  }

  // helper: เลื่อนเดือนจาก dateStr (YYYY-MM-DD), firstDay=true → 'YYYY-MM-01'
  private shiftMonth(dateStr: string, months: number, firstDay: boolean): string {
    const d = new Date(dateStr + 'T00:00:00+07:00');
    d.setMonth(d.getMonth() + months);
    if (firstDay) {
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
    }
    // last day of resulting month
    const lastDay = new Date(Date.UTC(d.getFullYear(), d.getMonth() + 1, 0));
    return toBkkDateString(lastDay);
  }
}
