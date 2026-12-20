import { BOOKS, type Lang } from "./books";
import { NOTE_KINDS, type Note, type NoteKind } from "./types";

export const DAY = 86_400_000;

export function hash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967296;
}

export function mulberry32(seed: number) {
  let a = Math.floor(seed * 4294967296) || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 0..1 — how deep the reflection is, judged by length. */
export function noteWeight(note: Note): number {
  return Math.min(1, note.text.trim().length / 500);
}

export const startOfDay = (ts: number) => {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

export function uniqueDays(notes: Note[]): number {
  return new Set(notes.map((n) => startOfDay(n.createdAt))).size;
}

export function noteHref(n: Pick<Note, "tr" | "book" | "chapter" | "verse">): string {
  return `/?t=${n.tr}&b=${n.book}&c=${n.chapter}&v=${n.verse}`;
}

const DEMO_TEXTS = {
  ru: [
    "Это напоминает мне, что порядок всегда начинается со Слова.",
    "Господи, научи меня доверять, когда я не вижу пути.",
    "Почему так трудно ждать? Что Ты хочешь сказать мне в этом молчании?",
    "Благодарю за этот день, за тишину утра и за людей рядом.",
    "Милость нова каждое утро. Сегодня я особенно ясно это почувствовал, и мне захотелось записать это надолго, чтобы потом перечитывать в трудные дни.",
    "Смирение — не слабость, а правильное место сердца.",
    "Прости меня за поспешные слова. Дай мне слышать прежде, чем говорить.",
  ],
  en: [
    "This reminds me that order always begins with the Word.",
    "Lord, teach me to trust when I cannot see the way.",
    "Why is waiting so hard? What are You saying to me in this silence?",
    "Thank You for this day, for the quiet morning and the people beside me.",
    "Mercy is new every morning. Today I felt it especially clearly, and I wanted to write it down at length so I can reread it on hard days.",
    "Humility is not weakness but the right place of the heart.",
    "Forgive my hasty words. Let me listen before I speak.",
  ],
  de: [
    "Das erinnert mich daran, dass Ordnung immer mit dem Wort beginnt.",
    "Herr, lehre mich zu vertrauen, wenn ich den Weg nicht sehe.",
    "Warum ist Warten so schwer? Was sagst du mir in diesem Schweigen?",
    "Danke für diesen Tag, für die stille Morgenstunde und die Menschen neben mir.",
    "Seine Gnade ist jeden Morgen neu. Heute habe ich das besonders deutlich gespürt und wollte es ausführlich aufschreiben, um es an schweren Tagen wieder zu lesen.",
    "Demut ist keine Schwäche, sondern der rechte Platz des Herzens.",
    "Vergib mir meine vorschnellen Worte. Lass mich hören, bevor ich spreche.",
  ],
};

export function demoNotes(lang: Lang, now = Date.now()): Note[] {
  const rnd = mulberry32(0.4242);
  const texts = DEMO_TEXTS[lang];
  const out: Note[] = [];
  const kinds: NoteKind[] = NOTE_KINDS;
  for (let d = 300; d >= 0; d--) {
    // growing habit: more frequent entries toward the present
    const chance = 0.18 + (1 - d / 300) * 0.5;
    if (rnd() > chance) continue;
    const count = 1 + Math.floor(rnd() * (rnd() > 0.8 ? 4 : 2));
    for (let i = 0; i < count; i++) {
      const book = BOOKS[Math.floor(rnd() * BOOKS.length)];
      const base = texts[Math.floor(rnd() * texts.length)];
      const text = rnd() > 0.7 ? `${base} ${texts[Math.floor(rnd() * texts.length)]}` : base;
      const ts = startOfDay(now - d * DAY) + (6 + rnd() * 16) * 3_600_000;
      out.push({
        id: `demo-${d}-${i}`,
        tr: lang,
        book: book.id,
        chapter: 1 + Math.floor(rnd() * Math.min(10, book.chapters.ru)),
        verse: 1 + Math.floor(rnd() * 12),
        kind: kinds[Math.floor(rnd() * kinds.length)],
        text,
        createdAt: Math.min(ts, now),
        updatedAt: Math.min(ts, now),
      });
    }
  }
  return out.sort((a, b) => a.createdAt - b.createdAt);
}
