import type { DayType } from "./dayTypes";

export type PaceTone = "calm" | "watch" | "over" | "treat";
export type NextMeal = "Breakfast" | "Lunch" | "Dinner" | "Snack";

const FRACTIONS: [number, number][] = [
  [6, 0.05],
  [9, 0.2],
  [12, 0.35],
  [15, 0.5],
  [18, 0.68],
  [21, 0.85],
  [24, 1],
];

/** Rough share of the day's calories one might expect to have eaten by `hour`. */
export function expectedFraction(hour: number) {
  let f = 0;
  for (const [h, v] of FRACTIONS) {
    if (hour >= h) f = v;
    else break;
  }
  return f;
}

export type DayPace = {
  remainingKcal: number;
  remainingProtein: number;
  nextMeal: NextMeal;
  where: string;
  tone: PaceTone;
  message: string;
  proteinLine: string;
};

export function computeDayPace(a: {
  now: Date;
  dayType: DayType;
  targets: { kcal: number; protein: number };
  totals: { kcal: number; protein: number };
  loggedMeals: string[];
}): DayPace {
  const hour = a.now.getHours();
  const has = (m: string) => a.loggedMeals.some((t) => t.toLowerCase() === m);
  let nextMeal: NextMeal = "Snack";
  let where = "left today";
  if (hour < 6) {
    nextMeal = "Snack";
    where = "left today";
  } else if (hour < 11 && !has("breakfast")) {
    nextMeal = "Breakfast";
    where = "for breakfast";
  } else if (hour < 16 && !has("lunch")) {
    nextMeal = "Lunch";
    where = "for lunch";
  } else if (hour < 21 && !has("dinner")) {
    nextMeal = "Dinner";
    where = "for dinner";
  } else if (!has("dinner")) {
    nextMeal = "Dinner";
    where = "for a light dinner";
  } else if (!has("snack")) {
    nextMeal = "Snack";
    where = "for a snack";
  }

  const remaining = Math.round(a.targets.kcal - a.totals.kcal);
  const proteinLeft = Math.max(0, Math.round(a.targets.protein - a.totals.protein));
  const eaten = a.totals.kcal > 0;
  const fmt = (n: number) => Math.abs(Math.round(n)).toLocaleString();
  const isTreat = a.dayType === "cheat" || a.dayType === "mega_cheat";
  const treatWord = a.dayType === "mega_cheat" ? "mega cheat" : "cheat";

  let tone: PaceTone = "calm";
  let message: string;
  if (remaining < 0) {
    tone = "over";
    message = `You're ${fmt(remaining)} kcal past today's target. Keep the rest of the day light and protein-forward.`;
  } else if (
    eaten &&
    hour >= 9 &&
    a.totals.kcal > a.targets.kcal * expectedFraction(hour) * 1.15
  ) {
    tone = "watch";
    message =
      remaining < a.targets.kcal * 0.25
        ? `Big day so far — only ${fmt(remaining)} kcal ${where}. Keep it light.`
        : `Heavier than usual so far — ${fmt(remaining)} kcal ${where}.`;
  } else if (!eaten) {
    message = isTreat
      ? `Fresh ${treatWord} day — the extra budget is already built in.`
      : "Nothing logged yet — your day is wide open.";
  } else if (isTreat) {
    tone = "treat";
    message = `Planned ${treatWord} day — the extra budget is already built in.`;
  } else {
    message = "You're on pace for today.";
  }

  const proteinLine =
    proteinLeft >= 5
      ? `~${proteinLeft} g protein still to go`
      : a.totals.protein > 0
        ? "Protein target hit"
        : `Target ${a.targets.protein} g protein`;

  return {
    remainingKcal: remaining,
    remainingProtein: proteinLeft,
    nextMeal,
    where,
    tone,
    message,
    proteinLine,
  };
}
