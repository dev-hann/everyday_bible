import { cn } from 'cn';

interface SegmentedProps<T extends string> {
  /** What is chosen, for a screen reader. */
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}

/** A choice among a few, as one row of buttons: the one chosen is marked. */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: SegmentedProps<T>) {
  return (
    <div role="radiogroup" aria-label={label} className="flex shrink-0 rounded-lg bg-muted p-0.5">
      {options.map((option) => {
        const chosen = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={chosen}
            className={cn(
              'min-h-11 min-w-11 rounded-md px-2.5 text-sm transition-colors',
              chosen
                ? 'bg-background font-medium text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground active:bg-muted/60'
            )}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
