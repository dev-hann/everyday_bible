interface VerseTextProps {
  /** The number of the verse, as its chapter numbers it. */
  number: number;
  text: string;
}

/**
 * One verse of the Bible: its number small before its text, so that the text reads on,
 * and is selected and copied without the number. What the reader chose for reading says
 * how the verses follow one another, in what letter and with what leading (`index.css`).
 */
export function VerseText({ number, text }: VerseTextProps) {
  return (
    <p className="verse font-reading select-text">
      <span className="mr-1.5 align-super text-[length:max(0.65em,10px)] leading-none font-medium text-muted-foreground select-none">
        {number}
      </span>
      {text}
    </p>
  );
}
