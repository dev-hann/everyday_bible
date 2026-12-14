import { LoaderCircle } from 'lucide-react';

/** What is shown while something is read: the page stays where it is, and nothing jumps. */
export function Loading() {
  return (
    <div
      role="status"
      aria-label="불러오는 중"
      className="flex min-h-[60vh] items-center justify-center"
    >
      <LoaderCircle
        aria-hidden="true"
        className="size-8 animate-spin text-primary motion-reduce:animate-none"
      />
    </div>
  );
}
