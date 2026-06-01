import type { ScenarioCode } from '@/contexts/scenario-context';

// ข้อมูลที่ส่งไปยัง ScenarioCard
export type ScenarioCardData = {
  code: ScenarioCode;
  label: string;
  value: string;
  delta: string;
};
