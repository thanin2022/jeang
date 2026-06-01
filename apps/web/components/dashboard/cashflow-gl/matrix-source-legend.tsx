'use client';

import { useTranslations } from 'next-intl';
import { SOURCE_COLORS } from './forecast-enrichment';
import type { ForecastSource } from './forecast-enrichment';

// Manual-shift colour (mirrors GlMatrixCell / MatrixCell existing values)
const SHIFT_BG     = 'rgba(168, 85, 247, 0.15)';
const SHIFT_BORDER = 'rgba(168, 85, 247, 0.45)';
const SHIFT_DOT    = '#7c3aed';

// Dots shown in the "Mixed" legend chip
const MIXED_DOTS: ForecastSource[] = ['PO_BASED', 'MRP_PLANNED'];

export function MatrixSourceLegend() {
  const t = useTranslations('Matrix');

  return (
    <div
      className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-muted-foreground"
      aria-label={t('legendTitle')}
    >
      <span className="shrink-0 text-[10px] font-semibold uppercase tracking-wider text-foreground/50">
        {t('legendTitle')}:
      </span>

      {/* PO-Based */}
      <LegendChip
        bg={SOURCE_COLORS.PO_BASED.bg}
        border={SOURCE_COLORS.PO_BASED.border}
        label={t('legendPoBased')}
      />

      {/* MRP Planned */}
      <LegendChip
        bg={SOURCE_COLORS.MRP_PLANNED.bg}
        border={SOURCE_COLORS.MRP_PLANNED.border}
        label={t('legendMrpBased')}
      />

      {/* Historical Pattern */}
      <LegendChip
        bg={SOURCE_COLORS.HISTORICAL_PATTERN.bg}
        border={SOURCE_COLORS.HISTORICAL_PATTERN.border}
        label={t('legendHistorical')}
      />

      {/* Manual Shift */}
      <LegendChip
        bg={SHIFT_BG}
        border={SHIFT_BORDER}
        dot={SHIFT_DOT}
        label={t('legendShifted')}
      />

      {/* Mixed sources (corner dots only) */}
      <LegendMixedChip label={t('legendMixed')} />
    </div>
  );
}

// ── Sub-components ────────────────────────────────────────────────────────────

function LegendChip({
  bg,
  border,
  label,
  dot,
}: {
  bg: string;
  border: string;
  label: string;
  dot?: string;
}) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        aria-hidden="true"
        className="relative inline-flex h-4 w-6 shrink-0 rounded-sm"
        style={{
          backgroundColor: bg,
          boxShadow: `inset 0 0 0 1px ${border}`,
        }}
      >
        {dot && (
          <span
            className="absolute top-0.5 right-0.5 h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: dot }}
          />
        )}
      </span>
      <span>{label}</span>
    </span>
  );
}

function LegendMixedChip({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        aria-hidden="true"
        className="relative inline-flex h-4 w-6 shrink-0 rounded-sm border border-border/40 bg-transparent"
      >
        <span className="absolute top-0.5 right-0.5 flex gap-[2px]">
          {MIXED_DOTS.map((src) => (
            <span
              key={src}
              className="h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: SOURCE_COLORS[src].dot }}
            />
          ))}
        </span>
      </span>
      <span>{label}</span>
    </span>
  );
}
