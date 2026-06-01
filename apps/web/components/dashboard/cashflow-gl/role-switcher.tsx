'use client';

/**
 * RoleSwitcher — demo component to switch current user role
 * Used for demonstrating permission-based UI (FM/Treasury see Manual Shift tab)
 */

import { Users } from 'lucide-react';
import { useShiftContext, type UserRole } from '@/contexts/shift-context';

const ROLES: { role: UserRole; label: string; color: string }[] = [
  { role: 'FM',       label: 'FM',       color: 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300' },
  { role: 'Treasury', label: 'Treasury', color: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300' },
  { role: 'CFO',      label: 'CFO',      color: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300' },
  { role: 'MD',       label: 'MD',       color: 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300' },
  { role: 'Auditor',  label: 'Auditor',  color: 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300' },
];

export function RoleSwitcher() {
  const { currentUser, setRole } = useShiftContext();

  const activeColor = ROLES.find((r) => r.role === currentUser.role)?.color ?? '';

  return (
    <div className="flex items-center gap-2 rounded-md border bg-card px-3 py-1.5 text-[11px]">
      <Users className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
      <span className="text-muted-foreground">{currentUser.username}</span>
      <div className="flex gap-1">
        {ROLES.map(({ role, label, color }) => (
          <button
            key={role}
            type="button"
            onClick={() => setRole(role)}
            className={`rounded px-1.5 py-0.5 text-[10px] font-bold transition-all ${
              currentUser.role === role
                ? color + ' ring-1 ring-current ring-offset-1'
                : 'bg-muted text-muted-foreground hover:bg-muted/80'
            }`}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
