// Mock shipping conditions for ABC Compressor Manufacturing Co., Ltd.

export type ShippingCondition = {
  code: string;
  description: string;
  descriptionThai: string;
  incoterm: string;
  responsibleParty: 'Buyer' | 'Seller' | 'Shared';
};

export const SHIPPING_CONDITIONS: ShippingCondition[] = [
  {
    code: 'EXW',
    description: 'Ex Works',
    descriptionThai: 'ส่งมอบ ณ โรงงาน',
    incoterm: 'EXW',
    responsibleParty: 'Buyer',
  },
  {
    code: 'FCA',
    description: 'Free Carrier',
    descriptionThai: 'ส่งมอบแก่ผู้รับขน',
    incoterm: 'FCA',
    responsibleParty: 'Shared',
  },
  {
    code: 'CPT',
    description: 'Carriage Paid To',
    descriptionThai: 'ค่าขนส่งจ่ายถึงจุดหมาย',
    incoterm: 'CPT',
    responsibleParty: 'Seller',
  },
  {
    code: 'CIP',
    description: 'Carriage and Insurance Paid To',
    descriptionThai: 'ค่าขนส่งและประกันภัยจ่ายถึงจุดหมาย',
    incoterm: 'CIP',
    responsibleParty: 'Seller',
  },
  {
    code: 'DPU',
    description: 'Delivered at Place Unloaded',
    descriptionThai: 'ส่งมอบ ณ สถานที่ปลายทาง (ขนถ่ายแล้ว)',
    incoterm: 'DPU',
    responsibleParty: 'Seller',
  },
  {
    code: 'DAP',
    description: 'Delivered at Place',
    descriptionThai: 'ส่งมอบ ณ สถานที่ปลายทาง',
    incoterm: 'DAP',
    responsibleParty: 'Seller',
  },
  {
    code: 'DDP',
    description: 'Delivered Duty Paid',
    descriptionThai: 'ส่งมอบ พร้อมชำระภาษี',
    incoterm: 'DDP',
    responsibleParty: 'Seller',
  },
  {
    code: 'FAS',
    description: 'Free Alongside Ship',
    descriptionThai: 'ส่งมอบข้างเรือ',
    incoterm: 'FAS',
    responsibleParty: 'Shared',
  },
  {
    code: 'FOB',
    description: 'Free on Board',
    descriptionThai: 'ส่งมอบบนเรือ',
    incoterm: 'FOB',
    responsibleParty: 'Shared',
  },
  {
    code: 'CFR',
    description: 'Cost and Freight',
    descriptionThai: 'ราคารวมค่าขนส่ง',
    incoterm: 'CFR',
    responsibleParty: 'Seller',
  },
  {
    code: 'CIF',
    description: 'Cost, Insurance and Freight',
    descriptionThai: 'ราคารวมค่าประกันภัยและค่าขนส่ง',
    incoterm: 'CIF',
    responsibleParty: 'Seller',
  },
];
