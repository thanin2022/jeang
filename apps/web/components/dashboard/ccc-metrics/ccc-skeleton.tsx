import { Skeleton } from '@/components/ui/skeleton';

export function CccSkeleton() {
  return (
    <div className="space-y-2">
      {/* date header */}
      <Skeleton className="h-3 w-32" />
      {/* 2×2 grid */}
      <div className="grid grid-cols-2 gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="rounded-lg border bg-card p-3 space-y-2">
            <Skeleton className="h-3 w-12" />
            <Skeleton className="h-8 w-16" />
            <Skeleton className="h-1.5 w-full rounded-full" />
            <Skeleton className="h-3 w-24" />
          </div>
        ))}
      </div>
    </div>
  );
}
