import { useTranslations } from 'next-intl';
import { formatCompactTHB } from '@/lib/format';
import type { AgingBucket } from './aging.types';

// Colors per bucket — CSS variables for theme-awareness
const BUCKET_COLOR: Record<AgingBucket['bucket'], string> = {
  current:  'hsl(var(--chart-2))',    // green
  '1_30':   'hsl(var(--chart-4))',    // yellow
  '31_60':  'hsl(var(--chart-5))',    // orange
  '61_90':  'hsl(var(--chart-3))',    // purple
  over_90:  'hsl(var(--destructive))', // red
};

// Fixed order for display
const BUCKET_ORDER: AgingBucket['bucket'][] = ['current', '1_30', '31_60', '61_90', 'over_90'];

type AgingStackedBarProps = {
  buckets: AgingBucket[];
  totalAmount: number;
  locale: 'th' | 'en';
};

export function AgingStackedBar({ buckets, totalAmount, locale }: AgingStackedBarProps) {
  const t = useTranslations('Aging');

  // Sort buckets to fixed order
  const sorted = BUCKET_ORDER.map((key) => buckets.find((b) => b.bucket === key)).filter(Boolean) as AgingBucket[];

  // Label mapping
  const bucketLabel = (bucket: AgingBucket['bucket']): string => {
    switch (bucket) {
      case 'current': return t('current');
      case '1_30':    return t('bucket_1_30');
      case '31_60':   return t('bucket_31_60');
      case '61_90':   return t('bucket_61_90');
      case 'over_90': return t('bucket_over_90');
    }
  };

  return (
    <div className="space-y-2">
      {/* Stacked bar */}
      <div
        className="flex h-6 w-full overflow-hidden rounded-full bg-muted"
        role="img"
        aria-label={t('total')}
      >
        {sorted.map((b) => {
          const pct = totalAmount > 0 ? (b.amount / totalAmount) * 100 : 0;
          return (
            <div
              key={b.bucket}
              className="h-full transition-all duration-500"
              style={{
                width: `${pct}%`,
                backgroundColor: BUCKET_COLOR[b.bucket],
                minWidth: pct > 0 ? '2px' : '0',
              }}
              title={`${bucketLabel(b.bucket)}: ${formatCompactTHB(b.amount, locale)}`}
            />
          );
        })}
      </div>

      {/* Legend with amounts */}
      <div className="flex flex-wrap gap-x-4 gap-y-1">
        {sorted.map((b) => (
          <span key={b.bucket} className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
            <span
              className="h-2 w-2 rounded-sm shrink-0"
              style={{ backgroundColor: BUCKET_COLOR[b.bucket] }}
            />
            <span className="font-medium">{bucketLabel(b.bucket)}</span>
            <span className="tabular-nums text-foreground">
              {formatCompactTHB(b.amount, locale)}
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}
