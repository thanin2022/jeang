import type { FxRateItem } from '@cashflow/shared-types';
import { formatNumber } from '@/lib/format';

const FLAG: Record<string, string> = {
  USD: '🇺🇸',
  EUR: '🇪🇺',
  JPY: '🇯🇵',
  CNY: '🇨🇳',
};

type FxRowProps = {
  item: FxRateItem;
  locale: 'th' | 'en';
};

export function FxRow({ item, locale }: FxRowProps) {
  const flag = FLAG[item.from_currency] ?? '💱';
  const localeStr = locale === 'th' ? 'th-TH' : 'en-US';

  return (
    <div className="flex items-center justify-between py-2 border-b border-border/40 last:border-0">
      {/* left: flag + pair label */}
      <div className="flex items-center gap-2">
        <span className="text-base leading-none" aria-hidden="true">
          {flag}
        </span>
        <span className="text-sm font-medium text-foreground tabular-nums">
          THB/{item.from_currency}
        </span>
      </div>

      {/* right: rate + type badge */}
      <div className="flex items-center gap-2">
        <span className="text-sm font-bold tabular-nums text-foreground">
          {formatNumber(item.rate, localeStr)}
        </span>
        <span className="inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
          {item.rate_type}
        </span>
      </div>
    </div>
  );
}
