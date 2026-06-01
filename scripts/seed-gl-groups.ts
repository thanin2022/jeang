// seed-gl-groups.ts — Step 7.1: GL Group Foundation
// เพิ่ม 7 GL groups (CFOI/CFOO) + 20 GL accounts + ~3,600 actual rows + ~3,600 forecast rows
import { Client } from 'pg';
import * as dotenv from 'dotenv';
import * as path from 'path';

dotenv.config({ path: path.join(__dirname, '..', '.env') });

// ===== Constants =====
const KTOPL = 'INT';
const COMPANY_CODE = '1000';
const BATCH_SIZE = 500;
const SCENARIOS = ['BASE', 'OPTIMISTIC', 'PESSIMISTIC'];

// ===== Helpers =====
function fmtDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}
function rndAmt(min: number, max: number, dec = 2): number {
  return parseFloat((Math.random() * (max - min) + min).toFixed(dec));
}
function pick<T>(arr: T[]): T {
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

// ===== GL Group definitions (7 groups) =====
const GL_GROUPS = [
  { cf_group: 'CFOI1', cf_group_name_en: 'Customer Collections', cf_group_name_th: 'รับเงินจากลูกค้า', display_order: 10, color_hex: '#22c55e', direction: 'INFLOW' },
  { cf_group: 'CFOI2', cf_group_name_en: 'Loan Drawdown', cf_group_name_th: 'รับเงินกู้', display_order: 11, color_hex: '#86efac', direction: 'INFLOW' },
  { cf_group: 'CFOI3', cf_group_name_en: 'Capital Injection', cf_group_name_th: 'รับเงินทุน', display_order: 12, color_hex: '#4ade80', direction: 'INFLOW' },
  { cf_group: 'CFOO1', cf_group_name_en: 'Vendor Payments', cf_group_name_th: 'จ่ายเงินเจ้าหนี้', display_order: 20, color_hex: '#ef4444', direction: 'OUTFLOW' },
  { cf_group: 'CFOO3', cf_group_name_en: 'Salary & Wages', cf_group_name_th: 'เงินเดือนและค่าจ้าง', display_order: 21, color_hex: '#f97316', direction: 'OUTFLOW' },
  { cf_group: 'CFOO5', cf_group_name_en: 'Tax Payments', cf_group_name_th: 'จ่ายภาษี', display_order: 22, color_hex: '#fb923c', direction: 'OUTFLOW' },
  { cf_group: 'CFOO7', cf_group_name_en: 'Overhead & Utilities', cf_group_name_th: 'ค่าสาธารณูปโภคและค่าใช้จ่ายทั่วไป', display_order: 23, color_hex: '#fca5a5', direction: 'OUTFLOW' },
] as const;

// ===== 20 GL accounts across 7 groups =====
const GL_ACCOUNTS = [
  // CFOI1 — Customer Collections (4 accounts)
  { saknr: '1131100', cf_group: 'CFOI1', cf_category: 'Customer Collections', direction: 'INFLOW', desc_en: 'Trade Receivables - Domestic' },
  { saknr: '1131200', cf_group: 'CFOI1', cf_category: 'Customer Collections', direction: 'INFLOW', desc_en: 'Trade Receivables - Export' },
  { saknr: '1131300', cf_group: 'CFOI1', cf_category: 'Customer Collections', direction: 'INFLOW', desc_en: 'Other Receivables' },
  { saknr: '1131400', cf_group: 'CFOI1', cf_category: 'Customer Collections', direction: 'INFLOW', desc_en: 'Notes Receivable' },
  // CFOI2 — Loan Drawdown (2 accounts)
  { saknr: '2121100', cf_group: 'CFOI2', cf_category: 'Loan Drawdown', direction: 'INFLOW', desc_en: 'Short-term Loans Received' },
  { saknr: '2121200', cf_group: 'CFOI2', cf_category: 'Loan Drawdown', direction: 'INFLOW', desc_en: 'Long-term Loans Received' },
  // CFOI3 — Capital Injection (2 accounts)
  { saknr: '3100100', cf_group: 'CFOI3', cf_category: 'Capital Injection', direction: 'INFLOW', desc_en: 'Share Capital Received' },
  { saknr: '3100200', cf_group: 'CFOI3', cf_category: 'Capital Injection', direction: 'INFLOW', desc_en: 'Share Premium Received' },
  // CFOO1 — Vendor Payments (3 accounts)
  { saknr: '2111100', cf_group: 'CFOO1', cf_category: 'Vendor Payments', direction: 'OUTFLOW', desc_en: 'Trade Payables - Domestic' },
  { saknr: '2111200', cf_group: 'CFOO1', cf_category: 'Vendor Payments', direction: 'OUTFLOW', desc_en: 'Trade Payables - Import' },
  { saknr: '2111300', cf_group: 'CFOO1', cf_category: 'Vendor Payments', direction: 'OUTFLOW', desc_en: 'Other Payables' },
  // CFOO3 — Salary & Wages (3 accounts)
  { saknr: '6110100', cf_group: 'CFOO3', cf_category: 'Salary & Wages', direction: 'OUTFLOW', desc_en: 'Salaries and Wages' },
  { saknr: '6110200', cf_group: 'CFOO3', cf_category: 'Salary & Wages', direction: 'OUTFLOW', desc_en: 'Overtime Pay' },
  { saknr: '6110300', cf_group: 'CFOO3', cf_category: 'Salary & Wages', direction: 'OUTFLOW', desc_en: 'Employee Benefits' },
  // CFOO5 — Tax Payments (3 accounts)
  { saknr: '2200100', cf_group: 'CFOO5', cf_category: 'Tax Payments', direction: 'OUTFLOW', desc_en: 'Corporate Income Tax' },
  { saknr: '2200200', cf_group: 'CFOO5', cf_category: 'Tax Payments', direction: 'OUTFLOW', desc_en: 'Value Added Tax' },
  { saknr: '2200300', cf_group: 'CFOO5', cf_category: 'Tax Payments', direction: 'OUTFLOW', desc_en: 'Withholding Tax' },
  // CFOO7 — Overhead & Utilities (3 accounts)
  { saknr: '6500100', cf_group: 'CFOO7', cf_category: 'Utility & Overhead', direction: 'OUTFLOW', desc_en: 'Utilities' },
  { saknr: '6500200', cf_group: 'CFOO7', cf_category: 'Utility & Overhead', direction: 'OUTFLOW', desc_en: 'Rent & Lease' },
  { saknr: '6500300', cf_group: 'CFOO7', cf_category: 'Utility & Overhead', direction: 'OUTFLOW', desc_en: 'Other Overhead' },
];

// Amount ranges per group (in THB millions → raw units)
const AMOUNT_RANGES: Record<string, [number, number]> = {
  CFOI1: [5_000_000, 80_000_000],
  CFOI2: [10_000_000, 50_000_000],
  CFOI3: [20_000_000, 100_000_000],
  CFOO1: [3_000_000, 60_000_000],
  CFOO3: [2_000_000, 15_000_000],
  CFOO5: [1_000_000, 10_000_000],
  CFOO7: [500_000, 5_000_000],
};

// Sample partner pools per group direction
const CUSTOMERS = [
  { no: 'C001', name: 'บริษัท ไทยออโต้ จำกัด' },
  { no: 'C002', name: 'ABC Electronics Co., Ltd.' },
  { no: 'C003', name: 'บริษัท สยามพลาสติก จำกัด' },
  { no: 'C004', name: 'Global Parts Thailand Ltd.' },
  { no: 'C005', name: 'บริษัท ยูโรเทค (ไทย) จำกัด' },
];
const VENDORS = [
  { no: 'V001', name: 'บริษัท สตีลเวิร์ค จำกัด' },
  { no: 'V002', name: 'Thai Chemical Supply Co.' },
  { no: 'V003', name: 'บริษัท เอเชียอิเล็กทรอนิกส์ จำกัด' },
  { no: 'V004', name: 'Precision Parts (Thailand) Ltd.' },
  { no: 'V005', name: 'บริษัท ไทยแพ็คเกจจิ้ง จำกัด' },
];

function getPartnerPool(direction: string): typeof CUSTOMERS {
  return direction === 'INFLOW' ? CUSTOMERS : VENDORS;
}

// ===== Main =====
async function main() {
  const client = new Client({ connectionString: process.env['DATABASE_URL'] });
  await client.connect();
  console.log('✅ Connected to PostgreSQL');

  try {
    // ── 1. Upsert map_cf_group rows (7 GL groups) ─────────────────────────
    console.log('📋 Upserting 7 GL groups into map_cf_group...');
    for (const g of GL_GROUPS) {
      await client.query(
        `INSERT INTO map_cf_group (cf_group, cf_group_name_en, cf_group_name_th, display_order, color_hex)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (cf_group) DO UPDATE
           SET cf_group_name_en = EXCLUDED.cf_group_name_en,
               cf_group_name_th = EXCLUDED.cf_group_name_th,
               display_order    = EXCLUDED.display_order,
               color_hex        = EXCLUDED.color_hex`,
        [g.cf_group, g.cf_group_name_en, g.cf_group_name_th, g.display_order, g.color_hex],
      );
    }
    console.log(`  ✓ ${GL_GROUPS.length} groups upserted`);

    // ── 2. Upsert map_gl_cashflow_category (20 GL accounts) ──────────────
    console.log('🗂️  Upserting 20 GL accounts into map_gl_cashflow_category...');
    for (const acc of GL_ACCOUNTS) {
      await client.query(
        `INSERT INTO map_gl_cashflow_category
           (ktopl, saknr, cf_group, cf_category, direction, active, approved_by, approved_at)
         VALUES ($1, $2, $3, $4, $5, true, 'SEED_7_1', NOW())
         ON CONFLICT (ktopl, saknr) DO UPDATE
           SET cf_group    = EXCLUDED.cf_group,
               cf_category = EXCLUDED.cf_category,
               direction   = EXCLUDED.direction,
               active      = true,
               updated_at  = NOW()`,
        [KTOPL, acc.saknr, acc.cf_group, acc.cf_category, acc.direction],
      );
    }
    console.log(`  ✓ ${GL_ACCOUNTS.length} GL accounts upserted`);

    // ── 3. Seed cf_cashflow_actual (~3,600 rows) ──────────────────────────
    // Strategy: 20 accounts × 18 months × 10 rows = 3,600 rows
    // Date range: 2024-10-01 → 2026-03-31
    console.log('📊 Seeding cf_cashflow_actual (~3,600 rows)...');

    // Check existing GL-group rows to avoid duplicates
    const { rows: existingRows } = await client.query<{ cnt: string }>(
      `SELECT COUNT(*)::text AS cnt FROM cf_cashflow_actual
       WHERE gl_account = ANY($1::text[])`,
      [GL_ACCOUNTS.map((a) => a.saknr)],
    );
    const existingCount = parseInt(existingRows[0]?.cnt ?? '0', 10);
    if (existingCount > 0) {
      console.log(`  ↩ ${existingCount} rows already exist — skipping actual seed`);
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
      const months: Date[] = [];
      const startDate = new Date('2024-10-01');
      const endDate = new Date('2026-03-31');
      let cur = new Date(startDate);
      while (cur <= endDate) {
        months.push(new Date(cur));
        cur.setMonth(cur.getMonth() + 1);
      }

      let docCounter = 900_000; // start doc numbers from 0009000000+
      for (const acc of GL_ACCOUNTS) {
        const [minAmt, maxAmt] = AMOUNT_RANGES[acc.cf_group] ?? [1_000_000, 5_000_000];
        const partners = getPartnerPool(acc.direction);
        for (const month of months) {
          for (let row = 0; row < 10; row++) {
            docCounter++;
            const dayOfMonth = Math.floor(Math.random() * 28) + 1;
            const txDate = new Date(Date.UTC(month.getFullYear(), month.getMonth(), dayOfMonth));
            const partner = pick(partners);
            const amount = rndAmt(minAmt / 10, maxAmt / 10); // individual transaction
            const fyear = txDate.getFullYear();
            const fperiod = txDate.getMonth() + 1;

            actualRows.push([
              COMPANY_CODE,
              fmtDate(txDate),
              ym(txDate),
              'BK',
              padNum(docCounter, 10),
              acc.saknr,
              'OPERATING',        // backward-compatible cf_group (existing matrix uses this)
              acc.cf_category,
              acc.direction,
              acc.direction === 'INFLOW' ? 'D' : 'K',
              partner.no,
              partner.name,
              amount,
              'THB',
              fyear,
              fperiod,
            ]);
          }
        }
      }

      await batchInsert(client, 'cf_cashflow_actual', actualCols, actualRows);
      console.log(`  ✓ ${actualRows.length} actual rows inserted`);
    }

    // ── 4. Seed cf_cashflow_forecast (~3,600 rows = 3 scenarios × 1,200) ─
    console.log('🔮 Seeding cf_cashflow_forecast (~3,600 rows)...');
    const { rows: existingFcRows } = await client.query<{ cnt: string }>(
      `SELECT COUNT(*)::text AS cnt FROM cf_cashflow_forecast
       WHERE cf_group LIKE 'CFO%'`,
    );
    const existingFcCount = parseInt(existingFcRows[0]?.cnt ?? '0', 10);
    if (existingFcCount > 0) {
      console.log(`  ↩ ${existingFcCount} forecast rows already exist — skipping forecast seed`);
    } else {
      const fcCols = [
        'company_code', 'forecast_date', 'forecast_year_month',
        'source_type', 'source_doc_no',
        'scenario_code', 'cf_group', 'cf_category', 'direction',
        'partner_no', 'partner_name',
        'amount_local', 'currency_local', 'confidence',
      ];

      // Future months: next 6 months from today (2026-05-15)
      const fcMonths: Date[] = [];
      const today = new Date('2026-05-15');
      for (let m = 0; m < 6; m++) {
        fcMonths.push(new Date(Date.UTC(today.getFullYear(), today.getMonth() + m, 1)));
      }

      // Also include past 14 months for historical forecast data
      for (let m = 1; m <= 14; m++) {
        fcMonths.unshift(new Date(Date.UTC(today.getFullYear(), today.getMonth() - m, 1)));
      }

      const fcRows: unknown[][] = [];
      let fcDocCounter = 500_000;

      for (const scenario of SCENARIOS) {
        for (const acc of GL_ACCOUNTS) {
          const [minAmt, maxAmt] = AMOUNT_RANGES[acc.cf_group] ?? [1_000_000, 5_000_000];
          const partners = getPartnerPool(acc.direction);
          for (const month of fcMonths) {
            fcDocCounter++;
            const dayOfMonth = Math.floor(Math.random() * 20) + 5;
            const txDate = new Date(Date.UTC(month.getFullYear(), month.getMonth(), dayOfMonth));
            const partner = pick(partners);

            // Apply scenario factor to amount
            let factor = 1.0;
            if (scenario === 'OPTIMISTIC') factor = 1.15;
            if (scenario === 'PESSIMISTIC') factor = 0.82;

            const baseAmt = rndAmt(minAmt / 10, maxAmt / 10);
            const amount = parseFloat((baseAmt * factor).toFixed(2));
            const confidence = pick(['HIGH', 'HIGH', 'MEDIUM', 'LOW'] as const);

            fcRows.push([
              COMPANY_CODE,
              fmtDate(txDate),
              ym(txDate),
              'GL_FORECAST',
              `FC${padNum(fcDocCounter, 8)}`,
              scenario,
              acc.cf_group,       // uses CFOI/CFOO directly (not OPERATING)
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

      await batchInsert(client, 'cf_cashflow_forecast', fcCols, fcRows);
      console.log(`  ✓ ${fcRows.length} forecast rows inserted`);
    }

    // ── 5. Final counts ───────────────────────────────────────────────────
    const { rows: finalCounts } = await client.query(`
      SELECT
        (SELECT COUNT(*) FROM map_cf_group WHERE cf_group LIKE 'CFO%')     AS gl_groups,
        (SELECT COUNT(*) FROM map_gl_cashflow_category WHERE cf_group LIKE 'CFO%' AND ktopl = 'INT') AS gl_accounts,
        (SELECT COUNT(*) FROM cf_cashflow_actual WHERE gl_account = ANY($1::text[])) AS actual_rows,
        (SELECT COUNT(*) FROM cf_cashflow_forecast WHERE cf_group LIKE 'CFO%') AS forecast_rows
    `, [GL_ACCOUNTS.map((a) => a.saknr)]);

    console.log('\n📈 Final counts:');
    const c = finalCounts[0] as Record<string, string>;
    console.log(`  map_cf_group (CFO*):              ${c['gl_groups']}`);
    console.log(`  map_gl_cashflow_category (CFO*):  ${c['gl_accounts']}`);
    console.log(`  cf_cashflow_actual (GL accounts): ${c['actual_rows']}`);
    console.log(`  cf_cashflow_forecast (CFO*):      ${c['forecast_rows']}`);
    console.log('\n✅ seed-gl-groups completed successfully');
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
