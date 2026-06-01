import type { CSSProperties } from 'react';
import { useLocale } from 'next-intl';
import { cn } from '@/lib/utils';
import { formatCompactTHB } from '@/lib/format';
import { SOURCE_COLORS } from '@/components/dashboard/cashflow-gl/forecast-enrichment';
import type { ForecastSource } from '@/components/dashboard/cashflow-gl/forecast-enrichment';

type MatrixCellProps = {
  amount: number;
  isTotal?: boolean;    // Total column (rightmost)
  isSubtotal?: boolean; // Group header row subtotal
  isNet?: boolean;      // Net Cashflow row
  isSelected?: boolean;
  isShifted?: boolean;  // One or more documents in this cell have been manually shifted
  /** Forecast source types present in this cell — drives background colour */
  sourceTypes?: ForecastSource[];
  onClick?: () => void;
  ariaLabel: string;
};

export function MatrixCell({
  amount,
  isTotal,
  isSubtotal,
  isNet,
  isSelected,
  isShifted,
  sourceTypes,
  onClick,
  ariaLabel,
}: MatrixCellProps) {
  const locale = useLocale() as 'th' | 'en';
  // แสดงเป็น ฿42.35M แต่ตัด ฿ prefix ออก เพื่อ compact ในตาราง
  const display =
    amount === 0
      ? '—'
      : formatCompactTHB(amount, locale).replace('฿', '').replace('฿', '');

  // Source-based inline style — only when not shifted/selected, single source only
  const singleSource =
    !isShifted && !isSelected && sourceTypes?.length === 1 ? sourceTypes[0] : null;
  const multiSource =
    !isShifted && (sourceTypes?.length ?? 0) > 1;

  const sourceStyle: CSSProperties | undefined = singleSource
    ? {
        backgroundColor: SOURCE_COLORS[singleSource].bg,
        boxShadow: `inset 0 0 0 1px ${SOURCE_COLORS[singleSource].border}`,
      }
    : undefined;

  return (
    <td
      role="gridcell"
      aria-label={ariaLabel}
      aria-selected={isSelected ?? false}
      onClick={onClick}
      onKeyDown={(e) => {
        if (onClick && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onClick();
        }
      }}
      tabIndex={onClick ? 0 : -1}
      title={isShifted ? 'มีรายการที่ถูกเลื่อนวันจ่ายในเซลล์นี้' : undefined}
      style={sourceStyle}
      className={cn(
        'relative px-2 py-1.5 text-right text-xs tabular-nums whitespace-nowrap transition-colors',
        onClick &&
          'cursor-pointer hover:bg-muted/60 focus:bg-muted focus:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring',
        isSubtotal && 'font-semibold',
        isNet && 'font-bold border-t-2 border-primary',
        isTotal && 'font-semibold border-l border-border',
        isShifted && !isSelected && 'bg-[rgba(168,85,247,0.12)] ring-1 ring-inset ring-[rgba(168,85,247,0.35)]',
        isSelected && 'ring-2 ring-inset ring-primary bg-primary/10',
        amount < 0 && 'text-destructive',
        amount > 0 && 'text-foreground',
        amount === 0 && 'text-muted-foreground/40',
        isNet && amount >= 0 && 'text-[hsl(var(--chart-2))]',
        isNet && amount < 0 && 'text-destructive',
      )}
    >
      {/* Shift indicator — highest priority, always shown when shifted */}
      {isShifted && (
        <span
          aria-hidden
          className="absolute top-0.5 right-0.5 h-1.5 w-1.5 rounded-full bg-[#7c3aed]"
        />
      )}
      {/* Multi-source corner dots (only when NOT shifted) */}
      {multiSource && sourceTypes && (
        <span className="absolute top-0.5 right-0.5 flex gap-[2px]">
          {sourceTypes.map((src) => (
            <span
              key={src}
              aria-hidden
              style={{ backgroundColor: SOURCE_COLORS[src].dot }}
              className="h-1.5 w-1.5 rounded-full"
            />
          ))}
        </span>
      )}
      {display}
    </td>
  );
}
