import { Skeleton } from '@/components/ui/skeleton';

export function AgingSkeleton() {
  return (
    <div className="space-y-3">
      {/* stacked bar */}
      <Skeleton className="h-6 w-full rounded-full" />
      {/* legend dots */}
      <div className="flex flex-wrap gap-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex items-center gap-1.5">
            <Skeleton className="h-2 w-2 rounded-sm" />
            <Skeleton className="h-3 w-10" />
          </div>
        ))}
      </div>
      {/* partner rows */}
      <div className="space-y-2 pt-1">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="flex items-center justify-between">
            <Skeleton className="h-4 w-32" />
            <div className="flex gap-4">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-4 w-16" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
