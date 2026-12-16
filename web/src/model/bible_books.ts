import type { BibleBook } from './bible';

/**
 * What else a book of the Bible is called, to find it by: how Korean readers name it for short,
 * and its name in English. By the key of the book in the Bible.
 */
export const ALSO_CALLED: Readonly<Record<string, readonly string[]>> = {
  GEN: ['창', '창기', 'Genesis'],
  EXO: ['출', '출애', 'Exodus'],
  LEV: ['레', 'Leviticus'],
  NUM: ['민', 'Numbers'],
  DEU: ['신명', 'Deuteronomy'],
  JOS: ['여호', 'Joshua'],
  JDG: ['삿', '사사', 'Judges'],
  RUT: ['룻', 'Ruth'],
  '1SA': ['삼상', '사무엘기상', '1 Samuel', 'Samuel'],
  '2SA': ['삼하', '사무엘기하', '2 Samuel'],
  '1KI': ['왕상', '열상', '1 Kings', 'Kings'],
  '2KI': ['왕하', '열하', '2 Kings'],
  '1CH': ['대상', '역상', '1 Chronicles', 'Chronicles'],
  '2CH': ['대하', '역하', '2 Chronicles'],
  EZR: ['스', 'Ezra'],
  NEH: ['느', 'Nehemiah'],
  EST: ['에더', 'Esther'],
  JOB: ['욥', 'Job'],
  PSA: ['시', 'Psalms', 'Psalm'],
  PRO: ['잠', 'Proverbs'],
  ECC: ['전', 'Ecclesiastes'],
  SNG: ['아가서', '아', 'Song of Solomon', 'Song of Songs'],
  ISA: ['사', '사야', 'Isaiah'],
  JER: ['렘', 'Jeremiah'],
  LAM: ['애가', '애', 'Lamentations'],
  EZK: ['겔', 'Ezekiel'],
  DAN: ['단', 'Daniel'],
  HOS: ['호', 'Hosea'],
  JOL: ['욜', 'Joel'],
  AMO: ['암', 'Amos'],
  OBA: ['옵', 'Obadiah'],
  JON: ['욘', 'Jonah'],
  MIC: ['미', '미가서', 'Micah'],
  NAM: ['나', 'Nahum'],
  HAB: ['합', '하박', 'Habakkuk'],
  ZEP: ['습', 'Zephaniah'],
  HAG: ['학', 'Haggai'],
  ZEC: ['슥', 'Zechariah'],
  MAL: ['말', 'Malachi'],
  MAT: ['마태', '마', 'Matthew'],
  MRK: ['마가', '막', 'Mark'],
  LUK: ['눅', 'Luke'],
  JHN: ['요한', '요', 'John'],
  ACT: ['행', 'Acts'],
  ROM: ['롬', 'Romans'],
  '1CO': ['고전', '고린도전', '1 Corinthians'],
  '2CO': ['고후', '고린도후', '2 Corinthians'],
  GAL: ['갈', 'Galatians'],
  EPH: ['엡', 'Ephesians'],
  PHP: ['빌', 'Philippians'],
  COL: ['골', 'Colossians'],
  '1TH': ['살전', '데살로니가전', '1 Thessalonians'],
  '2TH': ['살후', '데살로니가후', '2 Thessalonians'],
  '1TI': ['딤전', '딤모데전', '1 Timothy'],
  '2TI': ['딤후', '딤모데후', '2 Timothy'],
  TIT: ['딛', 'Titus'],
  PHM: ['몬', 'Philemon'],
  HEB: ['히', 'Hebrews'],
  JAS: ['약', 'James'],
  '1PE': ['벧전', '베드로전', '1 Peter'],
  '2PE': ['벧후', '베드로후', '2 Peter'],
  '1JN': ['요한1서', '요일', '요1서', '1 John'],
  '2JN': ['요이', '2 John'],
  '3JN': ['요삼', '3 John'],
  JUD: ['유', 'Jude'],
  REV: ['계', '계시록', 'Revelation'],
};

/** Whether `book` is found by `text`: its name has it in it, or another name of it has. Letter case is nothing. */
export function bookIsFound(book: BibleBook, text: string): boolean {
  const sought = text.trim().toLowerCase();
  if (sought === '') return true;
  return (
    book.name.toLowerCase().includes(sought) ||
    (ALSO_CALLED[book.index] ?? []).some((name) => name.toLowerCase().includes(sought))
  );
}

/** Whether `text` is the name of `book`, or another name of it, whole: a query so is a book looked for, and nothing to look for in the verses. Letter case is nothing. */
export function bookIsNamed(book: BibleBook, text: string): boolean {
  const said = text.trim().toLowerCase();
  return (
    said !== '' &&
    (book.name.toLowerCase() === said ||
      (ALSO_CALLED[book.index] ?? []).some((name) => name.toLowerCase() === said))
  );
}

/** The books found by `text`, in the order of the Bible, each with where it is among `books`. */
export function findBooks(
  books: readonly BibleBook[],
  text: string
): { book: BibleBook; index: number }[] {
  return books.flatMap((book, index) => (bookIsFound(book, text) ? [{ book, index }] : []));
}

/**
 * The book of a passage as the Quiet Time API names it (`이사야(Isaiah)`) and numbers it
 * (`Bible_Code`, 1 being 창세기), among `books`: by its name first, then by its number; null for
 * neither. A book is taken only when it has the `chapters` chapters the passage's first verse is in.
 */
export function bookOfPassage(
  books: readonly BibleBook[],
  named: string,
  numbered: number | null,
  chapters: number
): number | null {
  const name = /^([^()]+?)\s*(?:\(([^()]*)\))?\s*$/.exec(named.trim());
  const korean = name?.[1]?.trim() ?? named.trim();
  const english = name?.[2]?.trim().toLowerCase();
  const byName = books.findIndex(
    (book) =>
      book.name === korean ||
      (english !== undefined &&
        english !== '' &&
        (ALSO_CALLED[book.index] ?? []).some((other) => other.toLowerCase() === english))
  );
  for (const index of [byName, numbered === null ? -1 : numbered - 1]) {
    const book = index >= 0 ? books[index] : undefined;
    if (book !== undefined && book.chapters.length >= chapters) return index;
  }
  return null;
}
