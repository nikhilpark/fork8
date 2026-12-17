"use client";
import { useEffect, useState } from "react";
import { Loader2, Sparkles } from "lucide-react";
import { computeDayPace } from "@/lib/dayAdaptive";
import type { DayType } from "@/lib/dayTypes";

type Suggestion = {
  title: string;
  items: string[];
  kcal: number;
  protein: number;
  note: string;
};

const TONE: Record<string, { bg: string; fg: string }> = {
  calm: { bg: "var(--brand-soft)", fg: "var(--brand-strong)" },
  watch: { bg: "var(--warning-soft)", fg: "var(--warning)" },
  over: { bg: "var(--danger-soft)", fg: "var(--danger)" },
  treat: { bg: "var(--warning-soft)", fg: "var(--warning)" },
};

export function DayAdaptive({
  dayType,
  targets,
  totals,
  meals,
  notify,
  onLog,
}: {
  dayType: DayType;
  targets: { kcal: number; protein: number };
  totals: { kcal: number; protein: number };
  meals: { type: string; items: unknown[] }[];
  notify: (m: string) => void;
  onLog: (text: string, mealType?: string) => void;
}) {
  const loggedMeals = meals.filter((m) => m.items.length > 0).map((m) => m.type);
  const pace = computeDayPace({
    now: new Date(),
    dayType,
    targets,
    totals,
    loggedMeals,
  });
  const [suggestion, setSuggestion] = useState<Suggestion | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  // A new meal or day type invalidates the old suggestion.
  useEffect(() => {
    setSuggestion(null);
    setErr("");
  }, [totals.kcal, dayType]);

  const ask = async () => {
    if (busy) return;
    setBusy(true);
    setErr("");
    try {
      const res = await fetch("/api/meal-suggestion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mealType: pace.nextMeal,
          kcalLeft: Math.max(0, pace.remainingKcal),
          proteinLeft: pace.remainingProtein,
          dayType,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Couldn't get a suggestion");
      setSuggestion(data.suggestion);
    } catch (e: any) {
      const msg = e?.message ?? "Couldn't get a suggestion";
      setErr(msg);
      notify(msg);
    } finally {
      setBusy(false);
    }
  };

  const tone = TONE[pace.tone] ?? TONE.calm;

  return (
    <div className="mt-5 border-t border-white/10 pt-4">
      <div className="flex items-start gap-2.5">
        <span
          className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full"
          style={{ backgroundColor: tone.bg, color: tone.fg }}
        >
          <Sparkles size={13} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm leading-5 text-white">{pace.message}</p>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] text-muted">{pace.proteinLine}</span>
            <button
              onClick={ask}
              disabled={busy}
              className="inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-full bg-surface/10 px-3 text-[11px] font-medium text-white transition hover:bg-surface/15 disabled:opacity-60"
            >
              {busy ? (
                <Loader2 size={12} className="animate-spin" />
              ) : (
                <Sparkles size={12} />
              )}
              {busy ? "Thinking…" : `Suggest ${pace.nextMeal.toLowerCase()}`}
            </button>
          </div>
        </div>
      </div>

      {err && <p className="mt-2 text-xs text-warning">{err}</p>}

      {suggestion && (
        <div className="mt-3 rounded-2xl bg-surface2 p-3.5">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-sm font-semibold text-white">
              {suggestion.title}
            </span>
            <span className="shrink-0 text-[11px] tabular-nums text-ink/70">
              {suggestion.kcal} kcal · {suggestion.protein}g P
            </span>
          </div>
          <p className="mt-1 text-xs leading-5 text-ink/70">
            {suggestion.items.join(" · ")}
          </p>
          {suggestion.note && (
            <p className="mt-1 text-[11px] text-muted">{suggestion.note}</p>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              onClick={() => onLog(suggestion.items.join(", "), pace.nextMeal)}
              className="min-h-8 rounded-full bg-brand px-3.5 text-xs font-semibold text-white transition hover:bg-brandstrong"
            >
              Log this
            </button>
            <button
              onClick={ask}
              disabled={busy}
              className="min-h-8 rounded-full bg-surface/10 px-3.5 text-xs font-medium text-white transition hover:bg-surface/15 disabled:opacity-60"
            >
              Another idea
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
