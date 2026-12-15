import { Skeleton } from '../components/ui/skeleton';

/** How much of the line each coming verse takes, in percent: the shape of a chapter, so that nothing jumps when it is there. */
const LINES = [100, 92, 100, 58, 96, 84, 100, 66, 90, 100, 74, 94] as const;

/** What is shown while a chapter is read: the shape of what comes, in place of it. */
export function Loading() {
  return (
    <div role="status" aria-label="불러오는 중" className="flex flex-col gap-6 pt-1">
      {LINES.map((width, at) => (
        <div key={at} aria-hidden="true" className="flex flex-col gap-2">
          <Skeleton className="h-3 w-5" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4" style={{ width: `${width}%` }} />
        </div>
      ))}
    </div>
  );
}
