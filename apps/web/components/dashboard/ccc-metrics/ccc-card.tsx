type Accent = 'success' | 'warning' | 'danger' | 'neutral';

type CccCardProps = {
  label: string;
  value: number;
  description: string;
  accent: Accent;
};

const ACCENT_COLOR: Record<Accent, string> = {
  success: 'hsl(var(--chart-2))',   // green
  warning: 'hsl(var(--chart-4))',   // yellow/orange
  danger:  'hsl(var(--destructive))',
  neutral: 'hsl(var(--muted-foreground))',
};

const ACCENT_TEXT: Record<Accent, string> = {
  success: 'text-[hsl(var(--chart-2))]',
  warning: 'text-[hsl(var(--chart-4))]',
  danger:  'text-destructive',
  neutral: 'text-muted-foreground',
};

export function CccCard({ label, value, description, accent }: CccCardProps) {
  // gauge bar: capped at 90 days = 100% fill (D039)
  const fillPct = Math.max(0, Math.min(100, (value / 90) * 100));
  const color = ACCENT_COLOR[accent];
  const textClass = ACCENT_TEXT[accent];

  return (
    <div className="rounded-lg border bg-card p-3 space-y-1.5">
      <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className={`text-2xl font-bold tabular-nums leading-none ${textClass}`}>
        {value.toFixed(0)}
        <span className="ml-1 text-xs font-normal text-muted-foreground">d</span>
      </p>
      {/* gauge bar */}
      <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden" role="meter" aria-valuenow={fillPct} aria-valuemin={0} aria-valuemax={100}>
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${fillPct}%`, backgroundColor: color }}
        />
      </div>
      <p className="text-[10px] text-muted-foreground leading-tight">{description}</p>
    </div>
  );
}
