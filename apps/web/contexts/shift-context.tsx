'use client';

/**
 * ShiftContext — in-memory state for Manual Shift logs
 * Step 7 Extension: Document Details Modal Enhancement
 */

import { createContext, useContext, useState, useCallback, useMemo, type ReactNode } from 'react';

// ── Types ────────────────────────────────────────────────────────────────────

export type UserRole = 'FM' | 'Treasury' | 'CFO' | 'MD' | 'Auditor';

export type ReasonCode = 'CASHFLOW_TIGHT' | 'VENDOR_REQUEST' | 'DISPUTE' | 'OTHER';

export type ShiftLog = {
  shiftId: string;
  documentId: string;         // source_doc_no
  sequence: number;           // nth shift for this document
  shiftedBy: string;
  shiftedByRole: UserRole;
  shiftedAt: string;          // ISO timestamp
  fromDate: string;           // YYYY-MM-DD
  toDate: string;             // YYYY-MM-DD
  daysAdded: number;
  reasonCode: ReasonCode;
  reasonNote: string;
  // Context: which matrix cell / GL cell was open when shift was added
  contextPartnerNo: string;
  contextPeriod: string | null;
  // Context for activity-group matrix (cashflow/page) cell highlighting
  contextCfGroup: string | null;
  contextCfCategory: string | null;
};

export type ShiftContextValue = {
  currentUser: { username: string; role: UserRole };
  setRole: (role: UserRole) => void;
  shifts: ShiftLog[];
  addShift: (params: {
    documentId: string;
    fromDate: string;
    toDate: string;
    daysAdded: number;
    reasonCode: ReasonCode;
    reasonNote: string;
    contextPartnerNo: string;
    contextPeriod: string | null;
    // Optional — only set when shift is created from the activity-group matrix
    contextCfGroup?: string | null;
    contextCfCategory?: string | null;
  }) => void;
  getDocShifts: (documentId: string) => ShiftLog[];
  getDocFinalDate: (documentId: string, systemPayDate: string) => string;
  getDocTotalShiftDays: (documentId: string) => number;
  isDocShifted: (documentId: string) => boolean;
  /** Set of "partnerNo::period" keys for GL-group matrix cell highlighting */
  shiftedCellKeys: Set<string>;
  /** Set of "cfGroup::cfCategory::period" keys for activity-group matrix cell highlighting */
  shiftedMatrixKeys: Set<string>;
};

// ── Pre-seeded shift data (real doc IDs from DB) ─────────────────────────────

const SEED_SHIFTS: ShiftLog[] = [
  // 0001003668 — 2 shifts (cashflow_date 2025-12-31)
  {
    shiftId: 'SHIFT-0001',
    documentId: '0001003668',
    sequence: 1,
    shiftedBy: 'somchai.k',
    shiftedByRole: 'FM',
    shiftedAt: '2025-11-30T09:15:23+07:00',
    fromDate: '2025-12-31',
    toDate: '2026-01-07',
    daysAdded: 7,
    reasonCode: 'CASHFLOW_TIGHT',
    reasonNote: 'Q4 liquidity pressure',
    contextPartnerNo: '',
    contextPeriod: '2025-12',
    contextCfGroup: null,
    contextCfCategory: null,
  },
  {
    shiftId: 'SHIFT-0002',
    documentId: '0001003668',
    sequence: 2,
    shiftedBy: 'somchai.k',
    shiftedByRole: 'FM',
    shiftedAt: '2025-12-15T14:32:00+07:00',
    fromDate: '2026-01-07',
    toDate: '2026-01-14',
    daysAdded: 7,
    reasonCode: 'VENDOR_REQUEST',
    reasonNote: 'Vendor ขอเลื่อนทาง email',
    contextPartnerNo: '',
    contextPeriod: '2025-12',
    contextCfGroup: null,
    contextCfCategory: null,
  },
  // 0001001963 — 1 shift (cashflow_date 2025-12-28)
  {
    shiftId: 'SHIFT-0003',
    documentId: '0001001963',
    sequence: 1,
    shiftedBy: 'naphat.t',
    shiftedByRole: 'Treasury',
    shiftedAt: '2025-12-01T10:00:00+07:00',
    fromDate: '2025-12-28',
    toDate: '2026-01-05',
    daysAdded: 8,
    reasonCode: 'DISPUTE',
    reasonNote: 'Invoice discrepancy under review',
    contextPartnerNo: '',
    contextPeriod: '2025-12',
    contextCfGroup: null,
    contextCfCategory: null,
  },
  // 0001004309 — 2 shifts (cashflow_date 2025-12-28)
  {
    shiftId: 'SHIFT-0004',
    documentId: '0001004309',
    sequence: 1,
    shiftedBy: 'somchai.k',
    shiftedByRole: 'FM',
    shiftedAt: '2025-11-25T08:30:00+07:00',
    fromDate: '2025-12-28',
    toDate: '2026-01-04',
    daysAdded: 7,
    reasonCode: 'CASHFLOW_TIGHT',
    reasonNote: '',
    contextPartnerNo: '',
    contextPeriod: '2025-12',
    contextCfGroup: null,
    contextCfCategory: null,
  },
  {
    shiftId: 'SHIFT-0005',
    documentId: '0001004309',
    sequence: 2,
    shiftedBy: 'somchai.k',
    shiftedByRole: 'FM',
    shiftedAt: '2025-12-20T11:15:00+07:00',
    fromDate: '2026-01-04',
    toDate: '2026-01-11',
    daysAdded: 7,
    reasonCode: 'OTHER',
    reasonNote: 'Year-end carry over',
    contextPartnerNo: '',
    contextPeriod: '2025-12',
    contextCfGroup: null,
    contextCfCategory: null,
  },
  // 0001004782 — 1 shift (cashflow_date 2025-12-28)
  {
    shiftId: 'SHIFT-0006',
    documentId: '0001004782',
    sequence: 1,
    shiftedBy: 'naphat.t',
    shiftedByRole: 'Treasury',
    shiftedAt: '2025-12-10T09:00:00+07:00',
    fromDate: '2025-12-28',
    toDate: '2026-01-10',
    daysAdded: 13,
    reasonCode: 'VENDOR_REQUEST',
    reasonNote: '',
    contextPartnerNo: '',
    contextPeriod: '2025-12',
    contextCfGroup: null,
    contextCfCategory: null,
  },
];

// ── Helpers ───────────────────────────────────────────────────────────────────

function addDays(dateStr: string, days: number): string {
  const d = new Date(dateStr + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function nextShiftId(shifts: ShiftLog[]): string {
  const max = shifts.reduce((m, s) => {
    const n = parseInt(s.shiftId.replace('SHIFT-', ''), 10);
    return isNaN(n) ? m : Math.max(m, n);
  }, 0);
  return `SHIFT-${String(max + 1).padStart(4, '0')}`;
}

// ── Default (no-op) value — used when ShiftProvider is absent ─────────────────
// This lets components on the "actual" page (read-only, no ShiftProvider) call
// useShiftContext() without crashing; they simply see empty/no-op state.

const DEFAULT_VALUE: ShiftContextValue = {
  currentUser: { username: '', role: 'Auditor' },
  setRole: () => {},
  shifts: [],
  addShift: () => {},
  getDocShifts: () => [],
  getDocFinalDate: (_id, systemPayDate) => systemPayDate,
  getDocTotalShiftDays: () => 0,
  isDocShifted: () => false,
  shiftedCellKeys: new Set(),
  shiftedMatrixKeys: new Set(),
};

// ── Context ───────────────────────────────────────────────────────────────────

const ShiftContext = createContext<ShiftContextValue | null>(null);

export function ShiftProvider({ children }: { children: ReactNode }) {
  const [shifts, setShifts] = useState<ShiftLog[]>(SEED_SHIFTS);
  const [currentUser, setCurrentUser] = useState<{ username: string; role: UserRole }>({
    username: 'somchai.k',
    role: 'FM',
  });

  const setRole = useCallback((role: UserRole) => {
    setCurrentUser((u) => ({ ...u, role }));
  }, []);

  const addShift = useCallback((params: {
    documentId: string;
    fromDate: string;
    toDate: string;
    daysAdded: number;
    reasonCode: ReasonCode;
    reasonNote: string;
    contextPartnerNo: string;
    contextPeriod: string | null;
    contextCfGroup?: string | null;
    contextCfCategory?: string | null;
  }) => {
    setShifts((prev) => {
      const docShifts = prev.filter((s) => s.documentId === params.documentId);
      const newLog: ShiftLog = {
        shiftId: nextShiftId(prev),
        documentId: params.documentId,
        sequence: docShifts.length + 1,
        shiftedBy: currentUser.username,
        shiftedByRole: currentUser.role,
        shiftedAt: new Date().toISOString(),
        fromDate: params.fromDate,
        toDate: params.toDate,
        daysAdded: params.daysAdded,
        reasonCode: params.reasonCode,
        reasonNote: params.reasonNote,
        contextPartnerNo: params.contextPartnerNo,
        contextPeriod: params.contextPeriod,
        contextCfGroup: params.contextCfGroup ?? null,
        contextCfCategory: params.contextCfCategory ?? null,
      };
      return [...prev, newLog];
    });
  }, [currentUser]);

  const getDocShifts = useCallback((documentId: string): ShiftLog[] => {
    return shifts
      .filter((s) => s.documentId === documentId)
      .sort((a, b) => a.sequence - b.sequence);
  }, [shifts]);

  const getDocTotalShiftDays = useCallback((documentId: string): number => {
    return shifts
      .filter((s) => s.documentId === documentId)
      .reduce((sum, s) => sum + s.daysAdded, 0);
  }, [shifts]);

  const getDocFinalDate = useCallback((documentId: string, systemPayDate: string): string => {
    const totalDays = shifts
      .filter((s) => s.documentId === documentId)
      .reduce((sum, s) => sum + s.daysAdded, 0);
    if (totalDays === 0) return systemPayDate;
    return addDays(systemPayDate, totalDays);
  }, [shifts]);

  const isDocShifted = useCallback((documentId: string): boolean => {
    return shifts.some((s) => s.documentId === documentId);
  }, [shifts]);

  /** "partnerNo::period" keys for GL-group matrix highlighting */
  const shiftedCellKeys = useMemo((): Set<string> => {
    const keys = new Set<string>();
    for (const s of shifts) {
      if (s.contextPartnerNo && s.contextPeriod) {
        keys.add(`${s.contextPartnerNo}::${s.contextPeriod}`);
      }
    }
    return keys;
  }, [shifts]);

  /** "cfGroup::cfCategory::period" keys for activity-group matrix highlighting.
   *  Both the source period and the target period get a key so that both cells
   *  turn purple (origin cell loses the amount; landing cell gains it).
   */
  const shiftedMatrixKeys = useMemo((): Set<string> => {
    const keys = new Set<string>();
    for (const s of shifts) {
      if (s.contextCfGroup && s.contextCfCategory) {
        const fromPeriod = s.fromDate.slice(0, 7); // YYYY-MM
        const toPeriod   = s.toDate.slice(0, 7);
        keys.add(`${s.contextCfGroup}::${s.contextCfCategory}::${fromPeriod}`);
        keys.add(`${s.contextCfGroup}::${s.contextCfCategory}::${toPeriod}`);
      }
    }
    return keys;
  }, [shifts]);

  const value: ShiftContextValue = {
    currentUser,
    setRole,
    shifts,
    addShift,
    getDocShifts,
    getDocFinalDate,
    getDocTotalShiftDays,
    isDocShifted,
    shiftedCellKeys,
    shiftedMatrixKeys,
  };

  return <ShiftContext.Provider value={value}>{children}</ShiftContext.Provider>;
}

export function useShiftContext(): ShiftContextValue {
  return useContext(ShiftContext) ?? DEFAULT_VALUE;
}

// Re-export helpers for use in components
export { addDays };
