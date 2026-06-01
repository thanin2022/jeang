// Type สำหรับ gauge แต่ละรายการ
export type GaugeLevel = 'high' | 'med' | 'low';

export type GaugeDefinition = {
  name: string;
  level: GaugeLevel;
  fillPct: number; // 0-100
  description?: string;
};
