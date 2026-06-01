export const STEP_1_BOOTSTRAP_VERSION = '1.0.0';

// re-export ทุก type จาก api.ts (ApiResponse, KpiStrip, CashflowMatrix, ...)
export * from './api';

export type CashflowDirection = 'INFLOW' | 'OUTFLOW';

// รหัส cf_group ที่ใช้ใน domain — ต่างจาก CashflowGroup object type ใน api.ts
export type CashflowGroupCode =
  | 'OPERATING_AR'
  | 'OPERATING_AP'
  | 'FINANCING'
  | 'INVESTING'
  | 'TAX'
  | 'OTHER';

export type ForecastSource =
  | 'OPEN_AR'
  | 'OPEN_AP'
  | 'SALES_ORDER'
  | 'PURCHASE_ORDER'
  | 'MRP'
  | 'MANUAL';

export interface HealthStatus {
  status: 'ok' | 'error';
  timestamp: string;
  version: string;
  services: {
    database: 'ok' | 'error' | 'pending';
  };
  cf_actual_rows?: number;
}
