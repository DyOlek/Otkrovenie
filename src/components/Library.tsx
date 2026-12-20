"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { BOOKS, formatRef, getBook } from "@/lib/books";
import { useI18n, useLocale, type TKey } from "@/lib/i18n";
import { exportPayload, importNotes, useNotes } from "@/lib/notes-store";
import { kindColor, NOTE_KINDS, type NoteKind } from "@/lib/types";
import { noteHref } from "@/lib/viz";
import { showToast } from "./Toaster";

type Sort = "newest" | "oldest" | "bible";

export function Library() {
  const { t, lang } = useI18n();
  const locale = useLocale();
  const { notes } = useNotes();
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<NoteKind | "all">("all");
  const [book, setBook] = useState("all");
  const [sort, setSort] = useState<Sort>("newest");
  const fileRef = useRef<HTMLInputElement>(null);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = notes.filter(
      (n) =>
        (kind === "all" || n.kind === kind) &&
        (book === "all" || n.book === book) &&
        (!q || n.text.toLowerCase().includes(q)),
    );
    const bibleOrder = (n: (typeof notes)[number]) =>
      (getBook(n.book)?.index ?? 0) * 1e6 + n.chapter * 1e3 + n.verse;
    return filtered.sort((a, b) =>
      sort === "newest" ? b.createdAt - a.createdAt : sort === "oldest" ? a.createdAt - b.createdAt : bibleOrder(a) - bibleOrder(b),
    );
  }, [notes, query, kind, book, sort]);

  const doExport = () => {
    const blob = new Blob([exportPayload()], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `logos-reflect-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const doImport = async (file: File) => {
    try {
      const added = await importNotes(JSON.parse(await file.text()));
      showToast(`${t("importDone")}: ${added}`);
    } catch {
      showToast(t("importError"));
    }
  };

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="page-title">{t("libraryTitle")}</h1>
          <p className="muted small">{t("storageNote")}</p>
        </div>
        <div className="row">
          <button className="btn" onClick={doExport} disabled={notes.length === 0}>
            {t("export")}
          </button>
          <button className="btn" onClick={() => fileRef.current?.click()}>
            {t("import")}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void doImport(f);
              e.target.value = "";
            }}
          />
        </div>
      </div>

      <div className="filters">
        <input className="input grow" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("search")} />
        <select className="select" value={kind} onChange={(e) => setKind(e.target.value as NoteKind | "all")}>
          <option value="all">{t("allKinds")}</option>
          {NOTE_KINDS.map((k) => (
            <option key={k} value={k}>
              {t(`kind_${k}` as TKey)}
            </option>
          ))}
        </select>
        <select className="select" value={book} onChange={(e) => setBook(e.target.value)}>
          <option value="all">{t("allBooks")}</option>
          {BOOKS.map((b) => (
            <option key={b.id} value={b.id}>
              {b[lang]}
            </option>
          ))}
        </select>
        <select className="select" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
          <option value="newest">{t("sortNewest")}</option>
          <option value="oldest">{t("sortOldest")}</option>
          <option value="bible">{t("sortBible")}</option>
        </select>
      </div>

      {list.length === 0 ? (
        <div className="empty">
          <p>{notes.length === 0 ? t("emptyPath") : t("noResults")}</p>
          {notes.length === 0 && (
            <Link href="/" className="btn primary">
              {t("goRead")}
            </Link>
          )}
        </div>
      ) : (
        <ul className="library">
          {list.map((n) => (
            <li key={n.id} className="note-card" style={{ "--k": kindColor(n.kind) } as React.CSSProperties}>
              <div className="note-meta">
                <span className="note-kind">
                  <i /> {t(`kind_${n.kind}` as TKey)}
                </span>
                <time>{new Date(n.createdAt).toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" })}</time>
              </div>
              <p className="note-text">{n.text}</p>
              <Link href={noteHref(n)} className="ref-link">
                {formatRef(n.book, n.chapter, n.verse, lang)} · {n.tr === "ru" ? "СП" : "KJV"} →
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
