import { Skeleton } from '@/components/ui/skeleton';

export function CalendarSkeleton() {
  return (
    <div className="space-y-2">
      {/* month header */}
      <Skeleton className="h-4 w-32" />
      {/* 7-col grid: header row + 5 weeks */}
      <div className="grid grid-cols-7 gap-1">
        {/* day name headers */}
        {Array.from({ length: 7 }).map((_, i) => (
          <Skeleton key={`h-${i}`} className="h-4 rounded" />
        ))}
        {/* day cells: 5 rows × 7 cols = 35 */}
        {Array.from({ length: 35 }).map((_, i) => (
          <Skeleton key={`d-${i}`} className="h-14 rounded-md" />
        ))}
      </div>
    </div>
  );
}
