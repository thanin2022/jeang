// seed.ts — สร้างข้อมูลตัวอย่างสำหรับ Cashflow Intelligence Platform
// บริษัท ABC จำกัด (Company Code 1000) — ผู้ผลิตในประเทศไทย
import { Client } from 'pg';
import { faker } from '@faker-js/faker';
import * as dotenv from 'dotenv';
import * as path from 'path';
import * as crypto from 'crypto';

// โหลด .env จาก project root (ไม่ใช่ scripts/)
dotenv.config({ path: path.join(__dirname, '..', '.env') });

// ===== Constants =====
const COMPANY_CODE = '1000';
const KTOPL = 'INT';
const PLANTS = ['1000', '2000'];
const SALES_ORGS = ['1000', '2000'];
const CURRENCIES = ['THB', 'USD', 'EUR', 'JPY', 'CNY'];
const EKORG = '1000';
const KOKRS = '1000';
const BATCH_SIZE = 500;
const ETL_RUN_ID = crypto.randomUUID();
const SOURCE_SYSTEM = 'SAP_ECC_PRD';
const DATE_START = new Date('2024-10-01');
const DATE_END = new Date('2026-03-31');

// FX rates vs THB (approximate)
const FX_RATES: Record<string, number> = {
  USD: 35.5, EUR: 38.2, JPY: 0.235, CNY: 4.9, THB: 1.0,
};

// ===== Helpers =====
function rndDate(start: Date, end: Date): Date {
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
}
function addDays(d: Date, n: number): Date {
  const r = new Date(d); r.setDate(r.getDate() + n); return r;
}
function fmtDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}
function rndAmt(min: number, max: number, dec = 2): number {
  return parseFloat((Math.random() * (max - min) + min).toFixed(dec));
}
function padNum(n: number, len: number): string {
  return String(n).padStart(len, '0');
}
function sapDocNo(n: number): string { return padNum(n, 10); }
function pick<T>(arr: T[]): T { return arr[Math.floor(Math.random() * arr.length)]; }
function audit() {
  return { etl_run_id: ETL_RUN_ID, source_system: SOURCE_SYSTEM };
}

// แทรก rows เป็น batch
async function batchInsert(
  client: Client,
  table: string,
  cols: string[],
  rows: unknown[][]
): Promise<void> {
  if (rows.length === 0) return;
  for (let i = 0; i < rows.length; i += BATCH_SIZE) {
    const chunk = rows.slice(i, i + BATCH_SIZE);
    const placeholders = chunk
      .map((_, ri) => `(${cols.map((_, ci) => `$${ri * cols.length + ci + 1}`).join(',')})`)
      .join(',');
    const values = chunk.flat();
    await client.query(
      `INSERT INTO ${table} (${cols.join(',')}) VALUES ${placeholders} ON CONFLICT DO NOTHING`,
      values
    );
  }
}

// ===== In-memory stores for FK consistency =====
let customerNos: string[] = [];
let vendorNos: string[] = [];
let materialNos: string[] = [];
let glAccounts: string[] = [];
let glCashAccounts: string[] = [];  // GL accounts mapped to cashflow
let glUnmapped: string[] = [];      // 3 unmapped GL accounts
let paymentTerms: string[] = [];
let bkpfDocs: Array<{ bukrs: string; belnr: string; gjahr: number; budat: Date; waers: string; kursf: number }> = [];
let bsegLines: Array<{ bukrs: string; belnr: string; gjahr: number; buzei: number; koart: string; kunnr: string | null; lifnr: string | null; dmbtr: number; shkzg: string; hkont: string; zfbdt: Date; zbd3t: number; waers: string; wrbtr: number }> = [];
let soHeaders: Array<{ vbeln: string; kunnr: string; waerk: string; erdat: Date }> = [];
let soItems: Array<{ vbeln: string; posnr: number; matnr: string; werks: string; kwmeng: number; netwr: number }> = [];
let poHeaders: Array<{ ebeln: string; lifnr: string; waers: string; bedat: Date }> = [];
let poItems: Array<{ ebeln: string; ebelp: number; matnr: string; werks: string; menge: number; netwr: number }> = [];
let prodOrders: Array<{ aufnr: string; matnr: string; werks: string }> = [];
let bankStmts: Array<{ kukey: string; budat: Date }> = [];
let costEstimates: Array<{ kalnr: number }> = [];
let shipments: Array<{ tknum: string; erdat: Date }> = [];

// CF category data seeded into map_gl_cashflow_category
const CF_GROUPS = ['OPERATING', 'INVESTING', 'FINANCING'];
const CF_CATEGORIES: Record<string, { cats: string[]; dir: string }> = {
  OPERATING: { cats: ['Customer Collections', 'Vendor Payments', 'Salary & Wages', 'Tax Payments', 'Utility & Overhead'], dir: '' },
  INVESTING: { cats: ['Asset Purchase', 'Asset Disposal', 'Investment Purchase'], dir: '' },
  FINANCING: { cats: ['Loan Drawdown', 'Loan Repayment', 'Dividend Payment', 'Capital Injection'], dir: '' },
};

// GL account plan (80 accounts)
const GL_PLAN: Array<{ saknr: string; txt50: string; xbilk: string; cfGroup: string; cfCat: string; dir: string }> = [
  // Cash & Bank
  { saknr: '1000000000', txt50: 'เงินสดในมือ', xbilk: 'X', cfGroup: 'OPERATING', cfCat: 'Customer Collections', dir: 'INFLOW' },
  { saknr: '1001000000', txt50: 'ธนาคารกรุงไทย กระแสรายวัน', xbilk: 'X', cfGroup: 'OPERATING', cfCat: 'Customer Collections', dir: 'INFLOW' },
  { saknr: '1002000000', txt50: 'ธนาคารกสิกรไทย กระแสรายวัน', xbilk: 'X', cfGroup: 'OPERATING', cfCat: 'Customer Collections', dir: 'INFLOW' },
  // AR
  { saknr: '1100000000', txt50: 'ลูกหนี้การค้า', xbilk: 'X', cfGroup: 'OPERATING', cfCat: 'Customer Collections', dir: 'INFLOW' },
  { saknr: '1101000000', txt50: 'ลูกหนี้การค้า — ต่างประเทศ', xbilk: 'X', cfGroup: 'OPERATING', cfCat: 'Customer Collections', dir: 'INFLOW' },
  { saknr: '1110000000', txt50: 'ลูกหนี้อื่น', xbilk: 'X', cfGroup: 'OPERATING', cfCat: 'Customer Collections', dir: 'INFLOW' },
  // Inventory
  { saknr: '1200000000', txt50: 'สินค้าคงเหลือ — วัตถุดิบ', xbilk: 'X', cfGroup: 'OPERATING', cfCat: 'Vendor Payments', dir: 'OUTFLOW' },
  { saknr: '1201000000', txt50: 'สินค้าคงเหลือ — งานระหว่างทำ', xbilk: 'X', cfGroup: 'OPERATING', cfCat: 'Vendor Payments', dir: 'OUTFLOW' },
  { saknr: '1202000000', txt50: 'สินค้าคงเหลือ — สินค้าสำเร็จรูป', xbilk: 'X', cfGroup: 'OPERATING', cfCat: 'Vendor Payments', dir: 'OUTFLOW' },
  // Prepaid
  { saknr: '1300000000', txt50: 'ค่าใช้จ่ายล่วงหน้า', xbilk: 'X', cfGroup: 'OPERATING', cfCat: 'Utility & Overhead', dir: 'OUTFLOW' },
  // Fixed Assets
  { saknr: '1500000000', txt50: 'ที่ดิน', xbilk: 'X', cfGroup: 'INVESTING', cfCat: 'Asset Purchase', dir: 'OUTFLOW' },
  { saknr: '1510000000', txt50: 'อาคารและสิ่งปลูกสร้าง', xbilk: 'X', cfGroup: 'INVESTING', cfCat: 'Asset Purchase', dir: 'OUTFLOW' },
  { saknr: '1520000000', txt50: 'เครื่องจักรและอุปกรณ์', xbilk: 'X', cfGroup: 'INVESTING', cfCat: 'Asset Purchase', dir: 'OUTFLOW' },
  { saknr: '1521000000', txt50: 'ยานพาหนะ', xbilk: 'X', cfGroup: 'INVESTING', cfCat: 'Asset Purchase', dir: 'OUTFLOW' },
  { saknr: '1530000000', txt50: 'คอมพิวเตอร์และอุปกรณ์ IT', xbilk: 'X', cfGroup: 'INVESTING', cfCat: 'Asset Purchase', dir: 'OUTFLOW' },
  { saknr: '1590000000', txt50: 'ค่าเสื่อมราคาสะสม', xbilk: 'X', cfGroup: 'INVESTING', cfCat: 'Asset Disposal', dir: 'INFLOW' },
  // AP
  { saknr: '2000000000', txt50: 'เจ้าหนี้การค้า', xbilk: 'X', cfGroup: 'OPERATING', cfCat: 'Vendor Payments', dir: 'OUTFLOW' },
  { saknr: '2001000000', txt50: 'เจ้าหนี้การค้า — ต่างประเทศ', xbilk: 'X', cfGroup: 'OPERATING', cfCat: 'Vendor Payments', dir: 'OUTFLOW' },
  { saknr: '2010000000', txt50: 'เจ้าหนี้อื่น', xbilk: 'X', cfGroup: 'OPERATING', cfCat: 'Vendor Payments', dir: 'OUTFLOW' },
  // Accruals
  { saknr: '2100000000', txt50: 'ค่าใช้จ่ายค้างจ่าย', xbilk: 'X', cfGroup: 'OPERATING', cfCat: 'Utility & Overhead', dir: 'OUTFLOW' },
  { saknr: '2110000000', txt50: 'เงินเดือนค้างจ่าย', xbilk: 'X', cfGroup: 'OPERATING', cfCat: 'Salary & Wages', dir: 'OUTFLOW' },
  // Tax
  { saknr: '2200000000', txt50: 'ภาษีมูลค่าเพิ่มค้างจ่าย', xbilk: 'X', cfGroup: 'OPERATING', cfCat: 'Tax Payments', dir: 'OUTFLOW' },
  { saknr: '2201000000', txt50: 'ภาษีเงินได้นิติบุคคลค้างจ่าย', xbilk: 'X', cfGroup: 'OPERATING', cfCat: 'Tax Payments', dir: 'OUTFLOW' },
  // Loans
  { saknr: '2500000000', txt50: 'เงินกู้ระยะสั้น', xbilk: 'X', cfGroup: 'FINANCING', cfCat: 'Loan Drawdown', dir: 'INFLOW' },
  { saknr: '2600000000', txt50: 'เงินกู้ระยะยาว', xbilk: 'X', cfGroup: 'FINANCING', cfCat: 'Loan Repayment', dir: 'OUTFLOW' },
  { saknr: '2601000000', txt50: 'หุ้นกู้', xbilk: 'X', cfGroup: 'FINANCING', cfCat: 'Loan Repayment', dir: 'OUTFLOW' },
  // Equity
  { saknr: '3000000000', txt50: 'ทุนจดทะเบียน', xbilk: 'X', cfGroup: 'FINANCING', cfCat: 'Capital Injection', dir: 'INFLOW' },
  { saknr: '3100000000', txt50: 'กำไรสะสม', xbilk: 'X', cfGroup: 'FINANCING', cfCat: 'Dividend Payment', dir: 'OUTFLOW' },
  { saknr: '3200000000', txt50: 'เงินปันผล', xbilk: 'X', cfGroup: 'FINANCING', cfCat: 'Dividend Payment', dir: 'OUTFLOW' },
  // Revenue
  { saknr: '4000000000', txt50: 'รายได้จากการขาย — ในประเทศ', xbilk: '', cfGroup: 'OPERATING', cfCat: 'Customer Collections', dir: 'INFLOW' },
  { saknr: '4001000000', txt50: 'รายได้จากการขาย — ส่งออก', xbilk: '', cfGroup: 'OPERATING', cfCat: 'Customer Collections', dir: 'INFLOW' },
  { saknr: '4010000000', txt50: 'รายได้จากการให้บริการ', xbilk: '', cfGroup: 'OPERATING', cfCat: 'Customer Collections', dir: 'INFLOW' },
  { saknr: '4100000000', txt50: 'ส่วนลดการค้า', xbilk: '', cfGroup: 'OPERATING', cfCat: 'Customer Collections', dir: 'OUTFLOW' },
  { saknr: '4200000000', txt50: 'รายได้อื่น', xbilk: '', cfGroup: 'OPERATING', cfCat: 'Customer Collections', dir: 'INFLOW' },
  // COGS
  { saknr: '5000000000', txt50: 'ต้นทุนสินค้าขาย', xbilk: '', cfGroup: 'OPERATING', cfCat: 'Vendor Payments', dir: 'OUTFLOW' },
  { saknr: '5010000000', txt50: 'ต้นทุนวัตถุดิบ', xbilk: '', cfGroup: 'OPERATING', cfCat: 'Vendor Payments', dir: 'OUTFLOW' },
  { saknr: '5020000000', txt50: 'ต้นทุนแรงงาน', xbilk: '', cfGroup: 'OPERATING', cfCat: 'Salary & Wages', dir: 'OUTFLOW' },
  { saknr: '5030000000', txt50: 'ค่าโสหุ้ยการผลิต', xbilk: '', cfGroup: 'OPERATING', cfCat: 'Utility & Overhead', dir: 'OUTFLOW' },
  // Opex
  { saknr: '6000000000', txt50: 'ค่าใช้จ่ายในการขาย', xbilk: '', cfGroup: 'OPERATING', cfCat: 'Utility & Overhead', dir: 'OUTFLOW' },
  { saknr: '6010000000', txt50: 'ค่าใช้จ่ายในการบริหาร', xbilk: '', cfGroup: 'OPERATING', cfCat: 'Utility & Overhead', dir: 'OUTFLOW' },
  { saknr: '6020000000', txt50: 'ค่าเช่า', xbilk: '', cfGroup: 'OPERATING', cfCat: 'Utility & Overhead', dir: 'OUTFLOW' },
  { saknr: '6030000000', txt50: 'ค่าสาธารณูปโภค', xbilk: '', cfGroup: 'OPERATING', cfCat: 'Utility & Overhead', dir: 'OUTFLOW' },
  { saknr: '6040000000', txt50: 'ค่าประกันภัย', xbilk: '', cfGroup: 'OPERATING', cfCat: 'Utility & Overhead', dir: 'OUTFLOW' },
  { saknr: '6050000000', txt50: 'ค่าซ่อมแซมและบำรุงรักษา', xbilk: '', cfGroup: 'OPERATING', cfCat: 'Utility & Overhead', dir: 'OUTFLOW' },
  { saknr: '6100000000', txt50: 'เงินเดือนพนักงาน', xbilk: '', cfGroup: 'OPERATING', cfCat: 'Salary & Wages', dir: 'OUTFLOW' },
  { saknr: '6110000000', txt50: 'ค่าจ้างแรงงาน', xbilk: '', cfGroup: 'OPERATING', cfCat: 'Salary & Wages', dir: 'OUTFLOW' },
  { saknr: '6120000000', txt50: 'กองทุนสำรองเลี้ยงชีพ', xbilk: '', cfGroup: 'OPERATING', cfCat: 'Salary & Wages', dir: 'OUTFLOW' },
  { saknr: '6200000000', txt50: 'ค่าเสื่อมราคา', xbilk: '', cfGroup: 'INVESTING', cfCat: 'Asset Disposal', dir: 'INFLOW' },
  { saknr: '6300000000', txt50: 'ดอกเบี้ยจ่าย', xbilk: '', cfGroup: 'FINANCING', cfCat: 'Loan Repayment', dir: 'OUTFLOW' },
  { saknr: '6310000000', txt50: 'ดอกเบี้ยรับ', xbilk: '', cfGroup: 'FINANCING', cfCat: 'Loan Drawdown', dir: 'INFLOW' },
  // Tax
  { saknr: '6400000000', txt50: 'ภาษีมูลค่าเพิ่มซื้อ', xbilk: '', cfGroup: 'OPERATING', cfCat: 'Tax Payments', dir: 'OUTFLOW' },
  { saknr: '6410000000', txt50: 'ภาษีมูลค่าเพิ่มขาย', xbilk: '', cfGroup: 'OPERATING', cfCat: 'Tax Payments', dir: 'OUTFLOW' },
  { saknr: '6500000000', txt50: 'ภาษีเงินได้นิติบุคคล', xbilk: '', cfGroup: 'OPERATING', cfCat: 'Tax Payments', dir: 'OUTFLOW' },
  // Freight
  { saknr: '6600000000', txt50: 'ค่าขนส่ง', xbilk: '', cfGroup: 'OPERATING', cfCat: 'Utility & Overhead', dir: 'OUTFLOW' },
  { saknr: '6610000000', txt50: 'ค่าพิธีการศุลกากร', xbilk: '', cfGroup: 'OPERATING', cfCat: 'Utility & Overhead', dir: 'OUTFLOW' },
  // Interco
  { saknr: '7000000000', txt50: 'บัญชีพักระหว่างกิจการ', xbilk: 'X', cfGroup: 'OPERATING', cfCat: 'Vendor Payments', dir: 'OUTFLOW' },
  { saknr: '7100000000', txt50: 'บัญชีเคลียริ่ง', xbilk: 'X', cfGroup: 'OPERATING', cfCat: 'Customer Collections', dir: 'INFLOW' },
  // Investment
  { saknr: '8000000000', txt50: 'เงินลงทุนระยะสั้น', xbilk: 'X', cfGroup: 'INVESTING', cfCat: 'Investment Purchase', dir: 'OUTFLOW' },
  { saknr: '8100000000', txt50: 'เงินลงทุนระยะยาว', xbilk: 'X', cfGroup: 'INVESTING', cfCat: 'Investment Purchase', dir: 'OUTFLOW' },
  // Rounding / misc
  { saknr: '8900000000', txt50: 'บัญชีปัดเศษ', xbilk: '', cfGroup: 'OPERATING', cfCat: 'Utility & Overhead', dir: 'OUTFLOW' },
  // Clearing
  { saknr: '9000000000', txt50: 'บัญชีเคลียริ่ง AP/AR', xbilk: 'X', cfGroup: 'OPERATING', cfCat: 'Customer Collections', dir: 'INFLOW' },
  { saknr: '9100000000', txt50: 'บัญชีเคลียริ่งธนาคาร', xbilk: 'X', cfGroup: 'OPERATING', cfCat: 'Customer Collections', dir: 'INFLOW' },
  // Additional operational
  { saknr: '6700000000', txt50: 'ค่าโฆษณาและประชาสัมพันธ์', xbilk: '', cfGroup: 'OPERATING', cfCat: 'Utility & Overhead', dir: 'OUTFLOW' },
  { saknr: '6710000000', txt50: 'ค่าเดินทางและที่พัก', xbilk: '', cfGroup: 'OPERATING', cfCat: 'Utility & Overhead', dir: 'OUTFLOW' },
  { saknr: '6720000000', txt50: 'ค่าฝึกอบรม', xbilk: '', cfGroup: 'OPERATING', cfCat: 'Utility & Overhead', dir: 'OUTFLOW' },
  { saknr: '6730000000', txt50: 'ค่าสื่อสาร', xbilk: '', cfGroup: 'OPERATING', cfCat: 'Utility & Overhead', dir: 'OUTFLOW' },
  { saknr: '6740000000', txt50: 'ค่าที่ปรึกษาวิชาชีพ', xbilk: '', cfGroup: 'OPERATING', cfCat: 'Utility & Overhead', dir: 'OUTFLOW' },
  { saknr: '6800000000', txt50: 'ค่าใช้จ่ายอื่น', xbilk: '', cfGroup: 'OPERATING', cfCat: 'Utility & Overhead', dir: 'OUTFLOW' },
  { saknr: '4300000000', txt50: 'กำไรจากอัตราแลกเปลี่ยน', xbilk: '', cfGroup: 'OPERATING', cfCat: 'Customer Collections', dir: 'INFLOW' },
  { saknr: '6810000000', txt50: 'ขาดทุนจากอัตราแลกเปลี่ยน', xbilk: '', cfGroup: 'OPERATING', cfCat: 'Utility & Overhead', dir: 'OUTFLOW' },
  { saknr: '5040000000', txt50: 'ค่าจ้างผลิตจากภายนอก', xbilk: '', cfGroup: 'OPERATING', cfCat: 'Vendor Payments', dir: 'OUTFLOW' },
  { saknr: '5050000000', txt50: 'วัสดุสิ้นเปลือง', xbilk: '', cfGroup: 'OPERATING', cfCat: 'Vendor Payments', dir: 'OUTFLOW' },
  { saknr: '1400000000', txt50: 'ลูกหนี้พนักงาน', xbilk: 'X', cfGroup: 'OPERATING', cfCat: 'Salary & Wages', dir: 'OUTFLOW' },
  { saknr: '2300000000', txt50: 'เงินประกันรับ', xbilk: 'X', cfGroup: 'OPERATING', cfCat: 'Customer Collections', dir: 'INFLOW' },
  // 3 UNMAPPED accounts (จงใจ — สำหรับทดสอบ aud_unmapped_gl_log)
  { saknr: '9800000000', txt50: 'บัญชีทดสอบ 1 (ยังไม่ได้ Map)', xbilk: '', cfGroup: '', cfCat: '', dir: '' },
  { saknr: '9801000000', txt50: 'บัญชีทดสอบ 2 (ยังไม่ได้ Map)', xbilk: '', cfGroup: '', cfCat: '', dir: '' },
  { saknr: '9802000000', txt50: 'บัญชีทดสอบ 3 (ยังไม่ได้ Map)', xbilk: '', cfGroup: '', cfCat: '', dir: '' },
];

// ===== Seed functions =====

async function seedT001(c: Client) {
  await batchInsert(c, 'raw_t001',
    ['bukrs','butxt','ort01','land1','waers','ktopl','periv','kkber','etl_run_id','source_system'],
    [['1000','บริษัท ABC จำกัด','กรุงเทพมหานคร','TH','THB','INT','K4','1000', ETL_RUN_ID, SOURCE_SYSTEM]]
  );
  console.log('[seed] raw_t001: 1/1 rows ✓');
}

async function seedT052(c: Client) {
  const terms = [
    ['N00',0,0,0,0,0,0,'TH',''],
    ['N14',0,0,0,0,0,14,'TH',''],
    ['N30',0,0,0,0,0,30,'TH',''],
    ['N45',0,0,0,0,0,45,'TH',''],
    ['N60',0,0,0,0,0,60,'TH',''],
    ['N90',0,0,0,0,0,90,'TH',''],
    ['D10',10,10,2.0,0,0,30,'TH',''],
    ['D30',0,30,1.5,0,0,60,'TH',''],
  ];
  const rows = terms.map(t => [...t, ETL_RUN_ID, SOURCE_SYSTEM]);
  await batchInsert(c, 'raw_t052',
    ['zterm','ztagg','ztag1','zprz1','ztag2','zprz2','ztag3','kalsm','xspab','etl_run_id','source_system'],
    rows
  );
  paymentTerms = terms.map(t => t[0] as string);
  console.log(`[seed] raw_t052: ${rows.length}/${rows.length} rows ✓`);
}

async function seedTcurr(c: Client) {
  const rateTypes = ['M', 'B', 'G'];
  const pairs = [
    ['USD','THB'], ['EUR','THB'], ['JPY','THB'], ['CNY','THB'],
    ['THB','USD'], ['THB','EUR'], ['THB','JPY'], ['THB','CNY'],
  ];
  const rows: unknown[][] = [];
  // สร้างอัตราแลกเปลี่ยนรายเดือนย้อนหลัง 18 เดือน
  for (let m = 0; m < 18; m++) {
    const d = new Date(DATE_START);
    d.setMonth(d.getMonth() + m);
    const gdatu = d.toISOString().slice(0, 7).replace('-', '') + '01';
    for (const [fc, tc] of pairs) {
      for (const kt of rateTypes) {
        const baseRate = fc === 'THB' ? 1 / FX_RATES[tc] : FX_RATES[fc];
        const spread = kt === 'B' ? 0.98 : kt === 'G' ? 1.02 : 1.0;
        const ukurs = parseFloat((baseRate * spread * (1 + (Math.random() - 0.5) * 0.02)).toFixed(5));
        rows.push([kt, fc, tc, gdatu, ukurs, 1, 1, ETL_RUN_ID, SOURCE_SYSTEM]);
      }
    }
  }
  await batchInsert(c, 'raw_tcurr',
    ['kurst','fcurr','tcurr','gdatu','ukurs','ffact','tfact','etl_run_id','source_system'], rows);
  console.log(`[seed] raw_tcurr: ${rows.length}/${rows.length} rows ✓`);
}

async function seedSka1Skat(c: Client) {
  const ska1Rows: unknown[][] = [];
  const skatRows: unknown[][] = [];
  for (const gl of GL_PLAN) {
    ska1Rows.push([KTOPL, gl.saknr, gl.xbilk || ' ', gl.cfGroup ? 'EK' : '', 'REAK', '', new Date('2020-01-01'), 'ADMIN', ETL_RUN_ID, SOURCE_SYSTEM]);
    skatRows.push(['T', KTOPL, gl.saknr, gl.txt50.slice(0, 20), gl.txt50, ETL_RUN_ID, SOURCE_SYSTEM]);
    skatRows.push(['E', KTOPL, gl.saknr, gl.txt50.slice(0, 20), gl.txt50, ETL_RUN_ID, SOURCE_SYSTEM]);
  }
  await batchInsert(c, 'raw_ska1',
    ['ktopl','saknr','xbilk','gvtyp','ktoks','muster','erdat','ernam','etl_run_id','source_system'], ska1Rows);
  await batchInsert(c, 'raw_skat',
    ['spras','ktopl','saknr','txt20','txt50','etl_run_id','source_system'], skatRows);
  glAccounts = GL_PLAN.map(g => g.saknr);
  glCashAccounts = GL_PLAN.filter(g => g.cfGroup).map(g => g.saknr);
  glUnmapped = GL_PLAN.filter(g => !g.cfGroup).map(g => g.saknr);
  console.log(`[seed] raw_ska1: ${ska1Rows.length}/${ska1Rows.length} rows ✓`);
  console.log(`[seed] raw_skat: ${skatRows.length}/${skatRows.length} rows ✓`);
}

async function seedKna1(c: Client) {
  const rows: unknown[][] = [];
  for (let i = 1; i <= 500; i++) {
    const kunnr = padNum(i, 10);
    const isThai = Math.random() < 0.7;
    const name1 = isThai
      ? `บริษัท ${faker.company.name()} จำกัด`.slice(0, 35)
      : faker.company.name().slice(0, 35);
    rows.push([kunnr, name1, null, isThai ? 'กรุงเทพมหานคร' : faker.location.city(), '10' + padNum(Math.floor(Math.random() * 900), 3), isThai ? 'TH' : pick(['US','GB','DE','JP','CN','SG']), faker.location.streetAddress().slice(0, 35), faker.phone.number().slice(0, 16), isThai ? 'T' : 'E', rndDate(new Date('2010-01-01'), new Date('2022-12-31')), 'ADMIN', ' ', ETL_RUN_ID, SOURCE_SYSTEM]);
    customerNos.push(kunnr);
  }
  await batchInsert(c, 'raw_kna1',
    ['kunnr','name1','name2','ort01','pstlz','land1','stras','telf1','spras','erdat','ernam','loevm','etl_run_id','source_system'], rows);
  console.log(`[seed] raw_kna1: ${rows.length}/${rows.length} rows ✓`);
}

async function seedKnb1(c: Client) {
  const rows = customerNos.map(kunnr => [kunnr, COMPANY_CODE, '1100000000', pick(paymentTerms), 'T', 'M001', rndDate(new Date('2010-01-01'), new Date('2022-12-31')), 'ADMIN', ETL_RUN_ID, SOURCE_SYSTEM]);
  await batchInsert(c, 'raw_knb1',
    ['kunnr','bukrs','akont','zterm','zwels','mahnv','erdat','ernam','etl_run_id','source_system'], rows);
  console.log(`[seed] raw_knb1: ${rows.length}/${rows.length} rows ✓`);
}

async function seedKnvv(c: Client) {
  const rows: unknown[][] = [];
  for (const kunnr of customerNos) {
    const numAreas = Math.random() < 0.3 ? 2 : 1;
    for (let a = 0; a < numAreas; a++) {
      const vkorg = a === 0 ? '1000' : '2000';
      rows.push([kunnr, vkorg, '10', '00', pick(paymentTerms), '01', pick(['THB','USD','EUR']), 'BKK', rndDate(new Date('2010-01-01'), new Date('2022-12-31')), ETL_RUN_ID, SOURCE_SYSTEM]);
    }
  }
  await batchInsert(c, 'raw_knvv',
    ['kunnr','vkorg','vtweg','spart','zterm','kdgrp','waers','bzirk','erdat','etl_run_id','source_system'], rows);
  console.log(`[seed] raw_knvv: ${rows.length}/${rows.length} rows ✓`);
}

async function seedLfa1(c: Client) {
  const rows: unknown[][] = [];
  for (let i = 1; i <= 300; i++) {
    const lifnr = padNum(i, 10);
    const isThai = Math.random() < 0.6;
    const name1 = isThai ? `บริษัท ${faker.company.name()} จำกัด`.slice(0, 35) : faker.company.name().slice(0, 35);
    rows.push([lifnr, name1, null, isThai ? 'กรุงเทพมหานคร' : faker.location.city(), '10' + padNum(Math.floor(Math.random() * 900), 3), isThai ? 'TH' : pick(['CN','JP','DE','US','SG']), faker.location.streetAddress().slice(0, 35), faker.phone.number().slice(0, 16), isThai ? 'T' : 'E', rndDate(new Date('2010-01-01'), new Date('2022-12-31')), 'ADMIN', ' ', faker.string.numeric(13), faker.string.numeric(13), ETL_RUN_ID, SOURCE_SYSTEM]);
    vendorNos.push(lifnr);
  }
  await batchInsert(c, 'raw_lfa1',
    ['lifnr','name1','name2','ort01','pstlz','land1','stras','telf1','spras','erdat','ernam','loevm','stcd1','stcd3','etl_run_id','source_system'], rows);
  console.log(`[seed] raw_lfa1: ${rows.length}/${rows.length} rows ✓`);
}

async function seedLfb1(c: Client) {
  const rows = vendorNos.map(lifnr => [lifnr, COMPANY_CODE, '2000000000', pick(paymentTerms), 'T', ' ', rndDate(new Date('2010-01-01'), new Date('2022-12-31')), ETL_RUN_ID, SOURCE_SYSTEM]);
  await batchInsert(c, 'raw_lfb1',
    ['lifnr','bukrs','akont','zterm','zwels','reprf','erdat','etl_run_id','source_system'], rows);
  console.log(`[seed] raw_lfb1: ${rows.length}/${rows.length} rows ✓`);
}

async function seedLfm1(c: Client) {
  const rows: unknown[][] = [];
  for (const lifnr of vendorNos) {
    const numOrgs = Math.random() < 0.2 ? 2 : 1;
    for (let o = 0; o < numOrgs; o++) {
      rows.push([lifnr, EKORG, pick(CURRENCIES.slice(0, 3)), pick(paymentTerms), 'EXW', 'Factory', ' ', rndDate(new Date('2010-01-01'), new Date('2022-12-31')), ETL_RUN_ID, SOURCE_SYSTEM]);
    }
  }
  await batchInsert(c, 'raw_lfm1',
    ['lifnr','ekorg','waers','zterm','inco1','inco2','webre','erdat','etl_run_id','source_system'], rows);
  console.log(`[seed] raw_lfm1: ${rows.length}/${rows.length} rows ✓`);
}

async function seedMara(c: Client) {
  const mtypes = ['ROH','ROH','HALB','FERT','FERT','FERT','HAWA'];
  const rows: unknown[][] = [];
  for (let i = 1; i <= 1500; i++) {
    const matnr = padNum(i, 18);
    const mtart = pick(mtypes);
    materialNos.push(matnr);
    rows.push([matnr, rndDate(new Date('2015-01-01'), new Date('2022-12-31')), 'ADMIN', mtart, 'MG' + padNum(Math.ceil(i / 100), 2), 'EA', '00', rndAmt(0.1, 50, 3), rndAmt(0.1, 45, 3), 'KG', ' ', ETL_RUN_ID, SOURCE_SYSTEM]);
  }
  await batchInsert(c, 'raw_mara',
    ['matnr','ersda','ernam','mtart','matkl','meins','spart','brgew','ntgew','gewei','loevm','etl_run_id','source_system'], rows);
  console.log(`[seed] raw_mara: ${rows.length}/${rows.length} rows ✓`);
}

async function seedMarc(c: Client) {
  const rows: unknown[][] = [];
  for (const matnr of materialNos) {
    for (const werks of PLANTS) {
      if (Math.random() < 0.15) continue; // บางวัสดุไม่มีในทุก plant
      rows.push([matnr, werks, 'MRP', pick(['E','F','X']), Math.floor(Math.random()*10+3), 2, Math.floor(Math.random()*30+7), rndAmt(0,100,3), rndAmt(100,500,3), '02', '001', rndDate(new Date('2015-01-01'), new Date('2022-12-31')), ETL_RUN_ID, SOURCE_SYSTEM]);
    }
  }
  await batchInsert(c, 'raw_marc',
    ['matnr','werks','dispo','beskz','dzeit','webaz','plifz','minbe','mabst','mtvfp','ekgrp','erdat','etl_run_id','source_system'], rows);
  console.log(`[seed] raw_marc: ${rows.length}/${rows.length} rows ✓`);
}

async function seedMbew(c: Client) {
  const rows: unknown[][] = [];
  for (const matnr of materialNos) {
    for (const werks of PLANTS) {
      if (Math.random() < 0.15) continue;
      const qty = rndAmt(0, 1000, 3);
      const price = rndAmt(100, 50000, 2);
      rows.push([matnr, werks, '', qty, qty * price, price, price, 1, 'S', 'THB', ETL_RUN_ID, SOURCE_SYSTEM]);
    }
  }
  await batchInsert(c, 'raw_mbew',
    ['matnr','bwkey','bwtar','lbkum','salk3','verpr','stprs','peinh','vprsv','waers','etl_run_id','source_system'], rows);
  console.log(`[seed] raw_mbew: ${rows.length}/${rows.length} rows ✓`);
}

async function seedBkpfBseg(c: Client) {
  const docTypes = ['SA','KR','KZ','DR','DZ','ZP','AB'];
  const bkpfRows: unknown[][] = [];
  const bsegRows: unknown[][] = [];

  for (let i = 1; i <= 5000; i++) {
    const belnr = sapDocNo(i + 1000000);
    const budat = rndDate(DATE_START, DATE_END);
    const gjahr = budat.getFullYear();
    const monat = budat.getMonth() + 1;
    const blart = pick(docTypes);
    const waers = Math.random() < 0.8 ? 'THB' : pick(['USD','EUR','JPY','CNY']);
    const kursf = waers === 'THB' ? 1.0 : FX_RATES[waers] * (1 + (Math.random()-0.5)*0.02);
    const isReversed = i <= 150; // 3% reversed
    bkpfRows.push([COMPANY_CODE, belnr, gjahr, blart, budat, budat, monat, budat, null, 'SYSTEM', 'FB01', `REF${belnr}`, '', waers, parseFloat(kursf.toFixed(5)), isReversed ? 'X' : ' ', isReversed ? sapDocNo(i + 2000000) : null, 'VBRK', belnr, ETL_RUN_ID, SOURCE_SYSTEM]);
    bkpfDocs.push({ bukrs: COMPANY_CODE, belnr, gjahr, budat, waers, kursf });

    // 2–4 บรรทัดต่อเอกสาร
    const numLines = Math.floor(Math.random() * 3) + 2;
    for (let li = 1; li <= numLines; li++) {
      const isAR = blart === 'DR' || blart === 'DZ';
      const isAP = blart === 'KR' || blart === 'KZ';
      const useUnmapped = Math.random() < 0.03;
      const hkont = useUnmapped ? pick(glUnmapped) : pick(glCashAccounts);
      const koart = isAR ? 'D' : isAP ? 'K' : 'S';
      const kunnr = isAR ? pick(customerNos) : null;
      const lifnr = isAP ? pick(vendorNos) : null;
      const shkzg = li % 2 === 0 ? 'S' : 'H';
      const dmbtr = rndAmt(1000, 5000000, 2);
      const wrbtr = parseFloat((dmbtr / kursf).toFixed(2));
      const zterm = pick(paymentTerms);
      const termDays = zterm === 'N00' ? 0 : parseInt(zterm.slice(1)) || 30;
      const zfbdt = budat;
      bsegRows.push([COMPANY_CODE, belnr, gjahr, li, '40', koart, ' ', shkzg, hkont, kunnr, lifnr, null, dmbtr, wrbtr, null, belnr, `Line ${li}`, zfbdt, zterm, 10, null, termDays, null, null, null, null, waers, ETL_RUN_ID, SOURCE_SYSTEM]);
      bsegLines.push({ bukrs: COMPANY_CODE, belnr, gjahr, buzei: li, koart, kunnr, lifnr, dmbtr, shkzg, hkont, zfbdt: budat, zbd3t: termDays, waers, wrbtr });
    }
  }

  await batchInsert(c, 'raw_bkpf',
    ['bukrs','belnr','gjahr','blart','bldat','budat','monat','cpudt','cputm','usnam','tcode','xblnr','bktxt','waers','kursf','bstat','stblg','awtyp','awkey','etl_run_id','source_system'], bkpfRows);
  await batchInsert(c, 'raw_bseg',
    ['bukrs','belnr','gjahr','buzei','bschl','koart','umskz','shkzg','hkont','kunnr','lifnr','matnr','dmbtr','wrbtr','pswbt','zuonr','sgtxt','zfbdt','zterm','zbd1t','zbd2t','zbd3t','augdt','augbl','gjahr_clear','hbkid','waers','etl_run_id','source_system'], bsegRows);
  console.log(`[seed] raw_bkpf: ${bkpfRows.length}/${bkpfRows.length} rows ✓`);
  console.log(`[seed] raw_bseg: ${bsegRows.length}/${bsegRows.length} rows ✓`);
}

async function seedBsidBsad(c: Client) {
  const arLines = bsegLines.filter(l => l.koart === 'D' && l.kunnr);
  const bsidRows: unknown[][] = [];
  const bsadRows: unknown[][] = [];
  let idCount = 0, adCount = 0;
  for (const ln of arLines) {
    const isOpen = Math.random() < 0.23; // ~23% open = ~1200 rows
    const isOverdue = isOpen && Math.random() < 0.17;
    const zfbdt = ln.zfbdt;
    const dueDate = addDays(zfbdt, ln.zbd3t);
    const baseRow = [COMPANY_CODE, ln.kunnr, ' ', ln.belnr, ln.gjahr, ln.belnr, ln.buzei, 'DR', zfbdt, zfbdt, zfbdt, ln.waers, ln.dmbtr, ln.wrbtr, ln.shkzg, '1100000000', isOverdue ? addDays(new Date(), -Math.floor(Math.random()*90)) : zfbdt, pick(paymentTerms), 10, null, ln.zbd3t, `AR item`, ln.belnr, '01'];
    if (isOpen && idCount < 1200) {
      bsidRows.push([...baseRow, ETL_RUN_ID, SOURCE_SYSTEM]);
      idCount++;
    } else if (adCount < 4000) {
      const augdt = addDays(zfbdt, Math.floor(Math.random() * ln.zbd3t + 1));
      bsadRows.push([COMPANY_CODE, ln.kunnr, augdt, ln.belnr, ln.gjahr, ln.belnr, ln.buzei, ' ', ln.belnr, 'DR', zfbdt, zfbdt, zfbdt, ln.waers, ln.dmbtr, ln.wrbtr, ln.shkzg, '1100000000', zfbdt, pick(paymentTerms), 10, null, ln.zbd3t, `AR cleared`, ln.belnr, '01', ETL_RUN_ID, SOURCE_SYSTEM]);
      adCount++;
    }
  }
  await batchInsert(c, 'raw_bsid',
    ['bukrs','kunnr','umskz','zuonr','gjahr','belnr','buzei','blart','bldat','budat','cpudt','waers','dmbtr','wrbtr','shkzg','hkont','zfbdt','zterm','zbd1t','zbd2t','zbd3t','sgtxt','xblnr','bschl','etl_run_id','source_system'], bsidRows);
  await batchInsert(c, 'raw_bsad',
    ['bukrs','kunnr','augdt','augbl','gjahr','belnr','buzei','umskz','zuonr','blart','bldat','budat','cpudt','waers','dmbtr','wrbtr','shkzg','hkont','zfbdt','zterm','zbd1t','zbd2t','zbd3t','sgtxt','xblnr','bschl','etl_run_id','source_system'], bsadRows);
  console.log(`[seed] raw_bsid: ${bsidRows.length}/${bsidRows.length} rows ✓`);
  console.log(`[seed] raw_bsad: ${bsadRows.length}/${bsadRows.length} rows ✓`);
}

async function seedBsikBsak(c: Client) {
  const apLines = bsegLines.filter(l => l.koart === 'K' && l.lifnr);
  const bsikRows: unknown[][] = [];
  const bsakRows: unknown[][] = [];
  let ikCount = 0, akCount = 0;
  for (const ln of apLines) {
    const isOpen = Math.random() < 0.19;
    const zfbdt = ln.zfbdt;
    if (isOpen && ikCount < 800) {
      bsikRows.push([COMPANY_CODE, ln.lifnr, ' ', ln.belnr, ln.gjahr, ln.belnr, ln.buzei, 'KR', zfbdt, zfbdt, zfbdt, ln.waers, ln.dmbtr, ln.wrbtr, ln.shkzg, '2000000000', zfbdt, pick(paymentTerms), 10, null, ln.zbd3t, 'AP item', ln.belnr, '31', ETL_RUN_ID, SOURCE_SYSTEM]);
      ikCount++;
    } else if (akCount < 3500) {
      const augdt = addDays(zfbdt, Math.floor(Math.random() * ln.zbd3t + 1));
      bsakRows.push([COMPANY_CODE, ln.lifnr, augdt, ln.belnr, ln.gjahr, ln.belnr, ln.buzei, ' ', ln.belnr, 'KR', zfbdt, zfbdt, zfbdt, ln.waers, ln.dmbtr, ln.wrbtr, ln.shkzg, '2000000000', zfbdt, pick(paymentTerms), 10, null, ln.zbd3t, 'AP cleared', ln.belnr, '31', ETL_RUN_ID, SOURCE_SYSTEM]);
      akCount++;
    }
  }
  await batchInsert(c, 'raw_bsik',
    ['bukrs','lifnr','umskz','zuonr','gjahr','belnr','buzei','blart','bldat','budat','cpudt','waers','dmbtr','wrbtr','shkzg','hkont','zfbdt','zterm','zbd1t','zbd2t','zbd3t','sgtxt','xblnr','bschl','etl_run_id','source_system'], bsikRows);
  await batchInsert(c, 'raw_bsak',
    ['bukrs','lifnr','augdt','augbl','gjahr','belnr','buzei','umskz','zuonr','blart','bldat','budat','cpudt','waers','dmbtr','wrbtr','shkzg','hkont','zfbdt','zterm','zbd1t','zbd2t','zbd3t','sgtxt','xblnr','bschl','etl_run_id','source_system'], bsakRows);
  console.log(`[seed] raw_bsik: ${bsikRows.length}/${bsikRows.length} rows ✓`);
  console.log(`[seed] raw_bsak: ${bsakRows.length}/${bsakRows.length} rows ✓`);
}

async function seedFebkoFebep(c: Client) {
  const banks = [{ hbkid: 'KTB01', hktid: 'CHK1' }, { hbkid: 'KBANK', hktid: 'CHK1' }];
  const febkoRows: unknown[][] = [];
  const febepRows: unknown[][] = [];
  for (let i = 1; i <= 300; i++) {
    const bank = pick(banks);
    const budat = rndDate(DATE_START, DATE_END);
    const kukey = `STMT${padNum(i, 9)}`;
    const numLines = Math.floor(Math.random() * 12) + 2;
    const openBal = rndAmt(1000000, 50000000, 2);
    const totalFlow = rndAmt(-5000000, 5000000, 2);
    febkoRows.push([kukey, COMPANY_CODE, bank.hbkid, bank.hktid, padNum(i, 10), budat, budat, openBal, openBal + totalFlow, 'THB', numLines, 0, ETL_RUN_ID, SOURCE_SYSTEM]);
    bankStmts.push({ kukey, budat });
    for (let li = 1; li <= numLines; li++) {
      const kwbtr = rndAmt(-2000000, 2000000, 2);
      const epbz = Math.random() < 0.85 ? 'P' : ' ';
      febepRows.push([kukey, li, budat, budat, kwbtr, 'THB', 'CREDIT', kwbtr > 0 ? 'รับชำระจากลูกค้า' : 'จ่ายให้เจ้าหนี้', `REF${i}${li}`, '', kwbtr > 0 ? '020' : '050', epbz === 'P' ? sapDocNo(i * 100 + li) : null, epbz === 'P' ? budat.getFullYear() : null, epbz, ETL_RUN_ID, SOURCE_SYSTEM]);
    }
  }
  await batchInsert(c, 'raw_febko',
    ['kukey','bukrs','hbkid','hktid','azein','azdat','budat','anfsl','endsl','waers','kanzl','num_unposted','etl_run_id','source_system'], febkoRows);
  await batchInsert(c, 'raw_febep',
    ['kukey','esnum','budat','valut','kwbtr','waers','vgext','sgtxt','kref1','kref2','bvort','nbbln','nbgjr','epbz','etl_run_id','source_system'], febepRows);
  console.log(`[seed] raw_febko: ${febkoRows.length}/${febkoRows.length} rows ✓`);
  console.log(`[seed] raw_febep: ${febepRows.length}/${febepRows.length} rows ✓`);
}

async function seedVbak(c: Client) {
  const rows: unknown[][] = [];
  for (let i = 1; i <= 2500; i++) {
    const vbeln = sapDocNo(i + 3000000);
    const erdat = rndDate(DATE_START, DATE_END);
    const kunnr = pick(customerNos);
    const isCancelled = i <= 125; // 5%
    const waerk = Math.random() < 0.8 ? 'THB' : pick(['USD', 'EUR']);
    rows.push([vbeln, erdat, 'SYSTEM', erdat, 'C', 'TA', null, pick(SALES_ORGS), '10', '00', kunnr, waerk, 'M', rndAmt(10000, 10000000, 2), `PO-${vbeln}`, isCancelled ? 'C' : ' ', isCancelled ? 'C' : ' ', isCancelled ? 'C' : ' ', isCancelled ? 'A' : ' ', ETL_RUN_ID, SOURCE_SYSTEM]);
    soHeaders.push({ vbeln, kunnr, waerk, erdat });
  }
  await batchInsert(c, 'raw_vbak',
    ['vbeln','erdat','ernam','audat','vbtyp','auart','augru','vkorg','vtweg','spart','kunnr','waerk','kurst','netwr','bstnk','gbstk','lfstk','fkstk','abstk','etl_run_id','source_system'], rows);
  console.log(`[seed] raw_vbak: ${rows.length}/${rows.length} rows ✓`);
}

async function seedVbap(c: Client) {
  const rows: unknown[][] = [];
  for (const so of soHeaders) {
    const numItems = Math.floor(Math.random() * 3) + 1;
    for (let p = 1; p <= numItems; p++) {
      const matnr = pick(materialNos);
      const werks = pick(PLANTS);
      const kwmeng = rndAmt(10, 5000, 3);
      const netpr = rndAmt(100, 100000, 2);
      const netwr = parseFloat((kwmeng * netpr).toFixed(2));
      rows.push([so.vbeln, p * 10, matnr, `สินค้า ${matnr.slice(-6)}`, 'TAN', werks, '0001', kwmeng, 'EA', netwr, netpr, 1, 'EA', kwmeng, 'EA', '1000', addDays(so.erdat, Math.floor(Math.random()*90+7)), null, ' ', ' ', ' ', ETL_RUN_ID, SOURCE_SYSTEM]);
      soItems.push({ vbeln: so.vbeln, posnr: p * 10, matnr, werks, kwmeng, netwr });
    }
  }
  await batchInsert(c, 'raw_vbap',
    ['vbeln','posnr','matnr','arktx','pstyv','werks','lgort','kwmeng','vrkme','netwr','netpr','kpein','kmein','zmeng','zieme','prctr','edatu','abgru','gbsta','lfgsa','fksaa','etl_run_id','source_system'], rows);
  console.log(`[seed] raw_vbap: ${rows.length}/${rows.length} rows ✓`);
}

async function seedVbep(c: Client) {
  const rows: unknown[][] = [];
  for (const item of soItems) {
    const numSched = Math.floor(Math.random() * 2) + 1;
    let remaining = item.kwmeng;
    for (let e = 1; e <= numSched; e++) {
      const qty = e === numSched ? remaining : parseFloat((remaining * (0.3 + Math.random() * 0.5)).toFixed(3));
      remaining -= qty;
      const edatu = addDays(new Date(), Math.floor(Math.random() * 180 - 30));
      rows.push([item.vbeln, item.posnr, e * 10, edatu, null, qty, 0, 'CP', null, ' ', '1', ETL_RUN_ID, SOURCE_SYSTEM]);
    }
  }
  await batchInsert(c, 'raw_vbep',
    ['vbeln','posnr','etenr','edatu','ezeit','wmeng','bmeng','ettyp','lifsp','cmpnt','prgrs','etl_run_id','source_system'], rows);
  console.log(`[seed] raw_vbep: ${rows.length}/${rows.length} rows ✓`);
}

async function seedVbkd(c: Client) {
  const rows: unknown[][] = [];
  for (const so of soHeaders) {
    rows.push([so.vbeln, 0, pick(paymentTerms), 'T', 'EXW', 'Bangkok', `PO-${so.vbeln}`, so.waerk, so.erdat, addDays(so.erdat, 30), ETL_RUN_ID, SOURCE_SYSTEM]);
  }
  for (const item of soItems) {
    if (Math.random() < 0.3) {
      rows.push([item.vbeln, item.posnr, pick(paymentTerms), 'T', 'CIF', 'Bangkok port', '', 'THB', new Date(), addDays(new Date(), 30), ETL_RUN_ID, SOURCE_SYSTEM]);
    }
  }
  await batchInsert(c, 'raw_vbkd',
    ['vbeln','posnr','zterm','zlsch','inco1','inco2','bstkd','waerk','prsdt','fkdat','etl_run_id','source_system'], rows);
  console.log(`[seed] raw_vbkd: ${rows.length}/${rows.length} rows ✓`);
}

async function seedVbrkVbrp(c: Client) {
  const vbrkRows: unknown[][] = [];
  const vbrpRows: unknown[][] = [];
  for (let i = 1; i <= 2000; i++) {
    const vbeln = sapDocNo(i + 9000000);
    const so = pick(soHeaders);
    const fkdat = rndDate(DATE_START, DATE_END);
    const netwr = rndAmt(10000, 5000000, 2);
    vbrkRows.push([vbeln, 'F2', 'L', 'M', so.waerk, 1.0, so.kunnr, so.kunnr, fkdat, fkdat, netwr, netwr * 0.07, pick(paymentTerms), 'T', 'C', ETL_RUN_ID, SOURCE_SYSTEM]);
    const numItems = Math.floor(Math.random() * 3) + 1;
    for (let p = 1; p <= numItems; p++) {
      const lineNetwr = rndAmt(1000, netwr / numItems, 2);
      vbrpRows.push([vbeln, p * 10, pick(materialNos), pick(PLANTS), rndAmt(1, 1000, 3), 'EA', lineNetwr, rndAmt(100, 10000, 2), lineNetwr * 0.07, so.vbeln, p * 10, '1000', '1000', so.vbeln, p * 10, ETL_RUN_ID, SOURCE_SYSTEM]);
    }
  }
  await batchInsert(c, 'raw_vbrk',
    ['vbeln','fkart','fktyp','vbtyp','waerk','kursrf','kunrg','kunag','fkdat','erdat','netwr','mwsbk','zterm','zlsch','rfbsk','etl_run_id','source_system'], vbrkRows);
  await batchInsert(c, 'raw_vbrp',
    ['vbeln','posnr','matnr','werks','fkimg','vrkme','netwr','netpr','mwsbp','vgbel','vgpos','prctr','kostl','aubel','aupos','etl_run_id','source_system'], vbrpRows);
  console.log(`[seed] raw_vbrk: ${vbrkRows.length}/${vbrkRows.length} rows ✓`);
  console.log(`[seed] raw_vbrp: ${vbrpRows.length}/${vbrpRows.length} rows ✓`);
}

async function seedEkko(c: Client) {
  const rows: unknown[][] = [];
  for (let i = 1; i <= 1500; i++) {
    const ebeln = sapDocNo(i + 4500000);
    const lifnr = pick(vendorNos);
    const bedat = rndDate(DATE_START, DATE_END);
    const waers = Math.random() < 0.7 ? 'THB' : pick(['USD','EUR','CNY']);
    rows.push([ebeln, COMPANY_CODE, 'F', 'NB', ' ', ' ', bedat, 'SYSTEM', bedat, lifnr, EKORG, '001', waers, waers === 'THB' ? 1.0 : FX_RATES[waers], pick(paymentTerms), 'EXW', 'Supplier Factory', 'X', '12345678', ETL_RUN_ID, SOURCE_SYSTEM]);
    poHeaders.push({ ebeln, lifnr, waers, bedat });
  }
  await batchInsert(c, 'raw_ekko',
    ['ebeln','bukrs','bstyp','bsart','loekz','statu','aedat','ernam','bedat','lifnr','ekorg','ekgrp','waers','wkurs','zterm','inco1','inco2','frgke','frgzu','etl_run_id','source_system'], rows);
  console.log(`[seed] raw_ekko: ${rows.length}/${rows.length} rows ✓`);
}

async function seedEkpoEket(c: Client) {
  const ekpoRows: unknown[][] = [];
  const eketRows: unknown[][] = [];
  for (const po of poHeaders) {
    const numItems = Math.floor(Math.random() * 3) + 1;
    for (let p = 1; p <= numItems; p++) {
      const matnr = pick(materialNos);
      const werks = pick(PLANTS);
      const menge = rndAmt(10, 5000, 3);
      const netpr = rndAmt(100, 50000, 2);
      const netwr = parseFloat((menge * netpr).toFixed(2));
      ekpoRows.push([po.ebeln, p * 10, matnr, `PO Item ${p}`, werks, '0001', menge, 'EA', 'EA', netpr, 1, netwr, addDays(po.bedat, 30), '5010000000', '1000', ' ', ' ', 'X', 'X', 'L', ETL_RUN_ID, SOURCE_SYSTEM]);
      poItems.push({ ebeln: po.ebeln, ebelp: p * 10, matnr, werks, menge, netwr });
      // Schedule lines
      eketRows.push([po.ebeln, p * 10, 1, addDays(po.bedat, Math.floor(Math.random()*60+7)), addDays(po.bedat, 60), menge, 0, menge, 0, ETL_RUN_ID, SOURCE_SYSTEM]);
    }
  }
  await batchInsert(c, 'raw_ekpo',
    ['ebeln','ebelp','matnr','txz01','werks','lgort','menge','meins','bprme','netpr','peinh','netwr','eindt','sakto','kostl','loekz','elikz','repos','webre','pstyp','etl_run_id','source_system'], ekpoRows);
  await batchInsert(c, 'raw_eket',
    ['ebeln','ebelp','etenr','eindt','slfdt','menge','wemng','remng','ammng','etl_run_id','source_system'], eketRows);
  console.log(`[seed] raw_ekpo: ${ekpoRows.length}/${ekpoRows.length} rows ✓`);
  console.log(`[seed] raw_eket: ${eketRows.length}/${eketRows.length} rows ✓`);
}

async function seedEinaEine(c: Client) {
  const einaRows: unknown[][] = [];
  const eineRows: unknown[][] = [];
  for (let i = 1; i <= 800; i++) {
    const infnr = padNum(i, 10);
    const matnr = pick(materialNos);
    const lifnr = pick(vendorNos);
    einaRows.push([infnr, matnr, lifnr, ' ', EKORG, 'TH', rndDate(new Date('2015-01-01'), new Date('2022-12-31')), ETL_RUN_ID, SOURCE_SYSTEM]);
    eineRows.push([infnr, EKORG, '0', '', rndAmt(100, 50000, 2), 1, 'EA', Math.floor(Math.random() * 30 + 7), pick(paymentTerms), 'EXW', 'Factory', 'THB', rndDate(new Date('2020-01-01'), new Date('2024-12-31')), ETL_RUN_ID, SOURCE_SYSTEM]);
  }
  await batchInsert(c, 'raw_eina',
    ['infnr','matnr','lifnr','loekz','ekorg_default','urzla','erdat','etl_run_id','source_system'], einaRows);
  await batchInsert(c, 'raw_eine',
    ['infnr','ekorg','esokz','werks','netpr','peinh','bprme','aplfz','zterm','inco1','inco2','waers','aedat','etl_run_id','source_system'], eineRows);
  console.log(`[seed] raw_eina: ${einaRows.length}/${einaRows.length} rows ✓`);
  console.log(`[seed] raw_eine: ${eineRows.length}/${eineRows.length} rows ✓`);
}

async function seedAufkAfko(c: Client) {
  const aufkRows: unknown[][] = [];
  const afkoRows: unknown[][] = [];
  for (let i = 1; i <= 1500; i++) {
    const aufnr = padNum(i, 12);
    const matnr = pick(materialNos.filter((_,i) => i < 500)); // FG/HALB only
    const werks = pick(PLANTS);
    const erdat = rndDate(DATE_START, DATE_END);
    aufkRows.push([aufnr, 'PP01', 10, COMPANY_CODE, werks, '1000', erdat, 'SYSTEM', erdat, `Production Order ${i}`, 'REL', ETL_RUN_ID, SOURCE_SYSTEM]);
    const start = erdat;
    const finish = addDays(erdat, Math.floor(Math.random()*14+3));
    const gamng = rndAmt(10, 1000, 3);
    afkoRows.push([aufnr, matnr, werks, start, finish, start, finish, gamng, 'EA', rndAmt(0, gamng, 3), null, null, ETL_RUN_ID, SOURCE_SYSTEM]);
    prodOrders.push({ aufnr, matnr, werks });
  }
  await batchInsert(c, 'raw_aufk',
    ['aufnr','auart','autyp','bukrs','werks','kostv','erdat','ernam','aedat','ktext','sysstat','etl_run_id','source_system'], aufkRows);
  await batchInsert(c, 'raw_afko',
    ['aufnr','matnr','werks','gstrp','gltrp','gstri','gltri','gamng','gmein','igmng','plnum','aufpl','etl_run_id','source_system'], afkoRows);
  console.log(`[seed] raw_aufk: ${aufkRows.length}/${aufkRows.length} rows ✓`);
  console.log(`[seed] raw_afko: ${afkoRows.length}/${afkoRows.length} rows ✓`);
}

async function seedPlaf(c: Client) {
  const rows: unknown[][] = [];
  for (let i = 1; i <= 2000; i++) {
    const matnr = pick(materialNos);
    const werks = pick(PLANTS);
    const start = addDays(new Date(), Math.floor(Math.random()*180));
    rows.push([padNum(i, 10), matnr, werks, 'PE', start, addDays(start, 10), rndAmt(10, 1000, 3), 'EA', ' ', 'P', 'F', '', Math.random() < 0.3 ? padNum(Math.ceil(i/3), 12) : null, new Date(), ETL_RUN_ID, SOURCE_SYSTEM]);
  }
  await batchInsert(c, 'raw_plaf',
    ['plnum','matnr','plwrk','pltyp','psttr','pedtr','gsmng','meins','umkzv','plart','beskz','sobsl','aufnr','erdat','etl_run_id','source_system'], rows);
  console.log(`[seed] raw_plaf: ${rows.length}/${rows.length} rows ✓`);
}

async function seedMdtb(c: Client) {
  const elements = ['BB','BE','VB','PA','GE'];
  const rows: unknown[][] = [];
  for (let i = 0; i < 8000; i++) {
    const matnr = pick(materialNos);
    const werks = pick(PLANTS);
    const dat00 = addDays(new Date(), Math.floor(Math.random()*180 - 30));
    rows.push([matnr, werks, null, 'PE', pick(elements), dat00, null, rndAmt(0, 5000, 3), rndAmt(0, 5000, 3), rndAmt(-1000, 10000, 3), 'F', ' ', ETL_RUN_ID, SOURCE_SYSTEM]);
  }
  await batchInsert(c, 'raw_mdtb',
    ['matnr','werks','plnum','pltyp','delkz','dat00','dat01','mng01','mng02','mng03','beskz','wagru','etl_run_id','source_system'], rows);
  console.log(`[seed] raw_mdtb: ${rows.length}/${rows.length} rows ✓`);
}

async function seedResb(c: Client) {
  const rows: unknown[][] = [];
  let n = 1;
  for (const ord of prodOrders.slice(0, 1000)) {
    const numComps = Math.floor(Math.random() * 5) + 1;
    for (let p = 1; p <= numComps; p++) {
      rows.push([n++, p, 'L', 'KL', pick(materialNos), ord.werks, addDays(new Date(), Math.floor(Math.random()*60)), rndAmt(1, 1000, 3), 0, 'EA', ord.aufnr, ' ', ' ', ETL_RUN_ID, SOURCE_SYSTEM]);
    }
  }
  await batchInsert(c, 'raw_resb',
    ['rsnum','rspos','rsart','bdart','matnr','werks','bdter','bdmng','enmng','meins','aufnr','kzear','xloek','etl_run_id','source_system'], rows);
  console.log(`[seed] raw_resb: ${rows.length}/${rows.length} rows ✓`);
}

async function seedBpjaCosp(c: Client) {
  const bpjaRows: unknown[][] = [];
  const cospRows: unknown[][] = [];
  const costCenters = ['CC001','CC002','CC003','CC004','CC005'];
  const kstars = ['431000','432000','433000','440000','450000','460000','470000','480000'];
  for (let i = 0; i < 2000; i++) {
    const objnr = `KS${COMPANY_CODE}${pick(costCenters)}`;
    const gjahr = pick([2024, 2025]);
    const kstar = pick(kstars);
    const monthlyBudget = rndAmt(100000, 2000000, 2);
    const months = Array.from({length:12}, () => monthlyBudget * (0.8 + Math.random()*0.4));
    bpjaRows.push([KOKRS, objnr, gjahr, '0', '01', 'KST', null, kstar, 'THB', months.reduce((a,b)=>a+b,0), ...months, 0,0,0,0, ETL_RUN_ID, SOURCE_SYSTEM]);
    // Actuals — 10% budget overrun
    const factor = Math.random() < 0.1 ? (1.1 + Math.random()*0.3) : (0.7 + Math.random()*0.3);
    const actMonths = months.map(m => parseFloat((m * factor).toFixed(2)));
    cospRows.push([KOKRS, objnr, gjahr, '04', '0', kstar, 'RKL', null, objnr, 'THB', ...actMonths.slice(0,12), ...Array(12).fill(0), ETL_RUN_ID, SOURCE_SYSTEM]);
  }
  await batchInsert(c, 'raw_bpja',
    ['kokrs','objnr','gjahr','versn','wrttp','ktosl','vrgng','kstar','twaer','wtjhr','wtg001','wtg002','wtg003','wtg004','wtg005','wtg006','wtg007','wtg008','wtg009','wtg010','wtg011','wtg012','wtg013','wtg014','wtg015','wtg016','etl_run_id','source_system'], bpjaRows);
  await batchInsert(c, 'raw_cosp',
    ['kokrs','objnr','gjahr','wrttp','versn','kstar','hrkft','vrgng','parob','twaer','wkg001','wkg002','wkg003','wkg004','wkg005','wkg006','wkg007','wkg008','wkg009','wkg010','wkg011','wkg012','meg001','meg002','meg003','meg004','meg005','meg006','meg007','meg008','meg009','meg010','meg011','meg012','etl_run_id','source_system'], cospRows.slice(0,2000));
  console.log(`[seed] raw_bpja: ${bpjaRows.length}/${bpjaRows.length} rows ✓`);
  console.log(`[seed] raw_cosp: ${cospRows.length}/${cospRows.length} rows ✓`);
}

async function seedVttkVfkk(c: Client) {
  const vttkRows: unknown[][] = [];
  const vfkkRows: unknown[][] = [];
  for (let i = 1; i <= 800; i++) {
    const tknum = sapDocNo(i + 7000000);
    const erdat = rndDate(DATE_START, DATE_END);
    vttkRows.push([tknum, 'LAND', erdat, 'SYSTEM', '01', 'RT01', '1000', '1', erdat, erdat, erdat, addDays(erdat,1), addDays(erdat,2), ETL_RUN_ID, SOURCE_SYSTEM]);
    shipments.push({ tknum, erdat });
    vfkkRows.push([tknum, 1, tknum, erdat, pick(vendorNos), rndAmt(5000, 200000, 2), rndAmt(350, 14000, 2), 'THB', ETL_RUN_ID, SOURCE_SYSTEM]);
  }
  await batchInsert(c, 'raw_vttk',
    ['tknum','shtyp','erdat','ernam','vsart','route','tplst','sttrg','dtmeg','dtmen','dtdcl','dtdce','dtcom','etl_run_id','source_system'], vttkRows);
  await batchInsert(c, 'raw_vfkk',
    ['frbnr','frpos','tknum','erdat','lifnr','netwr','mwsbk','waers','etl_run_id','source_system'], vfkkRows);
  console.log(`[seed] raw_vttk: ${vttkRows.length}/${vttkRows.length} rows ✓`);
  console.log(`[seed] raw_vfkk: ${vfkkRows.length}/${vfkkRows.length} rows ✓`);
}

async function seedKekoKeph(c: Client) {
  const kekoRows: unknown[][] = [];
  const kephRows: unknown[][] = [];
  for (let i = 1; i <= 1200; i++) {
    kekoRows.push([i, pick(materialNos), pick(PLANTS), 'ZB', new Date(), new Date(), new Date().getFullYear(), new Date(), 'THB', 'FR', ETL_RUN_ID, SOURCE_SYSTEM]);
    costEstimates.push({ kalnr: i });
    const numItems = Math.floor(Math.random() * 5) + 1;
    for (let li = 1; li <= numItems; li++) {
      const total = rndAmt(1000, 500000, 2);
      kephRows.push([i, 1, li, 'PX', total * 0.3, total, rndAmt(10, 1000, 3), total * 0.5, total * 0.3, total * 0.2, 1, ETL_RUN_ID, SOURCE_SYSTEM]);
    }
  }
  await batchInsert(c, 'raw_keko',
    ['kalnr','matnr','bwkey','kalka','kalkd','adatu','bdatj','prsdt','waers','statu','etl_run_id','source_system'], kekoRows);
  await batchInsert(c, 'raw_keph',
    ['kalnr','tvers','lfdnr','bwvar','gespr','gepre','gestl','wertn','wertv','wertf','peinh','etl_run_id','source_system'], kephRows);
  console.log(`[seed] raw_keko: ${kekoRows.length}/${kekoRows.length} rows ✓`);
  console.log(`[seed] raw_keph: ${kephRows.length}/${kephRows.length} rows ✓`);
}

async function seedMapTables(c: Client) {
  // map_gl_cashflow_category
  const glMapRows = GL_PLAN.filter(g => g.cfGroup).map(g => [KTOPL, g.saknr, g.cfGroup, g.cfCat, g.cfCat, g.dir, 'CFO', new Date(), true, new Date(), new Date()]);
  await batchInsert(c, 'map_gl_cashflow_category',
    ['ktopl','saknr','cf_group','cf_category','cf_subcategory','direction','approved_by','approved_at','active','created_at','updated_at'], glMapRows);

  // map_cf_group
  await batchInsert(c, 'map_cf_group',
    ['cf_group','cf_group_name_en','cf_group_name_th','display_order','color_hex'],
    [['OPERATING','Operating Activities','กระแสเงินสดจากกิจกรรมดำเนินงาน',1,'#2196F3'],['INVESTING','Investing Activities','กระแสเงินสดจากกิจกรรมลงทุน',2,'#4CAF50'],['FINANCING','Financing Activities','กระแสเงินสดจากกิจกรรมจัดหาเงิน',3,'#FF9800']]);

  // map_payment_term_rule
  const ptRows = [['N00','ชำระทันที',0,0,0,0,0,true],['N14','Net 14 วัน',14,0,0,0,0,true],['N30','Net 30 วัน',30,0,0,0,0,true],['N45','Net 45 วัน',45,0,0,0,0,true],['N60','Net 60 วัน',60,0,0,0,0,true],['N90','Net 90 วัน',90,0,0,0,0,true],['D10','2/10 Net 30',30,10,2.0,0,0,true],['D30','1.5/30 Net 60',60,30,1.5,0,0,true]];
  await batchInsert(c, 'map_payment_term_rule',
    ['zterm','description_th','net_days','discount1_days','discount1_pct','discount2_days','discount2_pct','active'], ptRows);

  // map_company_config
  await batchInsert(c, 'map_company_config',
    ['bukrs','display_name','functional_currency','reporting_currency','min_cash_buffer','credit_facility_limit','fiscal_year_start_month'],
    [['1000','บริษัท ABC จำกัด','THB','THB',50000000,500000000,1]]);

  console.log(`[seed] map_*: seeded ✓`);
}

async function seedCfScenario(c: Client) {
  await batchInsert(c, 'cf_cashflow_scenario',
    ['scenario_code','scenario_name','description','adjustment_factor','is_default'],
    [['BASE','กรณีฐาน','ประมาณการแบบฐาน ใช้ตัวเลขจริงจาก SO/PO/AR/AP',1.0000,true],['OPTIMISTIC','กรณีดีที่สุด','ปรับขึ้น 10% จากกรณีฐาน',1.1000,false],['PESSIMISTIC','กรณีแย่ที่สุด','ปรับลง 15% จากกรณีฐาน',0.8500,false]]);
  console.log('[seed] cf_cashflow_scenario: 3/3 rows ✓');
}

async function seedCfActual(c: Client) {
  // สร้าง cf_cashflow_actual จาก bseg lines ที่ map กับ GL
  const glMap: Record<string, { cfGroup: string; cfCat: string; dir: string }> = {};
  for (const g of GL_PLAN) {
    if (g.cfGroup) glMap[g.saknr] = { cfGroup: g.cfGroup, cfCat: g.cfCat, dir: g.dir };
  }
  const rows: unknown[][] = [];
  for (const ln of bsegLines) {
    const mapped = glMap[ln.hkont];
    if (!mapped) continue;
    const ym = fmtDate(ln.zfbdt).slice(0, 7);
    const partnerType = ln.koart === 'D' ? 'C' : ln.koart === 'K' ? 'V' : 'O';
    const partnerNo = ln.kunnr || ln.lifnr || '';
    rows.push([COMPANY_CODE, ln.zfbdt.getFullYear(), ln.zfbdt.getMonth()+1, ln.zfbdt, ym, 'BKPF', ln.belnr, ln.gjahr, ln.buzei, ln.hkont, mapped.cfGroup, mapped.cfCat, mapped.dir, partnerType, partnerNo, '', ln.dmbtr, ln.wrbtr, 'THB', ln.waers, 1.0, '1000', '1000', `CF from ${ln.belnr}`, new Date()]);
  }
  await batchInsert(c, 'cf_cashflow_actual',
    ['company_code','fiscal_year','fiscal_period','cashflow_date','cashflow_year_month','source_doc_type','source_doc_no','source_doc_year','source_doc_line','gl_account','cf_group','cf_category','direction','partner_type','partner_no','partner_name','amount_local','amount_doc','currency_local','currency_doc','exchange_rate','cost_center','profit_center','text','created_at'], rows);
  console.log(`[seed] cf_cashflow_actual: ${rows.length}/${rows.length} rows ✓`);
}

async function seedCfForecast(c: Client) {
  const rows: unknown[][] = [];
  // จาก Open AR (BSID-like) — รายรับในอนาคต
  let n = 0;
  for (const ln of bsegLines.filter(l => l.koart === 'D').slice(0, 2000)) {
    const forecastDate = addDays(ln.zfbdt, ln.zbd3t);
    if (forecastDate <= new Date()) continue;
    const ym = fmtDate(forecastDate).slice(0, 7);
    rows.push([COMPANY_CODE, forecastDate, ym, 'OPEN_AR', ln.belnr, ln.buzei, 'HIGH', 'BASE', 'OPERATING', 'Customer Collections', 'INFLOW', 'C', ln.kunnr || '', '', ln.dmbtr, 'THB', `AR due ${fmtDate(forecastDate)}`, false, null, new Date()]);
    n++;
  }
  // จาก Open AP — รายจ่ายในอนาคต
  for (const ln of bsegLines.filter(l => l.koart === 'K').slice(0, 1500)) {
    const forecastDate = addDays(ln.zfbdt, ln.zbd3t);
    if (forecastDate <= new Date()) continue;
    const ym = fmtDate(forecastDate).slice(0, 7);
    rows.push([COMPANY_CODE, forecastDate, ym, 'OPEN_AP', ln.belnr, ln.buzei, 'HIGH', 'BASE', 'OPERATING', 'Vendor Payments', 'OUTFLOW', 'V', ln.lifnr || '', '', ln.dmbtr, 'THB', `AP due ${fmtDate(forecastDate)}`, false, null, new Date()]);
  }
  // จาก SO Schedule lines (VBEP) — รายรับจาก SO ในอนาคต
  for (let i = 0; i < Math.min(soItems.length, 1000); i++) {
    const forecastDate = addDays(new Date(), Math.floor(Math.random()*180+1));
    if (forecastDate > DATE_END) continue;
    const ym = fmtDate(forecastDate).slice(0,7);
    rows.push([COMPANY_CODE, forecastDate, ym, 'SO', soItems[i].vbeln, soItems[i].posnr, 'MEDIUM', 'BASE', 'OPERATING', 'Customer Collections', 'INFLOW', 'C', '', '', soItems[i].netwr, 'THB', `SO forecast ${soItems[i].vbeln}`, false, null, new Date()]);
  }
  // จาก PO Schedule lines (EKET) — รายจ่ายจาก PO ในอนาคต
  for (let i = 0; i < Math.min(poItems.length, 1000); i++) {
    const forecastDate = addDays(new Date(), Math.floor(Math.random()*90+1));
    if (forecastDate > DATE_END) continue;
    const ym = fmtDate(forecastDate).slice(0,7);
    rows.push([COMPANY_CODE, forecastDate, ym, 'PO', poItems[i].ebeln, poItems[i].ebelp, 'MEDIUM', 'BASE', 'OPERATING', 'Vendor Payments', 'OUTFLOW', 'V', '', '', poItems[i].netwr, 'THB', `PO forecast ${poItems[i].ebeln}`, false, null, new Date()]);
  }
  await batchInsert(c, 'cf_cashflow_forecast',
    ['company_code','forecast_date','forecast_year_month','source_type','source_doc_no','source_doc_line','confidence','scenario_code','cf_group','cf_category','direction','partner_type','partner_no','partner_name','amount_local','currency_local','text','is_overridden','override_id','created_at'], rows.slice(0, 5000));
  console.log(`[seed] cf_cashflow_forecast: ${Math.min(rows.length,5000)}/${Math.min(rows.length,5000)} rows ✓`);
}

async function seedAudTables(c: Client) {
  // aud_etl_run_log
  await batchInsert(c, 'aud_etl_run_log',
    ['run_id','source_table','target_table','run_type','run_started_at','run_ended_at','rows_extracted','rows_loaded','rows_rejected','status','error_message','from_date','to_date'],
    [[ETL_RUN_ID,'SAP_ECC','raw_*','FULL',new Date(Date.now()-300000),new Date(),100000,100000,0,'SUCCESS',null,DATE_START,DATE_END]]);

  // aud_unmapped_gl_log — บัญชีที่จงใจไม่ได้ Map
  const unmappedRows = glUnmapped.map(gl => [gl, COMPANY_CODE, DATE_START, new Date(), Math.floor(Math.random()*100+10), rndAmt(10000, 5000000, 2), false, null, null]);
  await batchInsert(c, 'aud_unmapped_gl_log',
    ['gl_account','company_code','first_seen','last_seen','occurrence_count','total_amount','resolved','resolved_at','resolved_by'], unmappedRows);

  console.log('[seed] aud_*: seeded ✓');
}

async function seedRptTables(c: Client) {
  // rpt_dashboard_summary — 30 วันล่าสุด
  const dsRows: unknown[][] = [];
  for (let i = 29; i >= 0; i--) {
    const d = addDays(new Date(), -i);
    dsRows.push([fmtDate(d), rndAmt(50000000,200000000,2), rndAmt(50000000,200000000,2), rndAmt(500000000,2000000000,2), rndAmt(300000000,1500000000,2), rndAmt(20000000,80000000,2), fmtDate(addDays(new Date(),60)).slice(0,7), rndAmt(100000000,500000000,2), rndAmt(80000000,400000000,2), rndAmt(30,60,1), rndAmt(45,90,1), rndAmt(20,45,1), new Date()]);
  }
  await batchInsert(c, 'rpt_dashboard_summary',
    ['summary_date','opening_balance','closing_balance_forecast','total_inflow_12m','total_outflow_12m','min_balance_12m','min_balance_month','ar_total','ap_total','dso','dpo','dio','refreshed_at'], dsRows);

  // rpt_monthly_matrix
  const mmRows: unknown[][] = [];
  const scenarios = ['BASE','OPTIMISTIC','PESSIMISTIC'];
  for (let m = 0; m < 18; m++) {
    const d = new Date(DATE_START); d.setMonth(d.getMonth()+m);
    const ym = d.toISOString().slice(0,7);
    for (const grp of CF_GROUPS) {
      for (const sc of scenarios) {
        const actual = rndAmt(10000000, 500000000, 2);
        const budget = actual * (0.9 + Math.random() * 0.2);
        const forecast = actual * (sc === 'OPTIMISTIC' ? 1.1 : sc === 'PESSIMISTIC' ? 0.85 : 1.0);
        mmRows.push([ym, grp, grp === 'OPERATING' ? 'Customer Collections' : grp === 'INVESTING' ? 'Asset Purchase' : 'Loan Repayment', 'INFLOW', actual, forecast, budget, actual-budget, sc, new Date()]);
      }
    }
  }
  await batchInsert(c, 'rpt_monthly_matrix',
    ['period_year_month','cf_group','cf_category','direction','actual_amount','forecast_amount','budget_amount','variance_amount','scenario_code','refreshed_at'], mmRows);

  // rpt_liquidity_kpi
  const kpiRows: unknown[][] = [];
  const kpis = ['CASH_RATIO','CURRENT_RATIO','DSO','DPO','NET_CASH_FLOW'];
  for (let i = 29; i >= 0; i--) {
    const d = fmtDate(addDays(new Date(), -i));
    for (const kpi of kpis) {
      const val = kpi === 'DSO' ? rndAmt(30,60,1) : kpi === 'DPO' ? rndAmt(45,90,1) : rndAmt(0.5, 2.5, 2);
      const warn = kpi === 'DSO' ? 60 : kpi === 'DPO' ? 90 : 0.8;
      const crit = kpi === 'DSO' ? 90 : kpi === 'DPO' ? 120 : 0.5;
      const status = val > warn ? (val > crit ? 'CRITICAL' : 'WARNING') : 'OK';
      kpiRows.push([d, kpi, val, warn, crit, status, new Date()]);
    }
  }
  await batchInsert(c, 'rpt_liquidity_kpi',
    ['kpi_date','kpi_code','kpi_value','threshold_warning','threshold_critical','status','refreshed_at'], kpiRows);

  // rpt_waterfall_data
  const wfRows = [['BASE',1,'ยอดเงินสดต้นงวด',rndAmt(100000000,200000000,2),'START',new Date()],['BASE',2,'รายรับจากลูกค้า',rndAmt(50000000,200000000,2),'INFLOW',new Date()],['BASE',3,'จ่ายเจ้าหนี้',-rndAmt(30000000,150000000,2),'OUTFLOW',new Date()],['BASE',4,'เงินเดือน',-rndAmt(5000000,20000000,2),'OUTFLOW',new Date()],['BASE',5,'ค่าใช้จ่ายอื่น',-rndAmt(2000000,10000000,2),'OUTFLOW',new Date()],['BASE',6,'ยอดเงินสดปลายงวด',rndAmt(80000000,180000000,2),'END',new Date()]];
  await batchInsert(c, 'rpt_waterfall_data',
    ['scenario_code','step_order','step_label','step_value','step_type','refreshed_at'], wfRows);

  console.log('[seed] rpt_*: seeded ✓');
}

// ===== Main =====
async function main() {
  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) throw new Error('DATABASE_URL not set in .env');
  const client = new Client({ connectionString: dbUrl });
  await client.connect();
  console.log('[seed] เชื่อมต่อฐานข้อมูลสำเร็จ');
  console.log(`[seed] ETL Run ID: ${ETL_RUN_ID}`);
  try {
    await seedT001(client);
    await seedT052(client);
    await seedTcurr(client);
    await seedSka1Skat(client);
    await seedKna1(client);
    await seedKnb1(client);
    await seedKnvv(client);
    await seedLfa1(client);
    await seedLfb1(client);
    await seedLfm1(client);
    await seedMara(client);
    await seedMarc(client);
    await seedMbew(client);
    await seedBkpfBseg(client);
    await seedBsidBsad(client);
    await seedBsikBsak(client);
    await seedFebkoFebep(client);
    await seedVbak(client);
    await seedVbap(client);
    await seedVbep(client);
    await seedVbkd(client);
    await seedVbrkVbrp(client);
    await seedEkko(client);
    await seedEkpoEket(client);
    await seedEinaEine(client);
    await seedAufkAfko(client);
    await seedPlaf(client);
    await seedMdtb(client);
    await seedResb(client);
    await seedBpjaCosp(client);
    await seedVttkVfkk(client);
    await seedKekoKeph(client);
    await seedMapTables(client);
    await seedCfScenario(client);
    await seedCfActual(client);
    await seedCfForecast(client);
    await seedAudTables(client);
    await seedRptTables(client);
    console.log('\n✅ Seed สำเร็จทุกตาราง!');
  } finally {
    await client.end();
  }
}

main().catch(err => { console.error('[seed] ERROR:', err); process.exit(1); });
