import { Skeleton } from '@/components/ui/skeleton';

export function GlMatrixSkeleton() {
  return (
    <div className="overflow-hidden rounded-lg border bg-card p-2">
      {/* Header row */}
      <Skeleton className="mb-2 h-7 w-full" />
      {/* Data rows */}
      <div className="space-y-1.5">
        {Array.from({ length: 18 }).map((_, i) => (
          <Skeleton
            key={i}
            className="h-7 w-full"
            style={{ opacity: 1 - i * 0.03 }}
          />
        ))}
      </div>
    </div>
  );
}
