import { LANGS, type Lang } from "./books";

export type NoteKind = "thought" | "prayer" | "question" | "gratitude";

export const NOTE_KINDS: NoteKind[] = ["thought", "prayer", "question", "gratitude"];

export interface Note {
  id: string;
  /** Translation whose chapter/verse numbering the reference uses (Psalm numbering differs between them). */
  tr: Lang;
  book: string;
  chapter: number;
  verse: number;
  kind: NoteKind;
  text: string;
  createdAt: number;
  updatedAt: number;
}

export const kindColor = (kind: NoteKind) => `var(--kind-${kind})`;

/** Accepts backups from before `tr` existed (they used the Synodal numbering). */
export function parseNote(value: unknown): Note | null {
  const n = value as Note;
  if (!n || typeof n !== "object") return null;
  const note = { ...n, tr: LANGS.includes(n.tr) ? n.tr : "ru" } as Note;
  return isNote(note) ? note : null;
}

export function isNote(value: unknown): value is Note {
  const n = value as Note;
  return (
    !!n &&
    LANGS.includes(n.tr) &&
    typeof n.id === "string" &&
    typeof n.book === "string" &&
    Number.isFinite(n.chapter) &&
    Number.isFinite(n.verse) &&
    NOTE_KINDS.includes(n.kind) &&
    typeof n.text === "string" &&
    Number.isFinite(n.createdAt) &&
    Number.isFinite(n.updatedAt)
  );
}
