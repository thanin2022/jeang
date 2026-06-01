import { Skeleton } from '@/components/ui/skeleton';

// Skeleton ตรงกับ 4 GaugeItem — ป้องกัน layout shift
export function LiquiditySkeleton() {
  return (
    <div className="space-y-2">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="rounded-lg border bg-card/50 p-3">
          <div className="flex items-center justify-between">
            <Skeleton className="h-3 w-32" />
            <Skeleton className="h-4 w-10" />
          </div>
          <Skeleton className="mt-2 h-1 w-full" />
          <Skeleton className="mt-2 h-3 w-3/4" />
        </div>
      ))}
    </div>
  );
}
