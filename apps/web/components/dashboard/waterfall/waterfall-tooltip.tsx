'use client';

import { useLocale } from 'next-intl';
import { formatCompactTHB } from '@/lib/format';
import type { WaterfallSeriesPoint } from './waterfall.types';

// Recharts custom tooltip — payload type หลวมตาม Recharts convention
type TooltipProps = {
  active?: boolean;
  payload?: Array<{ payload: WaterfallSeriesPoint }>;
};

const typeLabel: Record<WaterfallSeriesPoint['type'], string> = {
  START:   'Opening',
  INFLOW:  'Inflow',
  OUTFLOW: 'Outflow',
  END:     'Closing',
};

export function WaterfallTooltip({ active, payload }: TooltipProps) {
  const locale = useLocale() as 'th' | 'en';

  if (!active || !payload || payload.length === 0) return null;
  const d = payload[0].payload;

  return (
    <div className="rounded-md border bg-popover px-3 py-2 shadow-md">
      <p className="text-xs font-semibold text-popover-foreground">{d.label}</p>
      <p className="mt-1 text-sm font-bold tabular-nums text-popover-foreground">
        {formatCompactTHB(d.value, locale)}
      </p>
      <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
        {typeLabel[d.type]}
      </p>
    </div>
  );
}
