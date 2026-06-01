// Mock vendors/suppliers for ABC Compressor Manufacturing Co., Ltd.
// Minimum 20 vendors: 6 from spec + 14 additional

export type VendorPaymentTerm = 'Z000' | 'Z030' | 'Z045' | 'Z060';

export type Vendor = {
  code: string;
  name: string;
  nameThai?: string;
  country: string;
  paymentTerm: VendorPaymentTerm;
  currency: 'THB' | 'USD' | 'EUR' | 'JPY' | 'CNY';
  category: string;
  annualSpend?: number; // THB estimate
};

export const VENDORS: Vendor[] = [
  // ── Spec vendors (6) ─────────────────────────────────────────────────────
  {
    code: 'V-100001',
    name: 'Nippon Steel Corporation',
    country: 'JP',
    paymentTerm: 'Z060',
    currency: 'JPY',
    category: 'Steel & Metal',
    annualSpend: 24_000_000,
  },
  {
    code: 'V-100002',
    name: 'Thai Steel Cable PCL',
    nameThai: 'บริษัท ไทยสตีลเคเบิ้ล จำกัด (มหาชน)',
    country: 'TH',
    paymentTerm: 'Z030',
    currency: 'THB',
    category: 'Steel & Metal',
    annualSpend: 18_000_000,
  },
  {
    code: 'V-100003',
    name: 'Nidec Corporation',
    country: 'JP',
    paymentTerm: 'Z060',
    currency: 'JPY',
    category: 'Motors',
    annualSpend: 32_000_000,
  },
  {
    code: 'V-100004',
    name: 'NSK Ltd.',
    country: 'JP',
    paymentTerm: 'Z045',
    currency: 'JPY',
    category: 'Bearings',
    annualSpend: 14_000_000,
  },
  {
    code: 'V-100005',
    name: 'Shenzhen Inovance Technology Co., Ltd.',
    country: 'CN',
    paymentTerm: 'Z060',
    currency: 'CNY',
    category: 'Electronic Parts',
    annualSpend: 20_000_000,
  },
  {
    code: 'V-100006',
    name: 'Sumitomo Electric Industries Ltd.',
    country: 'JP',
    paymentTerm: 'Z060',
    currency: 'JPY',
    category: 'Copper & Wiring',
    annualSpend: 22_000_000,
  },
  // ── Additional Thai domestic suppliers (8) ────────────────────────────────
  {
    code: 'V-200001',
    name: 'G Steel PCL',
    nameThai: 'บริษัท จี สตีล จำกัด (มหาชน)',
    country: 'TH',
    paymentTerm: 'Z030',
    currency: 'THB',
    category: 'Steel',
    annualSpend: 15_000_000,
  },
  {
    code: 'V-200002',
    name: 'Thai Packaging Co., Ltd.',
    nameThai: 'บริษัท ไทยแพ็คเกจจิ้ง จำกัด',
    country: 'TH',
    paymentTerm: 'Z030',
    currency: 'THB',
    category: 'Packaging',
    annualSpend: 3_600_000,
  },
  {
    code: 'V-200003',
    name: 'Sri Trang Agro-Industry PCL',
    nameThai: 'บริษัท ศรีตรังแอโกรอินดัสทรี จำกัด (มหาชน)',
    country: 'TH',
    paymentTerm: 'Z030',
    currency: 'THB',
    category: 'Rubber & Seals',
    annualSpend: 5_400_000,
  },
  {
    code: 'V-200004',
    name: 'PTT Polymer Marketing Co., Ltd.',
    nameThai: 'บริษัท พีทีที โพลีเมอร์ มาร์เก็ตติ้ง จำกัด',
    country: 'TH',
    paymentTerm: 'Z000',
    currency: 'THB',
    category: 'Plastic & Polymer',
    annualSpend: 4_200_000,
  },
  {
    code: 'V-200005',
    name: 'Thai PCB Manufacturing Co., Ltd.',
    nameThai: 'บริษัท ไทย พีซีบี แมนูแฟคเจอริ่ง จำกัด',
    country: 'TH',
    paymentTerm: 'Z030',
    currency: 'THB',
    category: 'PCB',
    annualSpend: 6_800_000,
  },
  {
    code: 'V-200006',
    name: 'Eastern Seaboard Engineering Co., Ltd.',
    nameThai: 'บริษัท อีสเทิร์นซีบอร์ด เอ็นจิเนียริ่ง จำกัด',
    country: 'TH',
    paymentTerm: 'Z030',
    currency: 'THB',
    category: 'Engineering Services',
    annualSpend: 2_400_000,
  },
  {
    code: 'V-200007',
    name: 'Thaifoods Group Co., Ltd.',
    nameThai: 'บริษัท ไทยฟู้ดส์ กรุ๊ป จำกัด',
    country: 'TH',
    paymentTerm: 'Z000',
    currency: 'THB',
    category: 'Canteen & Catering',
    annualSpend: 1_800_000,
  },
  {
    code: 'V-200008',
    name: 'Rayong Industrial Services Co., Ltd.',
    nameThai: 'บริษัท ระยอง อินดัสเทรียล เซอร์วิส จำกัด',
    country: 'TH',
    paymentTerm: 'Z030',
    currency: 'THB',
    category: 'Industrial Maintenance',
    annualSpend: 3_000_000,
  },
  // ── Additional Japanese suppliers (3) ────────────────────────────────────
  {
    code: 'V-300001',
    name: 'Mitsubishi Materials Corporation',
    country: 'JP',
    paymentTerm: 'Z060',
    currency: 'JPY',
    category: 'Copper & Alloys',
    annualSpend: 16_000_000,
  },
  {
    code: 'V-300002',
    name: 'NTN Corporation',
    country: 'JP',
    paymentTerm: 'Z045',
    currency: 'JPY',
    category: 'Bearings',
    annualSpend: 8_000_000,
  },
  {
    code: 'V-300003',
    name: 'Panasonic Factory Solutions Co., Ltd.',
    country: 'JP',
    paymentTerm: 'Z060',
    currency: 'JPY',
    category: 'Motors & Actuators',
    annualSpend: 12_000_000,
  },
  // ── Additional Chinese suppliers (3) ─────────────────────────────────────
  {
    code: 'V-400001',
    name: 'Huawei Digital Power Technologies Co., Ltd.',
    country: 'CN',
    paymentTerm: 'Z060',
    currency: 'CNY',
    category: 'Electronic Parts',
    annualSpend: 9_000_000,
  },
  {
    code: 'V-400002',
    name: 'BYD Electronic (International) Co., Ltd.',
    country: 'CN',
    paymentTerm: 'Z045',
    currency: 'CNY',
    category: 'PCB & Electronics',
    annualSpend: 7_500_000,
  },
  {
    code: 'V-400003',
    name: 'Chint Electric Co., Ltd.',
    country: 'CN',
    paymentTerm: 'Z060',
    currency: 'CNY',
    category: 'Electrical Components',
    annualSpend: 5_000_000,
  },
];
