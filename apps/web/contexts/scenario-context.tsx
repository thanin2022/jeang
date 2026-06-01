'use client';

// React Context สำหรับ scenario ปัจจุบัน (BASE / OPTIMISTIC / PESSIMISTIC)
// ใช้ใน KPI Strip + Waterfall + Scenario Picker — เปลี่ยน scenario แล้ว widgets refetch อัตโนมัติ
import * as React from 'react';

export type ScenarioCode = 'BASE' | 'OPTIMISTIC' | 'PESSIMISTIC';

type ScenarioContextValue = {
  scenario: ScenarioCode;
  setScenario: (s: ScenarioCode) => void;
};

const ScenarioContext = React.createContext<ScenarioContextValue | null>(null);

export function ScenarioProvider({ children }: { children: React.ReactNode }) {
  const [scenario, setScenario] = React.useState<ScenarioCode>('BASE');
  const value = React.useMemo(() => ({ scenario, setScenario }), [scenario]);
  return <ScenarioContext.Provider value={value}>{children}</ScenarioContext.Provider>;
}

export function useScenario(): ScenarioContextValue {
  const ctx = React.useContext(ScenarioContext);
  if (!ctx) throw new Error('useScenario must be used inside <ScenarioProvider>');
  return ctx;
}
