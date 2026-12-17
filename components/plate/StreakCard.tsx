"use client";
import { Sparkles } from "lucide-react";
import { MILESTONES } from "./constants";

export function StreakCard({
  count,
  loggedToday,
}: {
  count: number;
  loggedToday: boolean;
}) {
  const next =
    MILESTONES.find((m) => m > count) ?? Math.ceil((count + 1) / 100) * 100;
  const prev = [...MILESTONES].reverse().find((m) => m <= count) ?? 0;
  const pct = Math.max(4, Math.round(((count - prev) / (next - prev)) * 100));

  const title =
    count === 0
      ? "Ready when you are."
      : !loggedToday
        ? "Log today to keep it going."
        : count < 3
          ? "Good start."
          : count < 7
            ? "You're building a rhythm."
            : "Steady progress.";
  const sub =
    count === 0
      ? "Log a meal to start your streak."
      : loggedToday
        ? "Today's logged. See you tomorrow."
        : "One meal today extends your streak.";

  return (
    <div className="sticky top-6 rounded-3xl bg-brandsoft p-6">
      <Sparkles className="text-brandstrong" size={20} />
      <h3 className="mt-6 text-lg font-semibold">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-muted">{sub}</p>
      <div className="mt-7 h-2 rounded-full bg-surface">
        <div
          className="h-full rounded-full bg-brand transition-all"
          style={{ width: `${count === 0 ? 0 : pct}%` }}
        />
      </div>
      <p className="mt-2 text-xs text-muted">
        {count === 0
          ? "No streak yet"
          : `${count} day logging streak · ${next - count} to go until ${next}`}
      </p>
    </div>
  );
}
