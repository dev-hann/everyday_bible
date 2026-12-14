import { Separator } from '../components/ui/separator';

interface VerseTextProps {
  /** The number of the verse, as its chapter numbers it. */
  number: number;
  text: string;
}

/** One verse of the Bible: its number over a line, and its text under it, there to be selected and copied. */
export function VerseText({ number, text }: VerseTextProps) {
  return (
    <div className="mb-3">
      <div className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
        <span>{number}</span>
        <Separator className="flex-1" />
      </div>
      <p className="pt-1 text-base leading-relaxed select-text">{text}</p>
    </div>
  );
}
