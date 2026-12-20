import type { Lang } from "./books";

/**
 * The Synodal text follows the Greek (LXX) psalm numbering, Luther 1912 and KJV follow the Hebrew one.
 * Each group lists the chapters of both schemes that cover the same text.
 */
interface Group {
  lxx: number[];
  heb: number[];
}

const PSALM_GROUPS: Group[] = (() => {
  const groups: Group[] = [];
  const same = (from: number, to: number) => {
    for (let c = from; c <= to; c++) groups.push({ lxx: [c], heb: [c] });
  };
  const shifted = (from: number, to: number) => {
    for (let c = from; c <= to; c++) groups.push({ lxx: [c], heb: [c + 1] });
  };
  same(1, 8);
  groups.push({ lxx: [9], heb: [9, 10] });
  shifted(10, 112);
  groups.push({ lxx: [113], heb: [114, 115] });
  groups.push({ lxx: [114, 115], heb: [116] });
  shifted(116, 145);
  groups.push({ lxx: [146, 147], heb: [147] });
  same(148, 150);
  return groups;
})();

type Scheme = "lxx" | "heb";
const schemeOf = (lang: Lang): Scheme => (lang === "ru" ? "lxx" : "heb");

function findGroup(scheme: Scheme, chapter: number): Group | undefined {
  return PSALM_GROUPS.find((g) => g[scheme].includes(chapter));
}

/** The chapter that opens the same text in another translation (only psalms are numbered differently). */
export function mapChapter(book: string, from: Lang, to: Lang, chapter: number): number {
  if (book !== "PSA" || schemeOf(from) === schemeOf(to)) return chapter;
  const group = findGroup(schemeOf(from), chapter);
  return group ? group[schemeOf(to)][0] : chapter;
}

export interface ParallelVerse {
  text: string;
  /** True when the verse numbering of the two translations visibly disagrees. */
  approximate: boolean;
}

/** Walks `chapters` in order and returns the (chapter, verse) at 1-based position `index` of their concatenation. */
function locate(chapters: number[], data: string[][], index: number): { chapter: number; verse: number } | null {
  let left = index;
  for (const c of chapters) {
    const len = data[c - 1]?.length ?? 0;
    if (left <= len) return { chapter: c, verse: left };
    left -= len;
  }
  return null;
}

/**
 * Finds the verse in `toData` that corresponds to `fromChapter:fromVerse` of `fromData`.
 * Both are whole books of their translation (chapters of verses).
 */
export function findParallel(
  book: string,
  from: Lang,
  to: Lang,
  fromChapter: number,
  fromVerse: number,
  fromData: string[][],
  toData: string[][],
): ParallelVerse | null {
  const pick = (chapter: number, verse: number, approximate: boolean) => {
    const text = toData[chapter - 1]?.[verse - 1];
    return text ? { text, approximate } : null;
  };

  if (book !== "PSA" || schemeOf(from) === schemeOf(to)) {
    const approximate = (fromData[fromChapter - 1]?.length ?? 0) !== (toData[fromChapter - 1]?.length ?? 0);
    return pick(fromChapter, fromVerse, approximate);
  }

  const fromScheme = schemeOf(from);
  const toScheme = schemeOf(to);
  const group = findGroup(fromScheme, fromChapter);
  if (!group) return null;
  const fromChapters = group[fromScheme];
  const toChapters = group[toScheme];

  const total = (chapters: number[], data: string[][]) => chapters.reduce((n, c) => n + (data[c - 1]?.length ?? 0), 0);
  const before = fromChapters.slice(0, fromChapters.indexOf(fromChapter)).reduce((n, c) => n + (fromData[c - 1]?.length ?? 0), 0);
  const fromIndex = before + fromVerse;

  // The Synodal text counts a psalm's title as its own verse(s); Luther and KJV fold it into verse 1.
  const lxxTotal = fromScheme === "lxx" ? total(fromChapters, fromData) : total(toChapters, toData);
  const hebTotal = fromScheme === "lxx" ? total(toChapters, toData) : total(fromChapters, fromData);
  const titleVerses = lxxTotal - hebTotal;
  const toIndex = fromScheme === "lxx" ? Math.max(1, fromIndex - Math.max(0, titleVerses)) : fromIndex + Math.max(0, titleVerses);

  const target = locate(toChapters, toData, toIndex);
  return target ? pick(target.chapter, target.verse, titleVerses < 0 || titleVerses > 2) : null;
}
