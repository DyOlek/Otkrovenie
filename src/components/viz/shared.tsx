"use client";

import { useEffect, useState, type RefObject } from "react";
import { formatRef } from "@/lib/books";
import { useI18n, useLocale, type TKey } from "@/lib/i18n";
import type { Note } from "@/lib/types";

export function useElementSize(ref: RefObject<HTMLElement | null>) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return size;
}

export interface Hover {
  note: Note;
  x: number;
  y: number;
}

export function NoteTip({ hover, width }: { hover: Hover | null; width: number }) {
  const { t, lang } = useI18n();
  const locale = useLocale();
  if (!hover) return null;
  const { note, x, y } = hover;
  const flip = x > width - 260;
  return (
    <div
      className="tip"
      style={{ left: flip ? x - 12 : x + 12, top: y + 12, transform: flip ? "translateX(-100%)" : undefined }}
    >
      <div className="tip-head" style={{ color: `var(--kind-${note.kind})` }}>
        {t(`kind_${note.kind}` as TKey)} · {formatRef(note.book, note.chapter, note.verse, lang)}
      </div>
      <div className="tip-text">{note.text.length > 140 ? `${note.text.slice(0, 140)}…` : note.text}</div>
      <div className="tip-date">{new Date(note.createdAt).toLocaleDateString(locale, { dateStyle: "long" })}</div>
    </div>
  );
}

/** Evenly spaced time ticks with a label format suited to the visible span. */
export function timeTicks(t0: number, t1: number, count: number, locale: string) {
  const span = t1 - t0;
  const day = 86_400_000;
  const opts: Intl.DateTimeFormatOptions =
    span < 2 * day
      ? { hour: "2-digit", minute: "2-digit" }
      : span < 14 * day
        ? { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }
        : span < 90 * day
          ? { day: "numeric", month: "short" }
          : { month: "short", year: "2-digit" };
  return Array.from({ length: count }, (_, i) => {
    const t = t0 + (span * (i + 0.5)) / count;
    return { t, label: new Date(t).toLocaleString(locale, opts) };
  });
}
