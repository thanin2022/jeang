'use client';

// Recharts ต้องเป็น Client Component — ไม่ SSR
import { useTranslations } from 'next-intl';
import {
  ComposedChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import type { Waterfall } from '@cashflow/shared-types';
import { useCashflowWaterfall } from '@/lib/queries/useCashflowWaterfall';
import { useScenario } from '@/contexts/scenario-context';
import { WaterfallSkeleton } from './waterfall-skeleton';
import { WaterfallTooltip } from './waterfall-tooltip';
import { WidgetError } from '@/components/shared/widget-error';
import type { WaterfallSeriesPoint } from './waterfall.types';

// กำหนดสีแต่ละ step type ด้วย CSS variable — theme-aware
function getBarColor(type: WaterfallSeriesPoint['type']): string {
  switch (type) {
    case 'START':
    case 'END':
      return 'hsl(var(--chart-1))';  // brand navy
    case 'INFLOW':
      return 'hsl(var(--chart-2))';  // teal/green
    case 'OUTFLOW':
      return 'hsl(var(--destructive))';
    default:
      return 'hsl(var(--muted-foreground))';
  }
}

function LegendDot({ colorClass, label }: { colorClass: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={`h-2 w-2 rounded-sm ${colorClass}`} />
      <span>{label}</span>
    </span>
  );
}

export function WaterfallChart() {
  const t = useTranslations('Waterfall');
  const { scenario } = useScenario();
  // scenario จาก Context — เมื่อ user เปลี่ยน scenario, query จะ refetch ด้วย key ใหม่
  const query = useCashflowWaterfall(scenario);

  if (query.isLoading) return <WaterfallSkeleton />;
  if (query.isError || !query.data) {
    return <WidgetError onRetry={() => void query.refetch()} />;
  }

  const waterfall = query.data.data as Waterfall;

  // เรียง steps ตาม order แล้ว map เป็น series data สำหรับ Recharts
  const chartData: WaterfallSeriesPoint[] = [...waterfall.steps]
    .sort((a, b) => a.order - b.order)
    .map((step) => ({
      label: step.label,
      value: step.value,
      type: step.type,
    }));

  return (
    <div className="space-y-2" aria-label={t('title')}>
      {/* Legend */}
      <div className="flex flex-wrap items-center gap-4 text-[10px] text-muted-foreground">
        <LegendDot colorClass="bg-[hsl(var(--chart-2))]" label={t('legendInflow')} />
        <LegendDot colorClass="bg-destructive" label={t('legendOutflow')} />
        <LegendDot colorClass="bg-[hsl(var(--chart-1))]" label={t('legendBalance')} />
      </div>

      {/* Chart */}
      <div className="h-44 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={chartData} margin={{ top: 8, right: 4, left: 4, bottom: 0 }}>
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="hsl(var(--border))"
              vertical={false}
            />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fontSize: 9, fill: 'hsl(var(--muted-foreground))' }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v: number) =>
                Math.abs(v) >= 1_000_000
                  ? `${(v / 1_000_000).toFixed(0)}M`
                  : `${(v / 1_000).toFixed(0)}K`
              }
              width={40}
            />
            <Tooltip
              content={<WaterfallTooltip />}
              cursor={{ fill: 'hsl(var(--muted))', opacity: 0.5 }}
            />
            <Bar dataKey="value" radius={[3, 3, 0, 0]} maxBarSize={48}>
              {chartData.map((entry, i) => (
                <Cell key={i} fill={getBarColor(entry.type)} />
              ))}
            </Bar>
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
