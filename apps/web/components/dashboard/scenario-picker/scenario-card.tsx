'use client';

import { cn } from '@/lib/utils';
import type { ScenarioCode } from '@/contexts/scenario-context';

type ScenarioCardProps = {
  code: ScenarioCode;
  label: string;
  value: string;
  delta?: string;
  active: boolean;
  onSelect: () => void;
};

// สีขอบ + พื้นหลังเมื่อ active ต่างกันตาม scenario
const accentByCode: Record<ScenarioCode, string> = {
  PESSIMISTIC:
    'data-[active=true]:border-destructive data-[active=true]:bg-destructive/10',
  BASE:
    'data-[active=true]:border-[hsl(var(--chart-1))] data-[active=true]:bg-[hsl(var(--chart-1))]/10',
  OPTIMISTIC:
    'data-[active=true]:border-[hsl(var(--chart-2))] data-[active=true]:bg-[hsl(var(--chart-2))]/10',
};

const valueColorByCode: Record<ScenarioCode, string> = {
  PESSIMISTIC: 'data-[active=true]:[&_.sc-val]:text-destructive',
  BASE:        'data-[active=true]:[&_.sc-val]:text-[hsl(var(--chart-1))]',
  OPTIMISTIC:  'data-[active=true]:[&_.sc-val]:text-[hsl(var(--chart-2))]',
};

export function ScenarioCard({ code, label, value, delta, active, onSelect }: ScenarioCardProps) {
  return (
    <button
      type="button"
      data-active={active}
      onClick={onSelect}
      className={cn(
        'rounded-lg border bg-card p-3 text-center transition-all hover:border-primary/40',
        'focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
        accentByCode[code],
        valueColorByCode[code],
      )}
    >
      <div className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">
        {label} {active && '✓'}
      </div>
      <div className="sc-val mt-1 text-base font-bold tabular-nums text-foreground">
        {value}
      </div>
      {delta && (
        <div className="mt-0.5 text-[10px] text-muted-foreground">{delta}</div>
      )}
    </button>
  );
}
