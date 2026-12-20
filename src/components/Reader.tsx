"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { BOOKS, chapterCount, getBook, bookName, type Lang } from "@/lib/books";
import { loadBook } from "@/lib/bible";
import { useI18n } from "@/lib/i18n";
import { useNotes } from "@/lib/notes-store";
import { kindColor, type Note } from "@/lib/types";
import { NotePanel } from "./NotePanel";

const POS_KEY = "lr-pos";
const TR_KEY = "lr-tr";
const DEFAULT_POS = { b: "JHN", c: 1 };

function readStoredPos(): { b: string; c: number } {
  try {
    const raw = JSON.parse(localStorage.getItem(POS_KEY) ?? "null");
    if (raw && getBook(raw.b) && Number.isInteger(raw.c)) return raw;
  } catch {
    /* ignore */
  }
  return DEFAULT_POS;
}

function ReaderInner() {
  const { t, lang } = useI18n();
  const router = useRouter();
  const params = useSearchParams();
  const { notes } = useNotes();

  const paramBook = params.get("b");
  const [stored, setStored] = useState(DEFAULT_POS);
  const [storedTr, setStoredTr] = useState<Lang | null>(null);
  useEffect(() => {
    setStored(readStoredPos());
    const tr = localStorage.getItem(TR_KEY);
    if (tr === "ru" || tr === "en") setStoredTr(tr);
  }, []);

  // Translation: explicit URL param > last choice > interface language.
  const paramTr = params.get("t");
  const tr: Lang = paramTr === "ru" || paramTr === "en" ? paramTr : (storedTr ?? lang);

  const bookId = paramBook && getBook(paramBook) ? paramBook : stored.b;
  const maxChapter = chapterCount(bookId, tr);
  const chapter = Math.min(Math.max(1, Number(params.get("c") ?? (paramBook ? 1 : stored.c)) || 1), maxChapter);
  const verseParam = Number(params.get("v")) || null;

  const [state, setState] = useState<{ status: "loading" | "ready" | "error"; verses: string[] }>({
    status: "loading",
    verses: [],
  });
  const scrollerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    setState((s) => ({ ...s, status: "loading" }));
    loadBook(tr, bookId)
      .then((chapters) => {
        if (!cancelled) setState({ status: "ready", verses: chapters[chapter - 1] ?? [] });
      })
      .catch(() => !cancelled && setState({ status: "error", verses: [] }));
    return () => {
      cancelled = true;
    };
  }, [tr, bookId, chapter]);

  useEffect(() => {
    localStorage.setItem(POS_KEY, JSON.stringify({ b: bookId, c: chapter }));
  }, [bookId, chapter]);

  const go = useCallback(
    (b: string, c: number, v?: number | null, translation: Lang = tr) => {
      const q = new URLSearchParams({ t: translation, b, c: String(c) });
      if (v) q.set("v", String(v));
      router.replace(`/?${q.toString()}`, { scroll: false });
    },
    [router, tr],
  );

  // Following the interface language switches the translation too.
  const prevLang = useRef(lang);
  useEffect(() => {
    if (prevLang.current === lang) return;
    prevLang.current = lang;
    localStorage.setItem(TR_KEY, lang);
    setStoredTr(lang);
    const max = chapterCount(bookId, lang);
    go(bookId, Math.min(chapter, max), null, lang);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang]);

  const verseCount = state.verses.length;
  const verse = verseParam && verseParam <= verseCount ? verseParam : null;

  useEffect(() => {
    if (state.status !== "ready") return;
    if (verse) {
      const narrow = window.matchMedia("(max-width: 900px)").matches;
      document.getElementById(`verse-${verse}`)?.scrollIntoView({ block: narrow ? "start" : "center", behavior: "smooth" });
    } else {
      scrollerRef.current?.scrollTo({ top: 0 });
    }
    // only re-scroll when the chapter changes or the first load completes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.status, bookId, chapter]);

  const chapterNotes = useMemo(
    () => notes.filter((n) => n.tr === tr && n.book === bookId && n.chapter === chapter),
    [notes, tr, bookId, chapter],
  );
  const byVerse = useMemo(() => {
    const map = new Map<number, Note[]>();
    chapterNotes.forEach((n) => map.set(n.verse, [...(map.get(n.verse) ?? []), n]));
    return map;
  }, [chapterNotes]);

  const step = (dir: 1 | -1) => {
    const next = chapter + dir;
    if (next >= 1 && next <= maxChapter) return go(bookId, next);
    const book = getBook(bookId)!;
    const other = BOOKS[book.index + dir];
    if (other) go(other.id, dir === 1 ? 1 : chapterCount(other.id, tr));
  };

  const hasPrev = chapter > 1 || (getBook(bookId)?.index ?? 0) > 0;
  const hasNext = chapter < maxChapter || (getBook(bookId)?.index ?? 0) < BOOKS.length - 1;

  return (
    <div className={verse ? "sanctuary with-panel" : "sanctuary"}>
      <section className="word" ref={scrollerRef}>
        <div className="reader-bar">
          <select
            className="select"
            value={bookId}
            onChange={(e) => go(e.target.value, 1)}
            aria-label={t("book")}
          >
            <optgroup label={t("oldTestament")}>
              {BOOKS.filter((b) => b.testament === "old").map((b) => (
                <option key={b.id} value={b.id}>
                  {b[lang]}
                </option>
              ))}
            </optgroup>
            <optgroup label={t("newTestament")}>
              {BOOKS.filter((b) => b.testament === "new").map((b) => (
                <option key={b.id} value={b.id}>
                  {b[lang]}
                </option>
              ))}
            </optgroup>
          </select>
          <select
            className="select select-narrow"
            value={chapter}
            onChange={(e) => go(bookId, Number(e.target.value))}
            aria-label={t("chapter")}
          >
            {Array.from({ length: maxChapter }, (_, i) => (
              <option key={i + 1} value={i + 1}>
                {i + 1}
              </option>
            ))}
          </select>
          <select
            className="select"
            value={tr}
            onChange={(e) => {
              const next = e.target.value as Lang;
              localStorage.setItem(TR_KEY, next);
              setStoredTr(next);
              go(bookId, Math.min(chapter, chapterCount(bookId, next)), null, next);
            }}
            aria-label={t("translation")}
          >
            <option value="ru">{t("trRu")}</option>
            <option value="en">{t("trEn")}</option>
          </select>
          <div className="reader-steps">
            <button className="chip" onClick={() => step(-1)} disabled={!hasPrev} aria-label={t("previous")}>
              ←
            </button>
            <button className="chip" onClick={() => step(1)} disabled={!hasNext} aria-label={t("next")}>
              →
            </button>
          </div>
        </div>

        <article className="scripture">
          <h1 className="chapter-title">
            {bookName(bookId, lang)} <span>{chapter}</span>
          </h1>
          {state.status === "loading" && <p className="muted">{t("loading")}</p>}
          {state.status === "error" && <p className="muted">{t("loadError")}</p>}
          {state.status === "ready" &&
            state.verses.map((text, i) => {
              const n = i + 1;
              const list = byVerse.get(n);
              return (
                <p
                  key={n}
                  id={`verse-${n}`}
                  className={n === verse ? "verse selected" : "verse"}
                  role="button"
                  tabIndex={0}
                  onClick={() => go(bookId, chapter, n === verse ? null : n)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      go(bookId, chapter, n === verse ? null : n);
                    }
                  }}
                >
                  <sup className="verse-num">{n}</sup>
                  {text}
                  {list && (
                    <span className="verse-marks" aria-hidden>
                      {Array.from(new Set(list.map((x) => x.kind))).map((k) => (
                        <i key={k} style={{ background: kindColor(k) }} />
                      ))}
                    </span>
                  )}
                </p>
              );
            })}
          <div className="chapter-end">
            <button className="chip" onClick={() => step(-1)} disabled={!hasPrev}>
              ← {t("previous")}
            </button>
            <button className="chip" onClick={() => step(1)} disabled={!hasNext}>
              {t("next")} →
            </button>
          </div>
        </article>
      </section>

      <AnimatePresence>
        {verse && (
          <motion.aside
            key="panel"
            className="panel"
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 40 }}
            transition={{ duration: 0.28, ease: "easeOut" }}
          >
            <NotePanel
              tr={tr}
              book={bookId}
              chapter={chapter}
              verse={verse}
              verseText={state.verses[verse - 1] ?? ""}
              notes={byVerse.get(verse) ?? []}
              onClose={() => go(bookId, chapter)}
            />
          </motion.aside>
        )}
      </AnimatePresence>
      {!verse && (
        <aside className="panel panel-empty">
          <p>{t("selectVerse")}</p>
        </aside>
      )}
    </div>
  );
}

export function Reader() {
  return (
    <Suspense fallback={null}>
      <ReaderInner />
    </Suspense>
  );
}
