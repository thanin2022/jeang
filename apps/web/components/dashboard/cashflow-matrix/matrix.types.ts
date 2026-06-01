// Re-export shared-types so the rest of the cashflow-matrix module can import from one place
export type {
  CashflowMatrix,
  CashflowGroup,
  CashflowRow,
  CashflowPeriodValue,
  CashflowPeriodNet,
} from '@cashflow/shared-types';

// Known group codes — cf_group ใน API response เป็น string แต่ในทางปฏิบัติมีค่าเหล่านี้
export type CfGroupCode = 'OPERATING' | 'INVESTING' | 'FINANCING';

// UI state — บ่งชี้ว่า user กดเซลล์ไหนในตาราง
export type SelectedCell = {
  cfGroup: CfGroupCode;
  cfCategory: string | null; // null = group-level row
  period: string | null;     // null = Total column
  partnerNo?: string;        // set when clicking a Level-3 partner cell
  partnerName?: string;
};
