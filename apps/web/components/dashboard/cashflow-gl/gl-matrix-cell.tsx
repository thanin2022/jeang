import type { CSSProperties } from 'react';
import { useLocale } from 'next-intl';
import { cn } from '@/lib/utils';
import { formatCompactTHB } from '@/lib/format';
import { SOURCE_COLORS } from './forecast-enrichment';
import type { ForecastSource } from './forecast-enrichment';

type GlMatrixCellProps = {
  amount: number;
  isInflow?: boolean;
  isOutflow?: boolean;
  isSummary?: boolean;
  level?: 1 | 2 | 3;
  onClick?: () => void;
  isClickable?: boolean;
  /** True when one or more documents in this cell have been manually shifted */
  isShifted?: boolean;
  /** Forecast source types present in this cell — drives background colour */
  sourceTypes?: ForecastSource[];
};

export function GlMatrixCell({
  amount,
  isInflow,
  isOutflow,
  isSummary,
  level = 1,
  onClick,
  isClickable,
  isShifted,
  sourceTypes,
}: GlMatrixCellProps) {
  const locale = useLocale() as 'th' | 'en';

  if (amount === 0) {
    return (
      <td
        role="gridcell"
        className={cn(
          'px-2 py-1 text-right text-xs text-muted-foreground/40',
          isClickable && 'cursor-pointer hover:bg-primary/5',
          isShifted && 'bg-[rgba(168,85,247,0.15)] border border-[rgba(168,85,247,0.4)]',
        )}
        onClick={onClick}
        title={isShifted ? 'รายการในเซลล์นี้ถูกเลื่อนวันจ่าย' : undefined}
      >
        —
      </td>
    );
  }

  // Source-based inline style — only when not shifted, single source only
  const singleSource = !isShifted && sourceTypes?.length === 1 ? sourceTypes[0] : null;
  const multiSource  = !isShifted && (sourceTypes?.length ?? 0) > 1;

  const sourceStyle: CSSProperties | undefined = singleSource
    ? {
        backgroundColor: SOURCE_COLORS[singleSource].bg,
        boxShadow: `inset 0 0 0 1px ${SOURCE_COLORS[singleSource].border}`,
      }
    : undefined;

  const colorClass = isInflow
    ? 'text-[hsl(var(--chart-2))]'
    : isOutflow
      ? 'text-destructive'
      : 'text-foreground';

  return (
    <td
      role="gridcell"
      style={sourceStyle}
      className={cn(
        'relative px-2 py-1 text-right tabular-nums',
        level === 1 && 'font-bold text-sm',
        level === 2 && 'font-medium text-xs',
        level === 3 && 'text-[10px] text-muted-foreground',
        isSummary && 'font-bold',
        isClickable && 'cursor-pointer hover:bg-primary/5 hover:underline',
        isShifted && 'bg-[rgba(168,85,247,0.15)] border border-[rgba(168,85,247,0.4)] hover:bg-[rgba(168,85,247,0.22)]',
        colorClass,
      )}
      onClick={onClick}
      title={isShifted ? 'รายการในเซลล์นี้ถูกเลื่อนวันจ่าย' : undefined}
    >
      {/* Shift indicator — highest priority */}
      {isShifted && (
        <span className="absolute top-0.5 right-0.5 h-1.5 w-1.5 rounded-full bg-[#7c3aed]" aria-hidden="true" />
      )}
      {/* Multi-source corner dots (only when NOT shifted) */}
      {multiSource && sourceTypes && (
        <span className="absolute top-0.5 right-0.5 flex gap-[2px]">
          {sourceTypes.map((src) => (
            <span
              key={src}
              aria-hidden="true"
              style={{ backgroundColor: SOURCE_COLORS[src].dot }}
              className="h-1.5 w-1.5 rounded-full"
            />
          ))}
        </span>
      )}
      {formatCompactTHB(amount, locale).replace('฿', '')}
    </td>
  );
}
