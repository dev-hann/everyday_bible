import type { BibleBook, VersePlace } from './bible';

/** A letter or a digit: what a search looks through. Whitespace, punctuation and the rest are nothing to it. */
const KEPT = /[\p{L}\p{N}]/u;

/** A search looks for at least this many letters: a single one finds too much to be of use. */
const LEAST = 2;

/**
 * Every verse of the Bible, in its order: where it is, its text, and the letters and digits of
 * that text in lower case, to be looked through.
 */
export interface IndexedVerse extends VersePlace {
  text: string;
  letters: string;
}

/** A part of a text: from `from`, up to but not including `to`. */
export interface TextRange {
  from: number;
  to: number;
}

/** A verse a search found, and every place in its text where what was looked for is. */
export interface VerseHit extends VersePlace {
  text: string;
  matches: readonly TextRange[];
}

/** The letters and digits of `text`, in lower case: what a search looks through, and what it looks for. */
export function lettersOf(text: string): string {
  return (
    text
      .normalize('NFC')
      .match(/[\p{L}\p{N}]+/gu)
      ?.join('')
      .toLowerCase() ?? ''
  );
}

/** Every verse of the Bible as it can be searched. Made once the books are read. */
export function indexVerses(books: readonly BibleBook[]): IndexedVerse[] {
  return books.flatMap((book, bookIndex) =>
    book.chapters.flatMap((chapter) =>
      chapter.verses.map((verse, at) => {
        const text = verse.normalize('NFC');
        return {
          bookIndex,
          chapterNumber: chapter.number,
          verseNumber: at + 1,
          text,
          letters: lettersOf(text),
        };
      })
    )
  );
}

/**
 * The verses with `query` in them, in the order of the Bible. Whitespace, punctuation and letter
 * case are nothing to a search, in the query as in the text.
 */
export function searchVerses(verses: readonly IndexedVerse[], query: string): VerseHit[] {
  const needle = lettersOf(query);
  if (needle.length < LEAST) return [];
  const hits: VerseHit[] = [];
  for (const verse of verses) {
    if (!verse.letters.includes(needle)) continue;
    hits.push({
      bookIndex: verse.bookIndex,
      chapterNumber: verse.chapterNumber,
      verseNumber: verse.verseNumber,
      text: verse.text,
      matches: rangesOf(verse.text, verse.letters, needle),
    });
  }
  return hits;
}

/** Every place in `text` where the letters of `needle` are: from its first letter to the end of its last. */
function rangesOf(text: string, letters: string, needle: string): TextRange[] {
  const ranges: TextRange[] = [];
  for (let at = letters.indexOf(needle); at !== -1; at = letters.indexOf(needle, at + 1)) {
    const from = placeOfLetter(text, at);
    let to = placeOfLetter(text, at + needle.length);
    while (to > from && !KEPT.test(text[to - 1] ?? '')) to -= 1;
    ranges.push({ from, to });
  }
  return ranges;
}

/**
 * Where the letter number `at` of `text` is in `text` itself: the search goes through its letters,
 * and what it finds has to be pointed out where it is written. The end of the text once every
 * letter is before it.
 */
function placeOfLetter(text: string, at: number): number {
  let letters = 0;
  let place = 0;
  for (const char of text) {
    if (KEPT.test(char)) {
      if (letters === at) return place;
      letters += char.toLowerCase().length;
    }
    place += char.length;
  }
  return text.length;
}
