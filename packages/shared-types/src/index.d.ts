export declare const STEP_1_BOOTSTRAP_VERSION = "1.0.0";
export type CashflowDirection = 'INFLOW' | 'OUTFLOW';
export type CashflowGroup = 'OPERATING_AR' | 'OPERATING_AP' | 'FINANCING' | 'INVESTING' | 'TAX' | 'OTHER';
export type ForecastSource = 'OPEN_AR' | 'OPEN_AP' | 'SALES_ORDER' | 'PURCHASE_ORDER' | 'MRP' | 'MANUAL';
export interface ApiResponse<T> {
    data: T;
    meta?: {
        total?: number;
        page?: number;
        pageSize?: number;
    };
}
export interface HealthStatus {
    status: 'ok' | 'error';
    timestamp: string;
    version: string;
    services: {
        database: 'ok' | 'error' | 'pending';
    };
    cf_actual_rows?: number;
}
//# sourceMappingURL=index.d.ts.map