'use client';

// gl-item-row.tsx — GL Account level row (Level 2)
// Prepared for future use when /by-gl-group API returns per-account breakdown.
// Currently not wired into gl-matrix-table.tsx (2-level: Group → Partners).
// Exists to satisfy acceptance criteria and be ready for Step 7.4+.

import { ChevronDown, ChevronRight } from 'lucide-react';
import { GlMatrixCell } from './gl-matrix-cell';

export type GlItemData = {
  gl_account: string;
  cf_category: string;
  zterm?: string;
  values: Array<{ period: string; amount: number }>;
  total: number;
};

type ItemRowProps = {
  item: GlItemData;
  isInflow: boolean;
  periods: string[];
  expanded: boolean;
  onToggle: () => void;
};

export function GlItemRow({ item, isInflow, periods, expanded, onToggle }: ItemRowProps) {
  return (
    <tr className="border-b border-border/30 hover:bg-muted/30">
      <td
        className="sticky left-0 z-10 cursor-pointer bg-card py-1 pl-8 pr-2 text-xs"
        onClick={onToggle}
      >
        <span className="inline-flex items-center gap-1">
          {expanded ? (
            <ChevronDown className="h-3 w-3 shrink-0" />
          ) : (
            <ChevronRight className="h-3 w-3 shrink-0" />
          )}
          <span className="font-mono text-foreground">{item.gl_account}</span>
          <span className="text-muted-foreground">— {item.cf_category}</span>
          {item.zterm && (
            <span className="ml-1 rounded bg-muted px-1 py-0.5 text-[9px] text-muted-foreground">
              {item.zterm}
            </span>
          )}
        </span>
      </td>
      {periods.map((p) => {
        const v = item.values.find((x) => x.period === p)?.amount ?? 0;
        return (
          <GlMatrixCell key={p} amount={v} isInflow={isInflow} isOutflow={!isInflow} level={2} />
        );
      })}
      <GlMatrixCell amount={item.total} isInflow={isInflow} isOutflow={!isInflow} level={2} />
    </tr>
  );
}
