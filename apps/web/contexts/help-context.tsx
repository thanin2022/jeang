'use client';

/**
 * HelpContext — global state for the contextual help panel
 * Tracks open/close state; panel reads pathname to load correct content
 */

import { createContext, useContext, useState, type ReactNode } from 'react';

// ── Types ────────────────────────────────────────────────────────────────────

type HelpContextValue = {
  isOpen: boolean;
  openHelp: () => void;
  closeHelp: () => void;
  toggleHelp: () => void;
};

// ── Context ───────────────────────────────────────────────────────────────────

const HelpContext = createContext<HelpContextValue | null>(null);

export function HelpProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <HelpContext.Provider
      value={{
        isOpen,
        openHelp:   () => setIsOpen(true),
        closeHelp:  () => setIsOpen(false),
        toggleHelp: () => setIsOpen((v) => !v),
      }}
    >
      {children}
    </HelpContext.Provider>
  );
}

export function useHelp(): HelpContextValue {
  const ctx = useContext(HelpContext);
  if (!ctx) throw new Error('useHelp must be used inside <HelpProvider>');
  return ctx;
}
