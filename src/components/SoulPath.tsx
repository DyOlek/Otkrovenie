"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useI18n, type TKey } from "@/lib/i18n";
import { useNotes } from "@/lib/notes-store";
import { demoNotes, noteHref, uniqueDays } from "@/lib/viz";
import type { Note } from "@/lib/types";
import { Constellation } from "./viz/Constellation";
import { River } from "./viz/River";
import { Tree } from "./viz/Tree";

type Mode = "constellation" | "river" | "tree";

const MODES: { id: Mode; key: TKey; icon: string }[] = [
  { id: "constellation", key: "vizConstellation", icon: "✦" },
  { id: "river", key: "vizRiver", icon: "≈" },
  { id: "tree", key: "vizTree", icon: "❦" },
];

export function SoulPath() {
  const { t, lang } = useI18n();
  const router = useRouter();
  const { notes: real, ready } = useNotes();
  const [mode, setMode] = useState<Mode>("constellation");
  const [demo, setDemo] = useState(false);

  const demoData = useMemo(() => (demo ? demoNotes(lang) : []), [demo, lang]);
  const notes = demo ? demoData : real;
  const open = (n: Note) => router.push(noteHref(n));

  return (
    <div className="page path-page">
      <div className="page-head">
        <div>
          <h1 className="page-title">{t("pathTitle")}</h1>
          <p className="muted">{t("pathSubtitle")}</p>
        </div>
        <div className="stats">
          <div>
            <b>{notes.length}</b> {t("notesCount")}
          </div>
          <div>
            <b>{uniqueDays(notes)}</b> {t("days")}
          </div>
        </div>
      </div>

      <div className="viz-tabs">
        <div className="seg">
          {MODES.map((m) => (
            <button key={m.id} className={mode === m.id ? "seg-btn active" : "seg-btn"} onClick={() => setMode(m.id)}>
              <span aria-hidden>{m.icon}</span> {t(m.key)}
            </button>
          ))}
        </div>
        <button className={demo ? "chip active" : "chip"} onClick={() => setDemo((d) => !d)}>
          {t("demo")}
        </button>
      </div>
      {demo && <p className="muted small">{t("demoOn")}</p>}

      {notes.length === 0 ? (
        <div className="empty">
          {ready && (
            <>
              <p>{t("emptyPath")}</p>
              <Link href="/" className="btn primary">
                {t("goRead")}
              </Link>
            </>
          )}
        </div>
      ) : (
        <>
          {mode === "constellation" && <Constellation key={`c-${demo}`} notes={notes} onOpen={open} />}
          {mode === "river" && <River key={`r-${demo}`} notes={notes} />}
          {mode === "tree" && <Tree key={`t-${demo}`} notes={notes} onOpen={open} />}
        </>
      )}
    </div>
  );
}
