// seed-step8.ts — Step 8: Full 12-month data + partner payment config
// ขยาย cf_cashflow_actual ครบ Jan-Dec 2026
// ขยาย cf_cashflow_forecast ถึง Apr 2027
// เพิ่มข้อมูล cfg_partner_payment_config
import { Client } from 'pg';
import * as dotenv from 'dotenv';
import * as path from 'path';

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const COMPANY_CODE = '1000';
const KTOPL = 'INT';
const BATCH_SIZE = 500;
const SCENARIOS = ['BASE', 'OPTIMISTIC', 'PESSIMISTIC'];

function fmtDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}
function rndAmt(min: number, max: number): number {
  return parseFloat((Math.random() * (max - min) + min).toFixed(2));
}
function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}
function ym(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}
function padNum(n: number, len: number): string {
  return String(n).padStart(len, '0');
}

async function batchInsert(
  client: Client,
  table: string,
  cols: string[],
  rows: unknown[][],
): Promise<void> {
  if (rows.length === 0) return;
  for (let i = 0; i < rows.length; i += BATCH_SIZE) {
    const chunk = rows.slice(i, i + BATCH_SIZE);
    const placeholders = chunk
      .map(
        (_, ri) =>
          `(${cols.map((_, ci) => `$${ri * cols.length + ci + 1}`).join(',')})`,
      )
      .join(',');
    await client.query(
      `INSERT INTO ${table} (${cols.join(',')}) VALUES ${placeholders} ON CONFLICT DO NOTHING`,
      chunk.flat(),
    );
  }
}

// ===== Same GL accounts as seed-gl-groups.ts =====
const GL_ACCOUNTS = [
  { saknr: '1131100', cf_group: 'CFOI1', cf_category: 'Customer Collections', direction: 'INFLOW' },
  { saknr: '1131200', cf_group: 'CFOI1', cf_category: 'Customer Collections', direction: 'INFLOW' },
  { saknr: '1131300', cf_group: 'CFOI1', cf_category: 'Customer Collections', direction: 'INFLOW' },
  { saknr: '1131400', cf_group: 'CFOI1', cf_category: 'Customer Collections', direction: 'INFLOW' },
  { saknr: '2121100', cf_group: 'CFOI2', cf_category: 'Loan Drawdown', direction: 'INFLOW' },
  { saknr: '2121200', cf_group: 'CFOI2', cf_category: 'Loan Drawdown', direction: 'INFLOW' },
  { saknr: '3100100', cf_group: 'CFOI3', cf_category: 'Capital Injection', direction: 'INFLOW' },
  { saknr: '3100200', cf_group: 'CFOI3', cf_category: 'Capital Injection', direction: 'INFLOW' },
  { saknr: '2111100', cf_group: 'CFOO1', cf_category: 'Vendor Payments', direction: 'OUTFLOW' },
  { saknr: '2111200', cf_group: 'CFOO1', cf_category: 'Vendor Payments', direction: 'OUTFLOW' },
  { saknr: '2111300', cf_group: 'CFOO1', cf_category: 'Vendor Payments', direction: 'OUTFLOW' },
  { saknr: '6110100', cf_group: 'CFOO3', cf_category: 'Salary & Wages', direction: 'OUTFLOW' },
  { saknr: '6110200', cf_group: 'CFOO3', cf_category: 'Salary & Wages', direction: 'OUTFLOW' },
  { saknr: '6110300', cf_group: 'CFOO3', cf_category: 'Salary & Wages', direction: 'OUTFLOW' },
  { saknr: '2200100', cf_group: 'CFOO5', cf_category: 'Tax Payments', direction: 'OUTFLOW' },
  { saknr: '2200200', cf_group: 'CFOO5', cf_category: 'Tax Payments', direction: 'OUTFLOW' },
  { saknr: '2200300', cf_group: 'CFOO5', cf_category: 'Tax Payments', direction: 'OUTFLOW' },
  { saknr: '6500100', cf_group: 'CFOO7', cf_category: 'Utility & Overhead', direction: 'OUTFLOW' },
  { saknr: '6500200', cf_group: 'CFOO7', cf_category: 'Utility & Overhead', direction: 'OUTFLOW' },
  { saknr: '6500300', cf_group: 'CFOO7', cf_category: 'Utility & Overhead', direction: 'OUTFLOW' },
];

const AMOUNT_RANGES: Record<string, [number, number]> = {
  CFOI1: [500_000, 8_000_000],
  CFOI2: [1_000_000, 5_000_000],
  CFOI3: [2_000_000, 10_000_000],
  CFOO1: [300_000, 6_000_000],
  CFOO3: [200_000, 1_500_000],
  CFOO5: [100_000, 1_000_000],
  CFOO7: [50_000, 500_000],
};

// Expanded customer pool with trade types
const CUSTOMERS = [
  { no: 'C001', name: 'บริษัท ไทยออโต้ จำกัด' },
  { no: 'C002', name: 'ABC Electronics Co., Ltd.' },
  { no: 'C003', name: 'บริษัท สยามพลาสติก จำกัด' },
  { no: 'C004', name: 'Global Parts Thailand Ltd.' },
  { no: 'C005', name: 'บริษัท ยูโรเทค (ไทย) จำกัด' },
  { no: 'C006', name: 'บริษัท อีสต์เวสต์ เทรดดิ้ง จำกัด' },
  { no: 'C007', name: 'Nippon Auto Parts (Thailand) Co., Ltd.' },
  { no: 'C008', name: 'บริษัท ไทยพาร์ทเนอร์ กรุ๊ป จำกัด' },
] as const;

const VENDORS = [
  { no: 'V001', name: 'บริษัท สตีลเวิร์ค จำกัด' },
  { no: 'V002', name: 'Thai Chemical Supply Co.' },
  { no: 'V003', name: 'บริษัท เอเชียอิเล็กทรอนิกส์ จำกัด' },
  { no: 'V004', name: 'Precision Parts (Thailand) Ltd.' },
  { no: 'V005', name: 'บริษัท ไทยแพ็คเกจจิ้ง จำกัด' },
  { no: 'V006', name: 'Korea Steel Industries Co., Ltd.' },
  { no: 'V007', name: 'บริษัท ออโต้ซัพพลาย จำกัด' },
  { no: 'V008', name: 'Shanghai Manufacturing Group' },
] as const;

// ===== Partner payment config =====
const PARTNER_PAYMENT_CONFIGS = [
  // Customers — domestic
  { partner_no: 'C001', partner_type: 'C', partner_name: 'บริษัท ไทยออโต้ จำกัด',             billing_day: 5,  payment_term_days: 30,  trade_type: 'domestic', transit_days: 0,  down_payment_pct: 0,    usance_days: 0,  round_to_eom: false, incoterm: null,  currency: 'THB', notes: 'Monthly billing on the 5th' },
  { partner_no: 'C002', partner_type: 'C', partner_name: 'ABC Electronics Co., Ltd.',          billing_day: 0,  payment_term_days: 45,  trade_type: 'domestic', transit_days: 0,  down_payment_pct: 0,    usance_days: 0,  round_to_eom: true,  incoterm: null,  currency: 'THB', notes: 'EOM billing, round to end of month' },
  { partner_no: 'C003', partner_type: 'C', partner_name: 'บริษัท สยามพลาสติก จำกัด',          billing_day: 15, payment_term_days: 30,  trade_type: 'domestic', transit_days: 0,  down_payment_pct: 0,    usance_days: 0,  round_to_eom: false, incoterm: null,  currency: 'THB', notes: 'Bi-monthly billing on 15th' },
  { partner_no: 'C004', partner_type: 'C', partner_name: 'Global Parts Thailand Ltd.',         billing_day: 1,  payment_term_days: 60,  trade_type: 'fob',      transit_days: 21, down_payment_pct: 0,    usance_days: 0,  round_to_eom: true,  incoterm: 'FOB', currency: 'USD', notes: 'Export FOB Bangkok, Net 60' },
  { partner_no: 'C005', partner_type: 'C', partner_name: 'บริษัท ยูโรเทค (ไทย) จำกัด',        billing_day: 0,  payment_term_days: 30,  trade_type: 'cif',      transit_days: 28, down_payment_pct: 0,    usance_days: 0,  round_to_eom: false, incoterm: 'CIF', currency: 'EUR', notes: 'CIF Rotterdam' },
  { partner_no: 'C006', partner_type: 'C', partner_name: 'บริษัท อีสต์เวสต์ เทรดดิ้ง จำกัด', billing_day: 10, payment_term_days: 30,  trade_type: 'domestic', transit_days: 0,  down_payment_pct: 0,    usance_days: 0,  round_to_eom: false, incoterm: null,  currency: 'THB', notes: null },
  { partner_no: 'C007', partner_type: 'C', partner_name: 'Nippon Auto Parts (Thailand) Co.,Ltd.', billing_day: 0, payment_term_days: 90, trade_type: 'lc',     transit_days: 30, down_payment_pct: 30,   usance_days: 60, round_to_eom: false, incoterm: 'CIF', currency: 'JPY', notes: 'LC 30% down + 60-day usance' },
  { partner_no: 'C008', partner_type: 'C', partner_name: 'บริษัท ไทยพาร์ทเนอร์ กรุ๊ป จำกัด',  billing_day: 25, payment_term_days: 30, trade_type: 'domestic', transit_days: 0,  down_payment_pct: 0,    usance_days: 0,  round_to_eom: false, incoterm: null,  currency: 'THB', notes: null },
  // Vendors — domestic & international
  { partner_no: 'V001', partner_type: 'V', partner_name: 'บริษัท สตีลเวิร์ค จำกัด',           billing_day: 0,  payment_term_days: 30,  trade_type: 'domestic', transit_days: 0,  down_payment_pct: 0,    usance_days: 0,  round_to_eom: true,  incoterm: null,  currency: 'THB', notes: 'EOM payment' },
  { partner_no: 'V002', partner_type: 'V', partner_name: 'Thai Chemical Supply Co.',           billing_day: 15, payment_term_days: 45,  trade_type: 'domestic', transit_days: 0,  down_payment_pct: 0,    usance_days: 0,  round_to_eom: false, incoterm: null,  currency: 'THB', notes: null },
  { partner_no: 'V003', partner_type: 'V', partner_name: 'บริษัท เอเชียอิเล็กทรอนิกส์ จำกัด', billing_day: 0,  payment_term_days: 60,  trade_type: 'tt',       transit_days: 14, down_payment_pct: 30,   usance_days: 0,  round_to_eom: false, incoterm: 'FOB', currency: 'USD', notes: 'T/T 30% before ship, 70% on docs' },
  { partner_no: 'V004', partner_type: 'V', partner_name: 'Precision Parts (Thailand) Ltd.',   billing_day: 5,  payment_term_days: 30,  trade_type: 'domestic', transit_days: 0,  down_payment_pct: 0,    usance_days: 0,  round_to_eom: false, incoterm: null,  currency: 'THB', notes: null },
  { partner_no: 'V005', partner_type: 'V', partner_name: 'บริษัท ไทยแพ็คเกจจิ้ง จำกัด',      billing_day: 0,  payment_term_days: 30,  trade_type: 'domestic', transit_days: 0,  down_payment_pct: 0,    usance_days: 0,  round_to_eom: true,  incoterm: null,  currency: 'THB', notes: null },
  { partner_no: 'V006', partner_type: 'V', partner_name: 'Korea Steel Industries Co., Ltd.',  billing_day: 0,  payment_term_days: 90,  trade_type: 'lc',       transit_days: 21, down_payment_pct: 20,   usance_days: 90, round_to_eom: false, incoterm: 'CIF', currency: 'USD', notes: 'LC 20% down + 90-day usance at sight' },
  { partner_no: 'V007', partner_type: 'V', partner_name: 'บริษัท ออโต้ซัพพลาย จำกัด',         billing_day: 1,  payment_term_days: 45,  trade_type: 'domestic', transit_days: 0,  down_payment_pct: 0,    usance_days: 0,  round_to_eom: false, incoterm: null,  currency: 'THB', notes: null },
  { partner_no: 'V008', partner_type: 'V', partner_name: 'Shanghai Manufacturing Group',      billing_day: 0,  payment_term_days: 60,  trade_type: 'tt',       transit_days: 18, down_payment_pct: 30,   usance_days: 0,  round_to_eom: false, incoterm: 'FOB', currency: 'CNY', notes: 'T/T 30% advance, balance on BL copy' },
];

async function main() {
  const client = new Client({ connectionString: process.env['DATABASE_URL'] });
  await client.connect();
  console.log('✅ Connected to PostgreSQL');

  try {
    // ── 1. Seed cfg_partner_payment_config ───────────────────────────────────
    console.log('\n👥 Seeding partner payment configs...');
    const configCols = [
      'partner_no', 'partner_type', 'partner_name',
      'billing_day', 'payment_term_days', 'trade_type',
      'transit_days', 'down_payment_pct', 'usance_days',
      'round_to_eom', 'incoterm', 'currency', 'notes',
      'created_by', 'updated_by',
    ];
    for (const c of PARTNER_PAYMENT_CONFIGS) {
      await client.query(
        `INSERT INTO cfg_partner_payment_config
           (partner_no, partner_type, partner_name,
            billing_day, payment_term_days, trade_type,
            transit_days, down_payment_pct, usance_days,
            round_to_eom, incoterm, currency, notes,
            created_by, updated_by)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$14)
         ON CONFLICT (partner_no) DO UPDATE
           SET partner_name      = EXCLUDED.partner_name,
               billing_day       = EXCLUDED.billing_day,
               payment_term_days = EXCLUDED.payment_term_days,
               trade_type        = EXCLUDED.trade_type,
               transit_days      = EXCLUDED.transit_days,
               down_payment_pct  = EXCLUDED.down_payment_pct,
               usance_days       = EXCLUDED.usance_days,
               round_to_eom      = EXCLUDED.round_to_eom,
               incoterm          = EXCLUDED.incoterm,
               currency          = EXCLUDED.currency,
               notes             = EXCLUDED.notes,
               updated_at        = NOW()`,
        [
          c.partner_no, c.partner_type, c.partner_name,
          c.billing_day, c.payment_term_days, c.trade_type,
          c.transit_days, c.down_payment_pct, c.usance_days,
          c.round_to_eom, c.incoterm, c.currency, c.notes,
          'SEED_STEP8',
        ],
      );
    }
    console.log(`  ✓ ${PARTNER_PAYMENT_CONFIGS.length} partner configs upserted`);

    // ── 2. Extend cf_cashflow_actual (fill missing months) ───────────────────
    console.log('\n📊 Extending cf_cashflow_actual for missing months...');

    // Find which months already have data for our GL accounts
    const { rows: existingMonths } = await client.query<{ ym: string }>(
      `SELECT DISTINCT cashflow_year_month AS ym
       FROM cf_cashflow_actual
       WHERE gl_account = ANY($1::text[])
       ORDER BY ym`,
      [GL_ACCOUNTS.map((a) => a.saknr)],
    );
    const existingYMs = new Set(existingMonths.map((r) => r.ym));
    console.log(`  Existing months: ${[...existingYMs].join(', ')}`);

    // Target: Jan 2025 → Dec 2026 (full 2 years)
    const targetMonths: Date[] = [];
    for (let y = 2025; y <= 2026; y++) {
      for (let m = 1; m <= 12; m++) {
        targetMonths.push(new Date(Date.UTC(y, m - 1, 1)));
      }
    }
    // Filter to only missing months
    const missingMonths = targetMonths.filter(
      (d) => !existingYMs.has(ym(d)),
    );
    console.log(`  Missing months: ${missingMonths.map(ym).join(', ')}`);

    if (missingMonths.length === 0) {
      console.log('  ↩ All months already seeded — skipping actual extension');
    } else {
      const actualCols = [
        'company_code', 'cashflow_date', 'cashflow_year_month',
        'source_doc_type', 'source_doc_no',
        'gl_account', 'cf_group', 'cf_category', 'direction',
        'partner_type', 'partner_no', 'partner_name',
        'amount_local', 'currency_local',
        'fiscal_year', 'fiscal_period',
      ];

      const actualRows: unknown[][] = [];
      // Start doc counter after existing max
      const { rows: maxDoc } = await client.query<{ max_no: string }>(
        `SELECT MAX(source_doc_no) AS max_no FROM cf_cashflow_actual WHERE source_doc_no ~ '^[0-9]+$'`,
      );
      let docCounter = parseInt(maxDoc[0]?.max_no ?? '900000', 10) + 1;

      for (const acc of GL_ACCOUNTS) {
        const [minAmt, maxAmt] = AMOUNT_RANGES[acc.cf_group] ?? [100_000, 1_000_000];
        const partners = acc.direction === 'INFLOW'
          ? (CUSTOMERS as readonly { no: string; name: string }[])
          : (VENDORS as readonly { no: string; name: string }[]);

        for (const month of missingMonths) {
          // 8-12 transactions per month per GL account
          const txCount = 8 + Math.floor(Math.random() * 5);
          for (let row = 0; row < txCount; row++) {
            docCounter++;
            const dayOfMonth = Math.floor(Math.random() * 28) + 1;
            const txDate = new Date(Date.UTC(month.getFullYear(), month.getMonth(), dayOfMonth));
            const partner = pick(partners);
            const amount = rndAmt(minAmt, maxAmt);

            actualRows.push([
              COMPANY_CODE,
              fmtDate(txDate),
              ym(txDate),
              'BK',
              padNum(docCounter, 10),
              acc.saknr,
              'OPERATING',   // backward-compatible cf_group
              acc.cf_category,
              acc.direction,
              acc.direction === 'INFLOW' ? 'D' : 'K',
              partner.no,
              partner.name,
              amount,
              'THB',
              txDate.getFullYear(),
              txDate.getMonth() + 1,
            ]);
          }
        }
      }

      await batchInsert(client, 'cf_cashflow_actual', actualCols, actualRows);
      console.log(`  ✓ ${actualRows.length} actual rows inserted for ${missingMonths.length} missing months`);
    }

    // ── 3. Extend cf_cashflow_forecast (May 2026 – Apr 2027, all scenarios) ──
    console.log('\n🔮 Extending cf_cashflow_forecast for May 2026 – Apr 2027...');

    // Find existing forecast months for CFO groups
    const { rows: existingFcMonths } = await client.query<{ ym: string; scenario: string }>(
      `SELECT DISTINCT forecast_year_month AS ym, scenario_code AS scenario
       FROM cf_cashflow_forecast
       WHERE cf_group LIKE 'CFO%'
       ORDER BY scenario, ym`,
    );
    const existingFcSet = new Set(
      existingFcMonths.map((r) => `${r.scenario}:${r.ym}`),
    );

    // Target: May 2026 → Apr 2027
    const fcTargetMonths: Date[] = [];
    for (let m = 0; m < 12; m++) {
      fcTargetMonths.push(new Date(Date.UTC(2026, 4 + m, 1))); // May 2026 + m months
    }

    const fcCols = [
      'company_code', 'forecast_date', 'forecast_year_month',
      'source_type', 'source_doc_no',
      'scenario_code', 'cf_group', 'cf_category', 'direction',
      'partner_no', 'partner_name',
      'amount_local', 'currency_local', 'confidence',
    ];

    const fcRows: unknown[][] = [];
    const { rows: maxFcDoc } = await client.query<{ max_no: string }>(
      `SELECT MAX(SUBSTRING(source_doc_no FROM 3)) AS max_no
       FROM cf_cashflow_forecast
       WHERE source_doc_no LIKE 'FC%' AND source_doc_no ~ '^FC[0-9]+$'`,
    );
    let fcDocCounter = parseInt(maxFcDoc[0]?.max_no ?? '500000', 10) + 1;

    for (const scenario of SCENARIOS) {
      for (const acc of GL_ACCOUNTS) {
        const [minAmt, maxAmt] = AMOUNT_RANGES[acc.cf_group] ?? [100_000, 1_000_000];
        const partners = acc.direction === 'INFLOW'
          ? (CUSTOMERS as readonly { no: string; name: string }[])
          : (VENDORS as readonly { no: string; name: string }[]);

        for (const month of fcTargetMonths) {
          const monthKey = `${scenario}:${ym(month)}`;
          if (existingFcSet.has(monthKey)) continue; // skip already seeded

          // 3-5 transactions per month per GL account per scenario
          const txCount = 3 + Math.floor(Math.random() * 3);
          for (let row = 0; row < txCount; row++) {
            fcDocCounter++;
            const dayOfMonth = Math.floor(Math.random() * 25) + 3;
            const txDate = new Date(Date.UTC(month.getFullYear(), month.getMonth(), dayOfMonth));
            const partner = pick(partners);

            let factor = 1.0;
            if (scenario === 'OPTIMISTIC') factor = 1.15;
            if (scenario === 'PESSIMISTIC') factor = 0.82;

            const baseAmt = rndAmt(minAmt, maxAmt);
            const amount = parseFloat((baseAmt * factor).toFixed(2));
            const confidence = pick(['HIGH', 'HIGH', 'MEDIUM', 'LOW'] as const);

            fcRows.push([
              COMPANY_CODE,
              fmtDate(txDate),
              ym(txDate),
              'GL_FORECAST',
              `FC${padNum(fcDocCounter, 8)}`,
              scenario,
              acc.cf_group,
              acc.cf_category,
              acc.direction,
              partner.no,
              partner.name,
              amount,
              'THB',
              confidence,
            ]);
          }
        }
      }
    }

    if (fcRows.length === 0) {
      console.log('  ↩ All forecast months already seeded — skipping');
    } else {
      await batchInsert(client, 'cf_cashflow_forecast', fcCols, fcRows);
      console.log(`  ✓ ${fcRows.length} forecast rows inserted`);
    }

    // ── 4. Verify final counts ────────────────────────────────────────────────
    const { rows: finalCounts } = await client.query(`
      SELECT
        (SELECT COUNT(*) FROM cfg_partner_payment_config)                                                AS partner_configs,
        (SELECT COUNT(*) FROM cf_cashflow_actual WHERE gl_account = ANY($1::text[]))                     AS actual_rows,
        (SELECT COUNT(*) FROM cf_cashflow_actual WHERE gl_account = ANY($1::text[]) AND cashflow_date >= '2026-01-01') AS actual_2026,
        (SELECT COUNT(*) FROM cf_cashflow_forecast WHERE cf_group LIKE 'CFO%')                           AS forecast_rows,
        (SELECT COUNT(*) FROM cf_cashflow_forecast WHERE cf_group LIKE 'CFO%' AND forecast_date >= '2026-05-01') AS forecast_2026h2
    `, [GL_ACCOUNTS.map((a) => a.saknr)]);

    console.log('\n📈 Final counts:');
    const c = finalCounts[0] as Record<string, string>;
    console.log(`  cfg_partner_payment_config: ${c['partner_configs']}`);
    console.log(`  cf_cashflow_actual (total): ${c['actual_rows']}`);
    console.log(`  cf_cashflow_actual (2026):  ${c['actual_2026']}`);
    console.log(`  cf_cashflow_forecast (all): ${c['forecast_rows']}`);
    console.log(`  cf_cashflow_forecast (2026H2+): ${c['forecast_2026h2']}`);
    console.log('\n✅ seed-step8 completed successfully');

  } catch (err) {
    console.error('❌ Seed failed:', err);
    process.exit(1);
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
