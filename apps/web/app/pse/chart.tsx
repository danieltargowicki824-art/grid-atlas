"use client";
import { useState } from "react";

export type Point = { label: string; demand: number | null; wind: number | null; pv: number | null };
export type Tick = { i: number; label: string };

const W = 900, H = 320, L = 58, R = 14, T = 14, B = 30;
const SERIES = [
  { key: "demand", name: "Zapotrzebowanie", color: "#338ced" },
  { key: "wind", name: "Wiatr", color: "#e76624" },
  { key: "pv", name: "Fotowoltaika", color: "#00a888" },
] as const;

const pl = (n: number) => Math.round(n).toLocaleString("pl-PL");

export default function Chart({ points, ticks }: { points: Point[]; ticks: Tick[] }) {
  const [hover, setHover] = useState<number | null>(null);
  if (points.length < 2) return null;

  const top = Math.ceil(Math.max(...points.map((p) => p.demand ?? 0)) / 5000) * 5000;
  const x = (i: number) => L + (i / (points.length - 1)) * (W - L - R);
  const y = (v: number) => T + (1 - v / top) * (H - T - B);
  const path = (key: "demand" | "wind" | "pv") => {
    let d = "", pen = false;
    points.forEach((p, i) => {
      const v = p[key];
      if (v === null) { pen = false; return; }
      d += `${pen ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`;
      pen = true;
    });
    return d;
  };
  const grid = Array.from({ length: top / 5000 + 1 }, (_, k) => k * 5000);

  const move = (event: React.PointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const px = ((event.clientX - box.left) / box.width) * W;
    setHover(Math.max(0, Math.min(points.length - 1, Math.round(((px - L) / (W - L - R)) * (points.length - 1)))));
  };
  const hp = hover === null ? null : points[hover];

  return (
    <figure className="viz">
      <div className="viz-legend">
        {SERIES.map((s) => (
          <span key={s.key}><i style={{ background: s.color }} />{s.name}</span>
        ))}
      </div>
      <div className="viz-plot">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Wykres: zapotrzebowanie na moc, wiatr i fotowoltaika w KSE przez ostatnie 7 dni, w MW. Dane w tabeli poniżej."
          onPointerMove={move} onPointerLeave={() => setHover(null)}>
          {grid.map((g) => (
            <g key={g}>
              <line x1={L} x2={W - R} y1={y(g)} y2={y(g)} className="viz-grid" />
              <text x={L - 8} y={y(g) + 4} textAnchor="end" className="viz-axis">{pl(g)}</text>
            </g>
          ))}
          {ticks.map((t) => (
            <g key={t.i}>
              <line x1={x(t.i)} x2={x(t.i)} y1={T} y2={H - B} className="viz-grid" />
              <text x={x(t.i) + 4} y={H - 10} className="viz-axis">{t.label}</text>
            </g>
          ))}
          {SERIES.map((s) => (
            <path key={s.key} d={path(s.key)} fill="none" stroke={s.color} strokeWidth={2} strokeLinejoin="round" />
          ))}
          {hover !== null && hp && (
            <g>
              <line x1={x(hover)} x2={x(hover)} y1={T} y2={H - B} className="viz-cross" />
              {SERIES.map((s) => hp[s.key] !== null && (
                <circle key={s.key} cx={x(hover)} cy={y(hp[s.key] as number)} r={4} fill={s.color} stroke="#0d1420" strokeWidth={2} />
              ))}
            </g>
          )}
        </svg>
        {hp && hover !== null && (
          <div className="viz-tip" style={{ left: `${(x(hover) / W) * 100}%` }} data-flip={hover > points.length / 2}>
            <strong>{hp.label}</strong>
            {SERIES.map((s) => (
              <span key={s.key}><i style={{ background: s.color }} />{s.name}: {hp[s.key] === null ? "brak" : `${pl(hp[s.key] as number)} MW`}</span>
            ))}
          </div>
        )}
      </div>
      <figcaption>Ostatnie 7 dni, co 15 minut (MW). Dni w czasie polskim. W weekendy zapotrzebowanie zwykle jest niższe.</figcaption>
    </figure>
  );
}