import { Skeleton } from '@/components/ui/skeleton';

export function MatrixSkeleton() {
  return (
    <div className="rounded-lg border bg-card overflow-hidden">
      {/* header row */}
      <div className="flex gap-1 p-2 bg-muted/60 border-b">
        <Skeleton className="h-5 w-32" />
        {Array.from({ length: 13 }).map((_, i) => (
          <Skeleton key={i} className="h-5 flex-1" />
        ))}
      </div>
      {/* data rows */}
      {Array.from({ length: 12 }).map((_, i) => (
        <div key={i} className={`flex gap-1 p-2 border-b ${i % 4 === 0 ? 'bg-muted/30' : ''}`}>
          <Skeleton className={`h-5 ${i % 4 === 0 ? 'w-28' : 'w-40'}`} />
          {Array.from({ length: 13 }).map((_, j) => (
            <Skeleton key={j} className="h-5 flex-1" />
          ))}
        </div>
      ))}
    </div>
  );
}
