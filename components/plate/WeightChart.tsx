"use client";
import { useEffect, useRef, useState, type PointerEvent } from "react";

export function WeightChart({
  points,
  start,
  end,
}: {
  points: { date: string; kg: number }[];
  start?: string;
  end?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(320);
  const [sel, setSel] = useState<number | null>(null);

  useEffect(() => {
    if (!box.current) return;
    const ro = new ResizeObserver(([e]) =>
      setW(Math.max(240, Math.round(e.contentRect.width))),
    );
    ro.observe(box.current);
    return () => ro.disconnect();
  }, []);

  const H = 210,
    L = 44,
    R = 14,
    T = 14,
    B = 30;

  const day = (d: string) => Date.parse(d + "T00:00:00");
  const t0 = day(start ?? points[0].date);
  const t1 = Math.max(day(end ?? points[points.length - 1].date), t0 + 864e5);
  const x = (d: string) => L + ((day(d) - t0) / (t1 - t0)) * (W - L - R);

  // y scale with round tick values
  const vals = points.map((p) => p.kg);
  const mn = Math.min(...vals),
    mx = Math.max(...vals);
  const step = mx - mn <= 1.5 ? 0.5 : mx - mn <= 4 ? 1 : 2;
  const lo = Math.floor((mn - 0.1) / step) * step;
  const hi = Math.ceil((mx + 0.1) / step) * step;
  const ticks: number[] = [];
  for (let v = lo; v <= hi + 1e-9; v += step)
    ticks.push(Math.round(v * 10) / 10);
  const y = (v: number) => T + (1 - (v - lo) / (hi - lo || 1)) * (H - T - B);

  // x labels at up to 4 evenly spaced whole days
  const D = Math.round((t1 - t0) / 864e5);
  const offs = [...new Set([0, Math.round(D / 3), Math.round((2 * D) / 3), D])];
  const fmtDate = (ms: number) =>
    new Date(ms).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
    });

  const activeIdx =
    sel !== null && sel < points.length ? sel : points.length - 1;
  const a = points[activeIdx];
  const first = points[0];
  const last = points[points.length - 1];
  const delta = Math.round((last.kg - first.kg) * 10) / 10;

  const pick = (e: PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W;
    let best = 0,
      bd = Infinity;
    points.forEach((p, i) => {
      const d = Math.abs(x(p.date) - px);
      if (d < bd) {
        bd = d;
        best = i;
      }
    });
    setSel(best);
  };

  return (
    <div className="mt-3" ref={box}>
      <div className="flex items-baseline justify-between text-xs text-muted">
        <span>
          <strong className="text-sm text-ink">{a.kg} kg</strong>
          {" · "}
          {fmtDate(day(a.date))}
        </span>
        {points.length >= 2 && (
          <span className={delta <= 0 ? "text-brandstrong" : "text-warning"}>
            {delta > 0 ? "+" : ""}
            {delta} kg overall
          </span>
        )}
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        width={W}
        height={H}
        className="mt-2 touch-pan-y select-none"
        onPointerMove={pick}
        onPointerDown={pick}
        onPointerLeave={(e) => e.pointerType === "mouse" && setSel(null)}
        role="img"
        aria-label="Weight over time"
      >
        {ticks.map((t) => (
          <g key={t}>
            <line
              x1={L}
              x2={W - R}
              y1={y(t)}
              y2={y(t)}
              stroke="var(--line)"
              strokeWidth="1"
            />
            <text
              x={L - 8}
              y={y(t) + 4}
              textAnchor="end"
              fontSize="12"
              fill="var(--muted)"
            >
              {t}
            </text>
          </g>
        ))}

        {offs.map((o) => (
          <text
            key={o}
            x={L + (o / (D || 1)) * (W - L - R)}
            y={H - 9}
            textAnchor={o === 0 ? "start" : o === D ? "end" : "middle"}
            fontSize="12"
            fill="var(--muted)"
          >
            {fmtDate(t0 + o * 864e5)}
          </text>
        ))}

        {sel !== null && (
          <line
            x1={x(a.date)}
            x2={x(a.date)}
            y1={T}
            y2={H - B}
            stroke="var(--line)"
            strokeWidth="1"
          />
        )}

        {points.length >= 2 && (
          <polyline
            fill="none"
            stroke="var(--brand)"
            strokeWidth="2.5"
            strokeLinejoin="round"
            strokeLinecap="round"
            points={points.map((p) => `${x(p.date)},${y(p.kg)}`).join(" ")}
          />
        )}

        {points.map((p, i) => (
          <circle
            key={p.date}
            cx={x(p.date)}
            cy={y(p.kg)}
            r={i === activeIdx ? 6 : 4.5}
            fill={i === activeIdx ? "var(--brand)" : "var(--surface)"}
            stroke="var(--brand)"
            strokeWidth="2"
          />
        ))}
      </svg>

      {points.length < 2 && (
        <p className="mt-2 text-xs text-muted">
          Log another weigh-in on a different day to see a line.
        </p>
      )}
    </div>
  );
}
