import { Skeleton } from '@/components/ui/skeleton';

export function FxSkeleton() {
  return (
    <div className="space-y-3">
      {/* date header */}
      <Skeleton className="h-3 w-32" />
      {/* 4 currency rows */}
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="flex items-center justify-between py-1">
          <div className="flex items-center gap-2">
            <Skeleton className="h-5 w-5 rounded-sm" />
            <Skeleton className="h-4 w-20" />
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-10 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  );
}
