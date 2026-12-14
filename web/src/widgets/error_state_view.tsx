import { CircleAlert } from 'lucide-react';
import { cn } from 'cn';
import { Button } from '../components/ui/button';

interface ErrorStateViewProps {
  message: string;
  onRetry?: () => void;
  /** In a card among other things, and not on a page of its own: as high as its content. */
  compact?: boolean;
}

export function ErrorStateView({ message, onRetry, compact = false }: ErrorStateViewProps) {
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-center justify-center gap-4 p-6 text-center',
        !compact && 'min-h-[60vh]'
      )}
    >
      <CircleAlert aria-hidden="true" className="size-12 text-destructive" />
      <p className="text-muted-foreground">{message}</p>
      {onRetry && (
        <Button type="button" variant="outline" className="h-11" onClick={onRetry}>
          다시 시도
        </Button>
      )}
    </div>
  );
}
