// Mock company constants for ABC Compressor Manufacturing Co., Ltd.

export const COMPANY = {
  name: 'ABC Compressor Manufacturing Co., Ltd.',
  nameShort: 'ABC Compressor',
  nameThai: 'บริษัท เอบีซี คอมเพรสเซอร์ แมนูแฟคเจอริ่ง จำกัด',
  sapCompanyCode: 'ABC1',
  taxId: '0105546012345',
  address: '88/8 Moo 5, Eastern Seaboard Industrial Estate, Pluak Daeng, Rayong 21140',
  addressThai: '88/8 หมู่ 5 นิคมอุตสาหกรรมอีสเทิร์นซีบอร์ด ต.มาบยางพร อ.ปลวกแดง จ.ระยอง 21140',
  phone: '+66-38-954-100',
  email: 'finance@abc-compressor.co.th',
  website: 'www.abc-compressor.co.th',
  baseCurrency: 'THB' as const,
  fiscalYearStart: '04', // April
  incorporationYear: 1998,
  industry: 'Compressor Manufacturing',
  exportMarkets: ['Japan', 'ASEAN', 'EU', 'Middle East'],
} as const;

export const FISCAL_YEAR = {
  current: 2026,
  start: '2026-04-01',
  end: '2027-03-31',
} as const;
