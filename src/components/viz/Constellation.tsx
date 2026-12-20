"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useI18n, useLocale, type TKey } from "@/lib/i18n";
import { DAY, hash, mulberry32, noteWeight } from "@/lib/viz";
import type { Note } from "@/lib/types";
import { NoteTip, timeTicks, useElementSize, type Hover } from "./shared";

const PAD = 36;
const RANGES: { key: TKey; days: number | null }[] = [
  { key: "rangeAll", days: null },
  { key: "rangeYear", days: 365 },
  { key: "rangeMonth", days: 30 },
  { key: "rangeWeek", days: 7 },
];

const BACKDROP = (() => {
  const rnd = mulberry32(0.77);
  return Array.from({ length: 110 }, () => ({ x: rnd(), y: rnd(), r: 0.4 + rnd() * 1.1, o: 0.15 + rnd() * 0.45 }));
})();

export function Constellation({ notes, onOpen }: { notes: Note[]; onOpen: (n: Note) => void }) {
  const { t } = useI18n();
  const locale = useLocale();
  const wrapRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const { w, h } = useElementSize(wrapRef);
  const [view, setView] = useState<[number, number] | null>(null);
  const [activeRange, setActiveRange] = useState<number | null>(null);
  const [hover, setHover] = useState<Hover | null>(null);
  const drag = useRef<{ x: number; d: [number, number] } | null>(null);

  const full = useMemo<[number, number]>(() => {
    const now = Date.now();
    const start = Math.min(notes[0].createdAt, now - 14 * DAY);
    const end = Math.max(notes[notes.length - 1].createdAt, now);
    const pad = (end - start) * 0.04;
    return [start - pad, end + pad];
  }, [notes]);

  const [t0, t1] = view ?? full;
  const span = t1 - t0;
  const innerW = Math.max(1, w - PAD * 2);

  // Vertical position is a reflected random walk in chronological order,
  // so a note's place depends only on the notes before it.
  const stars = useMemo(() => {
    let y = 0.5;
    return notes.map((n) => {
      y += (hash(n.id) - 0.5) * 0.55;
      if (y < 0.12) y = 0.24 - y;
      if (y > 0.88) y = 1.76 - y;
      y = Math.min(0.88, Math.max(0.12, y));
      return { note: n, fy: y, weight: noteWeight(n) };
    });
  }, [notes]);

  const xOf = (ts: number) => PAD + ((ts - t0) / span) * innerW;
  const yOf = (fy: number) => 24 + fy * Math.max(0, h - 24 - 44);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = svg.getBoundingClientRect();
      const f = Math.min(1, Math.max(0, (e.clientX - rect.left - PAD) / innerW));
      const cur = view ?? full;
      const curSpan = cur[1] - cur[0];
      const nextSpan = Math.min((full[1] - full[0]) * 3, Math.max(3 * 3_600_000, curSpan * Math.exp(e.deltaY * 0.0015)));
      const anchor = cur[0] + f * curSpan;
      setActiveRange(-1);
      setView([anchor - f * nextSpan, anchor + (1 - f) * nextSpan]);
    };
    svg.addEventListener("wheel", onWheel, { passive: false });
    return () => svg.removeEventListener("wheel", onWheel);
  }, [view, full, innerW]);

  const visible = stars.filter((s) => {
    const x = xOf(s.note.createdAt);
    return x > -60 && x < w + 60;
  });
  const linePoints = visible.map((s) => `${xOf(s.note.createdAt).toFixed(1)},${yOf(s.fy).toFixed(1)}`).join(" ");
  const ticks = timeTicks(t0, t1, Math.max(2, Math.floor(w / 130)), locale);

  const pickRange = (days: number | null) => {
    setActiveRange(days);
    if (days === null) return setView(null);
    const end = Math.max(full[1], Date.now());
    setView([end - days * DAY, end]);
  };

  return (
    <div className="viz-wrap">
      <div className="viz-toolbar">
        <div className="seg">
          {RANGES.map((r) => (
            <button key={r.key} className={activeRange === r.days ? "seg-btn active" : "seg-btn"} onClick={() => pickRange(r.days)}>
              {t(r.key)}
            </button>
          ))}
        </div>
        <span className="muted small">{t("zoomHint")}</span>
      </div>
      <div className="viz sky" ref={wrapRef} onPointerLeave={() => setHover(null)}>
        <svg
          ref={svgRef}
          width={w}
          height={h}
          className="svg-fill grab"
          onPointerDown={(e) => {
            drag.current = { x: e.clientX, d: [t0, t1] };
            (e.currentTarget as SVGSVGElement).setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (!drag.current) return;
            const dt = ((e.clientX - drag.current.x) / innerW) * (drag.current.d[1] - drag.current.d[0]);
            setActiveRange(-1);
            setView([drag.current.d[0] - dt, drag.current.d[1] - dt]);
          }}
          onPointerUp={() => (drag.current = null)}
        >
          {BACKDROP.map((s, i) => (
            <circle key={i} cx={s.x * w} cy={s.y * h} r={s.r} className="backdrop-star" opacity={s.o} />
          ))}
          {ticks.map((tk) => (
            <g key={tk.t}>
              <line x1={xOf(tk.t)} x2={xOf(tk.t)} y1={h - 34} y2={h - 28} className="axis" />
              <text x={xOf(tk.t)} y={h - 12} textAnchor="middle" className="axis-label">
                {tk.label}
              </text>
            </g>
          ))}
          <polyline points={linePoints} className="constellation-line" fill="none" />
          {visible.map((s) => {
            const x = xOf(s.note.createdAt);
            const y = yOf(s.fy);
            const r = 1.8 + 5 * Math.sqrt(s.weight);
            const color = `var(--kind-${s.note.kind})`;
            return (
              <g
                key={s.note.id}
                className="star"
                style={{ cursor: "pointer" }}
                onPointerDown={(e) => e.stopPropagation()}
                onPointerMove={(e) => {
                  const rect = wrapRef.current!.getBoundingClientRect();
                  setHover({ note: s.note, x: e.clientX - rect.left, y: e.clientY - rect.top });
                }}
                onPointerLeave={() => setHover(null)}
                onClick={() => onOpen(s.note)}
              >
                <circle cx={x} cy={y} r={r * 2.6} fill={color} opacity={0.1} />
                <circle
                  cx={x}
                  cy={y}
                  r={r}
                  fill={color}
                  className="twinkle"
                  style={{ animationDelay: `${(hash(s.note.id) * 4).toFixed(2)}s` }}
                />
                {s.weight > 0.45 && (
                  <path
                    d={`M${x - r * 2.6} ${y}H${x + r * 2.6}M${x} ${y - r * 2.6}V${y + r * 2.6}`}
                    stroke={color}
                    strokeWidth={0.8}
                    opacity={0.7}
                  />
                )}
                <circle cx={x} cy={y} r={r + 9} fill="transparent" />
              </g>
            );
          })}
        </svg>
        <NoteTip hover={hover} width={w} />
      </div>
    </div>
  );
}
