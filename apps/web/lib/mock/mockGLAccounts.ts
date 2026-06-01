// Mock GL Accounts for ABC Compressor Manufacturing Co., Ltd.
// 10 from spec + 10 additional covering AR, inventory, CAPEX, depreciation, interest

export type GLAccountType = 'Asset' | 'Liability' | 'Equity' | 'Revenue' | 'Expense';
export type CashflowCategory = 'Operating' | 'Investing' | 'Financing' | 'None';

export type GLAccount = {
  glAccount: string;
  description: string;
  descriptionThai?: string;
  accountType: GLAccountType;
  cashflowCategory: CashflowCategory;
  normalBalance: 'Debit' | 'Credit';
};

export const GL_ACCOUNTS: GLAccount[] = [
  // ── Spec accounts (10) ───────────────────────────────────────────────────
  {
    glAccount: '1100000',
    description: 'Cash at Bank — Bangkok Bank',
    descriptionThai: 'เงินฝากธนาคาร — กรุงเทพ',
    accountType: 'Asset',
    cashflowCategory: 'None',
    normalBalance: 'Debit',
  },
  {
    glAccount: '1100001',
    description: 'Cash at Bank — Kasikorn Bank',
    descriptionThai: 'เงินฝากธนาคาร — กสิกรไทย',
    accountType: 'Asset',
    cashflowCategory: 'None',
    normalBalance: 'Debit',
  },
  {
    glAccount: '1100002',
    description: 'Petty Cash',
    descriptionThai: 'เงินสดย่อย',
    accountType: 'Asset',
    cashflowCategory: 'None',
    normalBalance: 'Debit',
  },
  {
    glAccount: '2100000',
    description: 'Accounts Payable — Domestic',
    descriptionThai: 'เจ้าหนี้การค้า — ในประเทศ',
    accountType: 'Liability',
    cashflowCategory: 'Operating',
    normalBalance: 'Credit',
  },
  {
    glAccount: '2100001',
    description: 'Accounts Payable — Foreign',
    descriptionThai: 'เจ้าหนี้การค้า — ต่างประเทศ',
    accountType: 'Liability',
    cashflowCategory: 'Operating',
    normalBalance: 'Credit',
  },
  {
    glAccount: '2200000',
    description: 'Short-Term Bank Loans',
    descriptionThai: 'เงินกู้ยืมระยะสั้น',
    accountType: 'Liability',
    cashflowCategory: 'Financing',
    normalBalance: 'Credit',
  },
  {
    glAccount: '5100000',
    description: 'Raw Material — Steel',
    descriptionThai: 'วัตถุดิบ — เหล็ก',
    accountType: 'Expense',
    cashflowCategory: 'Operating',
    normalBalance: 'Debit',
  },
  {
    glAccount: '5200000',
    description: 'Direct Labor Cost',
    descriptionThai: 'ต้นทุนแรงงานตรง',
    accountType: 'Expense',
    cashflowCategory: 'Operating',
    normalBalance: 'Debit',
  },
  {
    glAccount: '6100000',
    description: 'Selling & Distribution Expenses',
    descriptionThai: 'ค่าใช้จ่ายในการขายและจัดจำหน่าย',
    accountType: 'Expense',
    cashflowCategory: 'Operating',
    normalBalance: 'Debit',
  },
  {
    glAccount: '7100000',
    description: 'Administrative Expenses',
    descriptionThai: 'ค่าใช้จ่ายในการบริหาร',
    accountType: 'Expense',
    cashflowCategory: 'Operating',
    normalBalance: 'Debit',
  },
  // ── Additional accounts (10) ─────────────────────────────────────────────
  {
    glAccount: '1311000',
    description: 'Accounts Receivable — Domestic Customers',
    descriptionThai: 'ลูกหนี้การค้า — ในประเทศ',
    accountType: 'Asset',
    cashflowCategory: 'Operating',
    normalBalance: 'Debit',
  },
  {
    glAccount: '1311001',
    description: 'Accounts Receivable — Export Customers',
    descriptionThai: 'ลูกหนี้การค้า — ส่งออก',
    accountType: 'Asset',
    cashflowCategory: 'Operating',
    normalBalance: 'Debit',
  },
  {
    glAccount: '1500000',
    description: 'Finished Goods Inventory',
    descriptionThai: 'สินค้าสำเร็จรูปคงคลัง',
    accountType: 'Asset',
    cashflowCategory: 'Operating',
    normalBalance: 'Debit',
  },
  {
    glAccount: '1510000',
    description: 'Raw Material Inventory',
    descriptionThai: 'วัตถุดิบคงคลัง',
    accountType: 'Asset',
    cashflowCategory: 'Operating',
    normalBalance: 'Debit',
  },
  {
    glAccount: '4100000',
    description: 'Property, Plant & Equipment — Machinery',
    descriptionThai: 'ที่ดิน อาคาร และอุปกรณ์ — เครื่องจักร',
    accountType: 'Asset',
    cashflowCategory: 'Investing',
    normalBalance: 'Debit',
  },
  {
    glAccount: '4200000',
    description: 'Capital Work In Progress',
    descriptionThai: 'งานระหว่างก่อสร้าง',
    accountType: 'Asset',
    cashflowCategory: 'Investing',
    normalBalance: 'Debit',
  },
  {
    glAccount: '6500000',
    description: 'Depreciation — Machinery & Equipment',
    descriptionThai: 'ค่าเสื่อมราคา — เครื่องจักรและอุปกรณ์',
    accountType: 'Expense',
    cashflowCategory: 'Operating',
    normalBalance: 'Debit',
  },
  {
    glAccount: '6510000',
    description: 'Depreciation — Buildings',
    descriptionThai: 'ค่าเสื่อมราคา — อาคาร',
    accountType: 'Expense',
    cashflowCategory: 'Operating',
    normalBalance: 'Debit',
  },
  {
    glAccount: '8100000',
    description: 'Interest Income',
    descriptionThai: 'ดอกเบี้ยรับ',
    accountType: 'Revenue',
    cashflowCategory: 'Financing',
    normalBalance: 'Credit',
  },
  {
    glAccount: '8200000',
    description: 'Interest Expense — Bank Loans',
    descriptionThai: 'ดอกเบี้ยจ่าย — เงินกู้ธนาคาร',
    accountType: 'Expense',
    cashflowCategory: 'Financing',
    normalBalance: 'Debit',
  },
];
