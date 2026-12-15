import { cn } from 'cn';

interface VerseTextProps {
  /** The number of the verse, as its chapter numbers it. */
  number: number;
  text: string;
  /** Whether it is pointed out: the reader was taken to it by name. */
  marked?: boolean;
}

/**
 * One verse of the Bible: its number small before its text, so that the text reads on,
 * and is selected and copied without the number. What the reader chose for reading says
 * how the verses follow one another, in what letter and with what leading (`index.css`).
 */
export function VerseText({ number, text, marked = false }: VerseTextProps) {
  return (
    <p
      className={cn(
        'verse font-reading select-text transition-colors duration-700',
        marked && '-mx-2 rounded-md bg-primary/15 px-2'
      )}
    >
      <span className="mr-1.5 align-super text-[length:max(0.65em,10px)] leading-none font-medium text-muted-foreground select-none">
        {number}
      </span>
      {text}
    </p>
  );
}
