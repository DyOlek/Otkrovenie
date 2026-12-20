import { BOOKS_DATA } from "./books.generated";

export type Lang = "ru" | "en" | "de";

export const LANGS: Lang[] = ["ru", "en", "de"];

/** Short names of the bundled translations, shown next to references. */
export const TR_SHORT: Record<Lang, string> = { ru: "СП", en: "KJV", de: "L1912" };

export interface Book {
  id: string;
  index: number;
  ru: string;
  en: string;
  de: string;
  chapters: Record<Lang, number>;
  testament: "old" | "new";
}

const NEW_TESTAMENT_START = 39;

export const BOOKS: Book[] = BOOKS_DATA.map((b, index) => ({
  id: b.id,
  index,
  ru: b.ru,
  en: b.en,
  de: b.de,
  chapters: { ru: b.chapters.ru, en: b.chapters.en, de: b.chapters.de },
  testament: index < NEW_TESTAMENT_START ? "old" : "new",
}));

const BY_ID = new Map(BOOKS.map((b) => [b.id, b]));

export function getBook(id: string): Book | undefined {
  return BY_ID.get(id);
}

export function bookName(id: string, lang: Lang): string {
  return BY_ID.get(id)?.[lang] ?? id;
}

export function chapterCount(id: string, lang: Lang): number {
  return BY_ID.get(id)?.chapters[lang] ?? 1;
}

export function formatRef(book: string, chapter: number, verse: number, lang: Lang): string {
  return `${bookName(book, lang)} ${chapter}:${verse}`;
}
