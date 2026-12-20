"use client";

import { useEffect, useRef, useState } from "react";
import { formatRef, type Lang } from "@/lib/books";
import { useI18n, useLocale, type TKey } from "@/lib/i18n";
import { addNote, deleteNote, updateNote } from "@/lib/notes-store";
import { kindColor, NOTE_KINDS, type Note, type NoteKind } from "@/lib/types";
import { showToast } from "./Toaster";

export function KindPicker({ value, onChange }: { value: NoteKind; onChange: (k: NoteKind) => void }) {
  const { t } = useI18n();
  return (
    <div className="kinds" role="radiogroup">
      {NOTE_KINDS.map((k) => (
        <button
          key={k}
          type="button"
          role="radio"
          aria-checked={value === k}
          className={value === k ? "kind active" : "kind"}
          style={{ "--k": kindColor(k) } as React.CSSProperties}
          onClick={() => onChange(k)}
        >
          <i /> {t(`kind_${k}` as TKey)}
        </button>
      ))}
    </div>
  );
}

function NoteCard({ note }: { note: Note }) {
  const { t } = useI18n();
  const locale = useLocale();
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(note.text);
  const [kind, setKind] = useState(note.kind);

  const save = async () => {
    if (!text.trim()) return;
    await updateNote(note.id, { text: text.trim(), kind });
    setEditing(false);
    showToast(t("saved"));
  };

  return (
    <li className="note-card" style={{ "--k": kindColor(note.kind) } as React.CSSProperties}>
      <div className="note-meta">
        <span className="note-kind">
          <i /> {t(`kind_${note.kind}` as TKey)}
        </span>
        <time>{new Date(note.createdAt).toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" })}</time>
      </div>
      {editing ? (
        <>
          <KindPicker value={kind} onChange={setKind} />
          <textarea className="textarea" value={text} onChange={(e) => setText(e.target.value)} rows={4} autoFocus />
          <div className="row">
            <button className="btn primary" onClick={save} disabled={!text.trim()}>
              {t("save")}
            </button>
            <button
              className="btn"
              onClick={() => {
                setEditing(false);
                setText(note.text);
                setKind(note.kind);
              }}
            >
              {t("cancel")}
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="note-text">{note.text}</p>
          <div className="row small">
            <button className="link" onClick={() => setEditing(true)}>
              {t("edit")}
            </button>
            <button
              className="link danger"
              onClick={() => {
                if (confirm(t("deleteConfirm"))) void deleteNote(note.id);
              }}
            >
              {t("delete")}
            </button>
          </div>
        </>
      )}
    </li>
  );
}

interface Props {
  tr: Lang;
  book: string;
  chapter: number;
  verse: number;
  verseText: string;
  notes: Note[];
  onClose: () => void;
}

export function NotePanel({ tr, book, chapter, verse, verseText, notes, onClose }: Props) {
  const { t, lang } = useI18n();
  const [kind, setKind] = useState<NoteKind>("thought");
  const [text, setText] = useState("");
  const areaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setText("");
    areaRef.current?.focus({ preventScroll: true });
  }, [tr, book, chapter, verse]);

  const submit = async () => {
    const value = text.trim();
    if (!value) return;
    await addNote({ tr, book, chapter, verse, kind, text: value });
    setText("");
    showToast(t("saved"));
  };

  return (
    <div className="panel-inner">
      <div className="panel-head">
        <div>
          <div className="eyebrow">{t("revelation")}</div>
          <h2 className="panel-ref">{formatRef(book, chapter, verse, lang)}</h2>
        </div>
        <button className="chip" onClick={onClose} aria-label={t("close")}>
          ✕
        </button>
      </div>
      <blockquote className="quote">{verseText}</blockquote>

      <div className="composer">
        <div className="eyebrow">{t("newNote")}</div>
        <KindPicker value={kind} onChange={setKind} />
        <textarea
          ref={areaRef}
          className="textarea"
          value={text}
          rows={5}
          placeholder={t("placeholder")}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) void submit();
          }}
        />
        <button className="btn primary" onClick={submit} disabled={!text.trim()}>
          {t("save")}
        </button>
      </div>

      {notes.length > 0 && (
        <div className="notes-list">
          <div className="eyebrow">{t("notesOnVerse")}</div>
          <ul>
            {[...notes]
              .sort((a, b) => b.createdAt - a.createdAt)
              .map((n) => (
                <NoteCard key={n.id} note={n} />
              ))}
          </ul>
        </div>
      )}
    </div>
  );
}
