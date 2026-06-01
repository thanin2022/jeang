'use client';

import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';
import { MOCK_CONTRACTS } from '@/lib/mock/mockContracts';
import type { Contract } from '@/lib/mock/mockContracts';

// ── Types ─────────────────────────────────────────────────────────────────────

type MockDataContextValue = {
  contracts: Contract[];
  addContract: (c: Omit<Contract, 'contractNo'>) => void;
  updateContract: (contractNo: string, updates: Partial<Contract>) => void;
  deactivateContract: (contractNo: string) => void; // status → INACTIVE, never delete
};

// ── Helpers ───────────────────────────────────────────────────────────────────

function generateContractNo(existing: Contract[]): string {
  const year = new Date().getFullYear();
  const prefix = `CTR-${year}-`;
  const nums = existing
    .map((c) => {
      const match = c.contractNo.match(/CTR-\d{4}-(\d+)/);
      return match ? parseInt(match[1], 10) : 0;
    })
    .filter((n) => !isNaN(n));
  const max = nums.length > 0 ? Math.max(...nums) : 0;
  return `${prefix}${String(max + 1).padStart(3, '0')}`;
}

// ── Context ───────────────────────────────────────────────────────────────────

const MockDataContext = createContext<MockDataContextValue | null>(null);

export function MockDataProvider({ children }: { children: ReactNode }) {
  const [contracts, setContracts] = useState<Contract[]>(MOCK_CONTRACTS);

  const addContract = useCallback((c: Omit<Contract, 'contractNo'>) => {
    setContracts((prev) => {
      const contractNo = generateContractNo(prev);
      return [...prev, { ...c, contractNo }];
    });
  }, []);

  const updateContract = useCallback((contractNo: string, updates: Partial<Contract>) => {
    setContracts((prev) =>
      prev.map((c) => (c.contractNo === contractNo ? { ...c, ...updates } : c)),
    );
  }, []);

  const deactivateContract = useCallback((contractNo: string) => {
    setContracts((prev) =>
      prev.map((c) =>
        c.contractNo === contractNo ? { ...c, status: 'INACTIVE' as const } : c,
      ),
    );
  }, []);

  return (
    <MockDataContext.Provider value={{ contracts, addContract, updateContract, deactivateContract }}>
      {children}
    </MockDataContext.Provider>
  );
}

export function useMockData(): MockDataContextValue {
  const ctx = useContext(MockDataContext);
  if (!ctx) {
    throw new Error('useMockData must be used within a MockDataProvider');
  }
  return ctx;
}
