"use client";

import { useMemo, useRef, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { hash, mulberry32, noteWeight, startOfDay } from "@/lib/viz";
import type { Note } from "@/lib/types";
import { NoteTip, useElementSize, type Hover } from "./shared";
import { Legend } from "./River";

interface Branch {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  depth: number;
  width: number;
}

const MAX_DEPTH = 8;

/** Deterministic binary tree; branches are listed breadth-first so a prefix of the list is always a valid tree. */
function buildSkeleton(): Branch[] {
  const rnd = mulberry32(0.1618);
  const out: Branch[] = [];
  const queue: { x: number; y: number; angle: number; len: number; depth: number }[] = [
    { x: 0, y: 0, angle: 0, len: 150, depth: 0 },
  ];
  for (let i = 0; i < queue.length; i++) {
    const b = queue[i];
    const x2 = b.x + Math.sin(b.angle) * b.len;
    const y2 = b.y - Math.cos(b.angle) * b.len;
    out.push({ x1: b.x, y1: b.y, x2, y2, depth: b.depth, width: Math.max(1.4, 8 * Math.pow(0.72, b.depth)) });
    if (b.depth >= MAX_DEPTH) continue;
    const spread = 0.3 + rnd() * 0.3;
    // children lean away from each other but are pulled back toward vertical
    [-1, 1].forEach((side) => {
      const angle = (b.angle + side * spread) * 0.88 + (rnd() - 0.5) * 0.18;
      queue.push({ x: x2, y: y2, angle, len: b.len * (0.74 + rnd() * 0.06), depth: b.depth + 1 });
    });
  }
  return out;
}

const SKELETON = buildSkeleton();

interface Leaf {
  note: Note;
  x: number;
  y: number;
  angle: number;
  size: number;
}

export function Tree({ notes, onOpen }: { notes: Note[]; onOpen: (n: Note) => void }) {
  const { t } = useI18n();
  const wrapRef = useRef<HTMLDivElement>(null);
  const { w, h } = useElementSize(wrapRef);
  const [hover, setHover] = useState<Hover | null>(null);

  // One new branch grows for every day with entries; that day's entries become its leaves.
  const { branches, leaves, bounds } = useMemo(() => {
    const byDay = new Map<number, Note[]>();
    notes.forEach((n) => {
      const d = startOfDay(n.createdAt);
      byDay.set(d, [...(byDay.get(d) ?? []), n]);
    });
    const days = [...byDay.entries()].sort((a, b) => a[0] - b[0]);
    const used = Math.min(days.length, SKELETON.length);
    const leafList: Leaf[] = [];
    days.forEach(([, list], i) => {
      const branch = SKELETON[i % SKELETON.length];
      list.forEach((note, j) => {
        const f = Math.min(1, 0.45 + ((j + 1) / (list.length + 1)) * 0.55);
        const side = j % 2 === 0 ? 1 : -1;
        const r = hash(note.id);
        const bx = branch.x1 + (branch.x2 - branch.x1) * f;
        const by = branch.y1 + (branch.y2 - branch.y1) * f;
        const dir = Math.atan2(branch.x2 - branch.x1, -(branch.y2 - branch.y1));
        leafList.push({
          note,
          x: bx + side * (4 + r * 6) * Math.cos(dir),
          y: by + side * (4 + r * 6) * Math.sin(dir),
          angle: (dir + side * (0.9 + r * 0.5)) * (180 / Math.PI),
          size: 7 + noteWeight(note) * 9,
        });
      });
    });
    const shown = SKELETON.slice(0, Math.max(1, used));
    // frame the tree as it currently is, but never zoom in past a sapling-sized view
    const xs = shown.flatMap((b) => [b.x1, b.x2]);
    const minY = Math.min(...shown.flatMap((b) => [b.y1, b.y2])) - 45;
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
    const width = Math.max(340, Math.max(...xs) - Math.min(...xs) + 90, (30 - minY) * 0.9);
    const bounds = { x: cx - width / 2, y: Math.min(minY, 30 - 300), width, height: 30 - Math.min(minY, 30 - 300) };
    return { branches: shown, leaves: leafList, bounds };
  }, [notes]);

  const vb = `${bounds.x} ${bounds.y} ${bounds.width} ${bounds.height}`;

  return (
    <div className="viz-wrap">
      <div className="viz-toolbar">
        <Legend />
        <span className="muted small">{t("treeHint")}</span>
      </div>
      <div className="viz tree" ref={wrapRef} onPointerLeave={() => setHover(null)}>
        <svg width={w} height={h} viewBox={vb} preserveAspectRatio="xMidYMax meet" className="svg-fill">
          <ellipse cx={0} cy={14} rx={Math.max(120, bounds.width * 0.3)} ry={14} className="ground" />
          <g className="branches">
            {branches.map((b, i) => (
              <line
                key={i}
                x1={b.x1}
                y1={b.y1}
                x2={b.x2}
                y2={b.y2}
                strokeWidth={b.width}
                strokeLinecap="round"
                className="branch"
                style={{ animationDelay: `${Math.min(i, 120) * 14}ms` }}
              />
            ))}
          </g>
          <g>
            {leaves.map((l, i) => {
              const s = l.size;
              return (
                <g
                  key={l.note.id}
                  transform={`translate(${l.x.toFixed(1)} ${l.y.toFixed(1)}) rotate(${l.angle.toFixed(0)})`}
                  className="leaf"
                  style={{ animationDelay: `${300 + Math.min(i, 150) * 12}ms`, cursor: "pointer" }}
                  onPointerMove={(e) => {
                    const rect = wrapRef.current!.getBoundingClientRect();
                    setHover({ note: l.note, x: e.clientX - rect.left, y: e.clientY - rect.top });
                  }}
                  onPointerLeave={() => setHover(null)}
                  onClick={() => onOpen(l.note)}
                >
                  <path
                    d={`M0 0C${s * 0.55} ${-s * 0.25} ${s * 0.55} ${-s * 0.95} 0 ${-s * 1.5}C${-s * 0.55} ${-s * 0.95} ${-s * 0.55} ${-s * 0.25} 0 0Z`}
                    fill={`var(--kind-${l.note.kind})`}
                  />
                  <path d={`M0 0V${-s * 1.2}`} className="leaf-vein" />
                </g>
              );
            })}
          </g>
        </svg>
        <NoteTip hover={hover} width={w} />
      </div>
    </div>
  );
}
