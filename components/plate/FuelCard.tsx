"use client";
import { Lock } from "lucide-react";
import { DayTypeIcon } from "./DayTypeIcon";
import { fmt } from "./types";
import type { DayType } from "@/lib/dayTypes";
import { DAY_TYPE_META } from "@/lib/dayTypes";

export function FuelCard({
  totals,
  targets,
  dayType,
  dayTypeLocked,
  setDayTypeSheet,
  macros,
  exceeded,
  remaining,
  progress,
}: {
  totals: any;
  targets: any;
  dayType: DayType;
  dayTypeLocked: boolean;
  setDayTypeSheet: () => void;
  macros: [string, number, number, string][];
  exceeded: boolean;
  remaining: number;
  progress: number;
}) {
  const activeDayMeta = DAY_TYPE_META[dayType];
  return (
    <section className="relative mt-4 overflow-hidden rounded-[36px] bg-gradient-to-br from-[#123b2c] via-[#0e3527] to-[#0a2c22] p-5 text-white shadow-[0_30px_70px_-34px_rgba(10,44,34,0.95)]">
      <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-lime/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-10 h-56 w-56 rounded-full bg-coral/10 blur-3xl" />
      <div className="pointer-events-none absolute -right-8 -bottom-16 h-44 w-44 rounded-full bg-sky/10 blur-3xl" />
      <div className="pointer-events-none absolute -top-20 left-1/3 h-36 w-36 rounded-full bg-sun/10 blur-3xl" />

      <div className="relative flex items-center justify-between gap-3">
        <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-white/70">
          Daily fuel
        </span>
        <button
          type="button"
          onClick={setDayTypeSheet}
          title={
            dayTypeLocked
              ? "Day type is locked for today — tap to review or change"
              : "Set today's day type"
          }
          className={`inline-flex min-h-8 items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-semibold transition ${
            dayTypeLocked
              ? "border-white/15 bg-surface/10 text-white/90 hover:bg-surface/15"
              : "border-dashed border-white/40 text-white/80 hover:bg-surface/10"
          }`}
        >
          <DayTypeIcon type={dayType} size={12} className={dayType === "normal" ? "opacity-75" : ""} />
          {dayTypeLocked ? `${activeDayMeta.label} · locked` : "Set day type"}
          {dayTypeLocked && <Lock size={10} className="opacity-70" />}
        </button>
      </div>
      <div className="relative mt-2 text-[11px] text-white/60">
        {fmt(targets.kcal)} kcal goal
        {dayTypeLocked && activeDayMeta.deltaLabel ? ` · ${activeDayMeta.deltaLabel}` : ""}
      </div>

      <div className="relative mt-5 flex items-center gap-5">
        <div
          className="grid size-28 shrink-0 place-items-center rounded-full"
          style={{
            background: `conic-gradient(
              ${exceeded ? "var(--coral)" : "var(--brand)"} ${progress * 3.6}deg,
              rgba(255,255,255,0.14) 0deg
            )`,
          }}
        >
          <div className="grid size-24 place-items-center rounded-full bg-[var(--hero)] text-center">
            <div>
              <div className="text-[22px] font-bold leading-6 tabular-nums">
                {fmt(totals.kcal)}
              </div>
              <div className="text-[9px] font-bold uppercase tracking-wide text-white/60">
                kcal eaten
              </div>
            </div>
          </div>
        </div>

        <div className="min-w-0 flex-1">
          {exceeded ? (
            <>
              <div className="flex items-baseline gap-1.5 text-warning">
                <span className="text-3xl font-bold leading-none tabular-nums">
                  {fmt(Math.abs(remaining))}
                </span>
                <span className="text-xs">kcal over</span>
              </div>
              <div className="mt-1.5 text-[11px] text-white/60">
                Goal {fmt(targets.kcal)} kcal
              </div>
            </>
          ) : (
            <>
              <div className="flex items-baseline gap-1.5">
                <span className="text-3xl font-bold leading-none tabular-nums">
                  {fmt(remaining)}
                </span>
                <span className="text-xs text-white/60">kcal left</span>
              </div>
              <div className="mt-1.5 text-[11px] text-white/60">
                of {fmt(targets.kcal)} kcal goal
              </div>
            </>
          )}
        </div>
      </div>

      <div className="relative mt-5 grid grid-cols-3 gap-3">
        {macros.map(([label, value, target, color]) => (
          <div key={label}>
            <div className="text-[10px] font-semibold text-white/60">{label}</div>
            <div className="mt-0.5 whitespace-nowrap text-xs font-semibold tabular-nums text-white">
              {fmt(value)}
              <span className="font-normal text-white/60"> / {fmt(target)}g</span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface/10">
              <div
                className="h-full rounded-full"
                style={{ width: `${Math.min(100, (value / target) * 100)}%`, backgroundColor: color }}
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
