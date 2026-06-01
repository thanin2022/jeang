import { Skeleton } from '@/components/ui/skeleton';

// Skeleton ความสูง h-44 ตรงกับ ResponsiveContainer จริง
export function WaterfallSkeleton() {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-4">
        <Skeleton className="h-3 w-12" />
        <Skeleton className="h-3 w-12" />
        <Skeleton className="h-3 w-16" />
      </div>
      <div className="flex items-end justify-between gap-1 h-44 px-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton
            key={i}
            className="flex-1"
            style={{ height: `${40 + ((i * 17) % 50)}%` }}
          />
        ))}
      </div>
    </div>
  );
}
