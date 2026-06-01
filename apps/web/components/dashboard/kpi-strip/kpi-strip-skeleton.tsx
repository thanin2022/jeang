import { Skeleton } from '@/components/ui/skeleton';

// Skeleton สูง/กว้างตรงกับ KpiCard จริง — ป้องกัน layout shift
export function KpiStripSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
      {Array.from({ length: 5 }).map((_, i) => (
        <div
          key={i}
          className="rounded-lg bg-card p-4 shadow-sm border border-l-4 border-l-muted"
        >
          <Skeleton className="h-3 w-24" />
          <Skeleton className="mt-3 h-7 w-32" />
          <Skeleton className="mt-2 h-3 w-28" />
        </div>
      ))}
    </div>
  );
}
