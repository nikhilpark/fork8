"use client";
import type { WeekSummary } from "@/lib/weekly";
import { DAY_TYPE_META, normalizeDayType } from "@/lib/dayTypes";
import { DayTypeIcon } from "./DayTypeIcon";

const fmt = (n: number) => Math.round(n).toLocaleString();

/**
 * Minimal week strip inside the Daily fuel hero.
 * One summary line + 7 quiet day markers.
 */
export function WeeklyCard({ week }: { week: WeekSummary }) {
  const { days, loggedDays, remaining, today } = week;
  return (
    <div className="relative mt-5 border-t border-white/10 pt-4">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/60">
          This week
        </span>
        <span className="text-[11px] text-white/60">
          {loggedDays} of 7 days logged
        </span>
      </div>

      {loggedDays > 0 && (
        <div className="mt-2 flex items-baseline gap-2">
          <span
            className={`text-2xl font-bold leading-none tabular-nums ${
              week.overBudget ? "text-warning" : "text-white"
            }`}
          >
            {fmt(Math.abs(remaining.kcal))}
          </span>
          <span className="text-[11px] text-white/60">
            kcal {week.overBudget ? "over" : "left"}
          </span>
        </div>
      )}

      <div className="mt-2.5 flex items-center gap-1.5">
        {days.map((d, i) => {
          const t = normalizeDayType(d.dayType);
          const meta = DAY_TYPE_META[t];
          const isToday = d.date === today;
          const dotClass = d.logged
            ? t !== "normal"
              ? "bg-surface"
              : "bg-brand"
            : "bg-transparent border border-white/40";
          return (
            <div
              key={d.date}
              className={`flex flex-col items-center gap-1 ${isToday ? "text-white" : "text-white/60"}`}
              title={d.logged ? `${d.date}: ${fmt(d.kcal)} / ${fmt(d.dayTargetKcal ?? 0)} kcal` : `${d.date}: not logged`}
            >
              {d.logged && t !== "normal" ? (
                <span
                  className="grid size-5 place-items-center rounded-full"
                  style={{ backgroundColor: meta.bg }}
                  title={meta.label}
                >
                  <DayTypeIcon type={t} size={11} />
                </span>
              ) : (
                <span
                  className={`grid size-2.5 place-items-center rounded-full transition ${
                    d.logged ? dotClass : "border border-white/40"
                  }`}
                />
              )}
              <span
                className={`text-[9px] leading-none ${
                  isToday ? "font-bold" : ""
                }`}
              >
                {["M", "T", "W", "T", "F", "S", "S"][i]}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
