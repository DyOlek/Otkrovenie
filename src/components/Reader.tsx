"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { BOOKS, LANGS, TR_SHORT, chapterCount, getBook, bookName, type Lang } from "@/lib/books";
import { loadBook } from "@/lib/bible";
import { findParallel, mapChapter } from "@/lib/parallel";
import { useI18n } from "@/lib/i18n";
import { useNotes } from "@/lib/notes-store";
import { kindColor, type Note } from "@/lib/types";
import { NotePanel } from "./NotePanel";

const POS_KEY = "lr-pos";
const TR_KEY = "lr-tr";
const TR2_KEY = "lr-tr2";

const TR_KEY_LABEL = { ru: "trRu", en: "trEn", de: "trDe" } as const;

const isLang = (v: unknown): v is Lang => LANGS.includes(v as Lang);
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
  const [storedTr2, setStoredTr2] = useState<Lang | null>(null);
  useEffect(() => {
    setStored(readStoredPos());
    const saved = localStorage.getItem(TR_KEY);
    if (isLang(saved)) setStoredTr(saved);
    const saved2 = localStorage.getItem(TR2_KEY);
    if (isLang(saved2)) setStoredTr2(saved2);
  }, []);

  // Translation: explicit URL param > last choice > interface language.
  const paramTr = params.get("t");
  const tr: Lang = isLang(paramTr) ? paramTr : (storedTr ?? lang);
  const tr2: Lang | null = storedTr2 && storedTr2 !== tr ? storedTr2 : null;

  const bookId = paramBook && getBook(paramBook) ? paramBook : stored.b;
  const maxChapter = chapterCount(bookId, tr);
  const chapter = Math.min(Math.max(1, Number(params.get("c") ?? (paramBook ? 1 : stored.c)) || 1), maxChapter);
  const verseParam = Number(params.get("v")) || null;

  const [state, setState] = useState<{ status: "loading" | "ready" | "error"; chapters: string[][] }>({
    status: "loading",
    chapters: [],
  });
  const [parallelBook, setParallelBook] = useState<{ tr: Lang; book: string; chapters: string[][] } | null>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    setState((s) => ({ ...s, status: "loading" }));
    loadBook(tr, bookId)
      .then((chapters) => {
        if (!cancelled) setState({ status: "ready", chapters });
      })
      .catch(() => !cancelled && setState({ status: "error", chapters: [] }));
    return () => {
      cancelled = true;
    };
  }, [tr, bookId]);

  useEffect(() => {
    if (!tr2) return setParallelBook(null);
    let cancelled = false;
    loadBook(tr2, bookId)
      .then((chapters) => !cancelled && setParallelBook({ tr: tr2, book: bookId, chapters }))
      .catch(() => !cancelled && setParallelBook(null));
    return () => {
      cancelled = true;
    };
  }, [tr2, bookId]);

  const verses = useMemo(() => state.chapters[chapter - 1] ?? [], [state.chapters, chapter]);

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

  const changeTranslation = (next: Lang) => {
    if (next === tr) return;
    // choosing the parallel language as the main one swaps the two
    const nextParallel = next === tr2 ? tr : tr2;
    localStorage.setItem(TR_KEY, next);
    setStoredTr(next);
    if (nextParallel) {
      localStorage.setItem(TR2_KEY, nextParallel);
      setStoredTr2(nextParallel);
    }
    const mapped = mapChapter(bookId, tr, next, chapter);
    go(bookId, Math.min(mapped, chapterCount(bookId, next)), null, next);
  };

  const changeParallel = (value: string) => {
    const next = isLang(value) ? value : null;
    if (next) localStorage.setItem(TR2_KEY, next);
    else localStorage.removeItem(TR2_KEY);
    setStoredTr2(next);
  };

  // Following the interface language switches the translation too.
  const prevLang = useRef(lang);
  useEffect(() => {
    if (prevLang.current === lang) return;
    prevLang.current = lang;
    changeTranslation(lang);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang]);

  const parallel = useMemo(() => {
    if (!tr2 || !verseParam || !parallelBook || parallelBook.tr !== tr2 || parallelBook.book !== bookId) return null;
    if (state.status !== "ready") return null;
    return findParallel(bookId, tr, tr2, chapter, verseParam, state.chapters, parallelBook.chapters);
  }, [tr, tr2, bookId, chapter, verseParam, parallelBook, state]);

  const verseCount = verses.length;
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
            onChange={(e) => changeTranslation(e.target.value as Lang)}
            aria-label={t("translation")}
          >
            {LANGS.map((l) => (
              <option key={l} value={l}>
                {t(TR_KEY_LABEL[l])}
              </option>
            ))}
          </select>
          <select
            className="select"
            value={tr2 ?? "none"}
            onChange={(e) => changeParallel(e.target.value)}
            aria-label={t("parallel")}
            title={t("parallel")}
          >
            <option value="none">{t("parallelNone")}</option>
            {LANGS.filter((l) => l !== tr).map((l) => (
              <option key={l} value={l}>
                + {t(TR_KEY_LABEL[l])}
              </option>
            ))}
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
            verses.map((text, i) => {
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
                  {n === verse && parallel && tr2 && (
                    <span className="verse-parallel" lang={tr2}>
                      <b title={parallel.approximate ? t("approxHint") : undefined}>
                        {TR_SHORT[tr2]}
                        {parallel.approximate ? " ≈" : ""}
                      </b>{" "}
                      {parallel.text}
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
              verseText={verses[verse - 1] ?? ""}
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
