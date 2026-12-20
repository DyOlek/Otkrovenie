"use client";

import { useMemo, useRef, useState } from "react";
import { useI18n, useLocale, type TKey } from "@/lib/i18n";
import { DAY, noteWeight, startOfDay } from "@/lib/viz";
import { NOTE_KINDS, type Note } from "@/lib/types";
import { timeTicks, useElementSize } from "./shared";

const MAX_BUCKETS = 220;
const PAD_X = 28;

type Pt = [number, number];

/** Catmull-Rom spline through the points, as cubic Bézier segments (without the initial M). */
function spline(pts: Pt[]): string {
  if (pts.length < 2) return "";
  let d = "";
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    d += `C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)},${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)},${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return d;
}

function smooth(values: number[], passes = 2): number[] {
  const kernel = [1, 2, 3, 2, 1];
  let cur = values;
  for (let p = 0; p < passes; p++) {
    cur = cur.map((_, i) => {
      let sum = 0;
      let norm = 0;
      kernel.forEach((k, j) => {
        const v = cur[i + j - 2];
        if (v !== undefined) {
          sum += v * k;
          norm += k;
        }
      });
      return sum / norm;
    });
  }
  return cur;
}

export function River({ notes }: { notes: Note[] }) {
  const { t } = useI18n();
  const locale = useLocale();
  const wrapRef = useRef<HTMLDivElement>(null);
  const { w, h } = useElementSize(wrapRef);
  const [hoverBucket, setHoverBucket] = useState<number | null>(null);

  const model = useMemo(() => {
    const now = Date.now();
    const start = startOfDay(Math.min(notes[0].createdAt, now - 30 * DAY));
    const end = startOfDay(Math.max(notes[notes.length - 1].createdAt, now)) + DAY;
    const days = Math.round((end - start) / DAY);
    const bucketDays = Math.max(1, Math.ceil(days / MAX_BUCKETS));
    const count = Math.ceil(days / bucketDays);
    const raw = NOTE_KINDS.map(() => new Array<number>(count).fill(0));
    const counts = NOTE_KINDS.map(() => new Array<number>(count).fill(0));
    notes.forEach((n) => {
      const b = Math.min(count - 1, Math.floor((n.createdAt - start) / DAY / bucketDays));
      const k = NOTE_KINDS.indexOf(n.kind);
      raw[k][b] += 0.4 + noteWeight(n);
      counts[k][b] += 1;
    });
    const series = raw.map((s) => smooth(s));
    const totals = Array.from({ length: count }, (_, i) => series.reduce((sum, s) => sum + s[i], 0));
    return { start, end, bucketDays, count, series, counts, maxTotal: Math.max(1.5, ...totals), totals };
  }, [notes]);

  const { start, end, bucketDays, count, series, counts, maxTotal, totals } = model;
  const mid = (h - 40) / 2;
  const scale = (mid * 0.86) / (maxTotal / 2);
  const innerW = Math.max(1, w - PAD_X * 2);
  const xOf = (i: number) => PAD_X + (i / Math.max(1, count - 1)) * innerW;

  const layers = useMemo(() => {
    const base = totals.map((tot) => -tot / 2);
    return NOTE_KINDS.map((kind, k) => {
      const lower: Pt[] = [];
      const upper: Pt[] = [];
      for (let i = 0; i < count; i++) {
        const below = base[i] + series.slice(0, k).reduce((s, arr) => s + arr[i], 0);
        lower.push([xOf(i), mid + below * scale]);
        upper.push([xOf(i), mid + (below + series[k][i]) * scale]);
      }
      const rev = [...lower].reverse();
      const path = `M${upper[0][0]},${upper[0][1]}${spline(upper)}L${rev[0][0]},${rev[0][1]}${spline(rev)}Z`;
      return { kind, path };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [series, totals, count, w, h]);

  const ticks = timeTicks(start, end, Math.max(2, Math.floor(w / 130)), locale);
  const tickX = (ts: number) => PAD_X + ((ts - start) / (end - start)) * innerW;

  const hb = hoverBucket;
  const hoverDate = hb !== null ? start + hb * bucketDays * DAY : 0;

  return (
    <div className="viz-wrap">
      <div className="viz-toolbar">
        <Legend />
        <span className="muted small">{t("streamHint")}</span>
      </div>
      <div className="viz river" ref={wrapRef} onPointerLeave={() => setHoverBucket(null)}>
        <svg
          width={w}
          height={h}
          className="svg-fill"
          onPointerMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const f = (e.clientX - rect.left - PAD_X) / innerW;
            setHoverBucket(Math.min(count - 1, Math.max(0, Math.round(f * (count - 1)))));
          }}
        >
          <defs>
            <clipPath id="river-reveal">
              <rect x={0} y={0} width={w} height={h} className="reveal-rect" />
            </clipPath>
          </defs>
          <line x1={PAD_X} x2={w - PAD_X} y1={mid} y2={mid} className="axis" strokeDasharray="2 6" />
          <g clipPath="url(#river-reveal)">
            {layers.map((l) => (
              <path key={l.kind} d={l.path} fill={`var(--kind-${l.kind})`} className="river-layer" />
            ))}
          </g>
          {ticks.map((tk) => (
            <text key={tk.t} x={tickX(tk.t)} y={h - 10} textAnchor="middle" className="axis-label">
              {tk.label}
            </text>
          ))}
          {hb !== null && <line x1={xOf(hb)} x2={xOf(hb)} y1={8} y2={h - 28} className="hover-line" />}
        </svg>
        {hb !== null && (
          <div
            className="tip"
            style={{ left: Math.min(xOf(hb) + 12, w - 200), top: 12 }}
          >
            <div className="tip-head">
              {new Date(hoverDate).toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" })}
              {bucketDays > 1 &&
                ` – ${new Date(hoverDate + (bucketDays - 1) * DAY).toLocaleDateString(locale, { day: "numeric", month: "long" })}`}
            </div>
            {NOTE_KINDS.map(
              (k, i) =>
                counts[i][hb] > 0 && (
                  <div key={k} className="tip-row">
                    <i style={{ background: `var(--kind-${k})` }} /> {t(`kind_${k}` as TKey)}: {counts[i][hb]}
                  </div>
                ),
            )}
            {NOTE_KINDS.every((_, i) => counts[i][hb] === 0) && <div className="tip-date">—</div>}
          </div>
        )}
      </div>
    </div>
  );
}

export function Legend() {
  const { t } = useI18n();
  return (
    <div className="legend">
      {NOTE_KINDS.map((k) => (
        <span key={k}>
          <i style={{ background: `var(--kind-${k})` }} /> {t(`kind_${k}` as TKey)}
        </span>
      ))}
    </div>
  );
}
