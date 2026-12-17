import {
  calorieFloor,
  computeTargets,
  macrosForKcal,
  type Activity,
  type GoalType,
  type Sex,
} from "@/lib/targets";
import { normalizeDayType } from "@/lib/dayTypes";

const DAY_MS = 864e5;
const WINDOW_DAYS = 21;
const MIN_LOGGED_DAYS = 12;
const MIN_WEIGH_INS = 3;
const MIN_WEIGHT_SPAN_DAYS = 14;
const MIN_GOAL_AGE_DAYS = 14;
const MIN_DELTA_KCAL = 75;
const KCAL_PER_KG_PER_WEEK = 7700 / 7; // ~1100 kcal/day per kg/week

export type AdaptiveSuggestion = { kcal: number; proteinG: number; carbsG: number; fatG: number };

export type AdaptiveResult =
  | { status: "not_enough_data"; loggedDays: number; needLoggedDays: number; reason: "logged_days" | "weigh_ins" }
  | { status: "cooldown"; daysLeft: number }
  | { status: "unreliable" }
  | { status: "on_target"; estTdee: number; currentKcal: number }
  | {
      status: "suggest";
      windowDays: number;
      loggedDays: number;
      excludedTreatDays: number;
      avgIntake: number;
      weeklyChangeKg: number;
      estTdee: number;
      current: { kcal: number; proteinG: number; carbsG: number; fatG: number };
      suggested: AdaptiveSuggestion;
      deltaKcal: number;
    };

const shiftDate = (date: string, days: number) =>
  new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
const daysBetween = (later: string, earlier: string) =>
  Math.round((Date.parse(`${later}T00:00:00Z`) - Date.parse(`${earlier}T00:00:00Z`)) / DAY_MS);

const tzDate = (d: Date, tz: string) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(d);

function weeklyWeightSlope(weights: { date: string; kg: number }[]) {
  const t0 = Date.parse(`${weights[0].date}T00:00:00Z`);
  const xs = weights.map((w) => (Date.parse(`${w.date}T00:00:00Z`) - t0) / DAY_MS);
  const ys = weights.map((w) => w.kg);
  const mx = xs.reduce((s, v) => s + v, 0) / xs.length;
  const my = ys.reduce((s, v) => s + v, 0) / ys.length;
  const num = xs.reduce((s, x, i) => s + (x - mx) * (ys[i] - my), 0);
  const den = xs.reduce((s, x) => s + (x - mx) ** 2, 0) || 1;
  return Math.round((num / den) * 7 * 100) / 100;
}

/**
 * Estimates real maintenance calories from logged intake + observed weight
 * trend, and suggests a new daily target. Returns a suggestion only — the
 * caller decides whether to apply it.
 */
export function computeAdaptive(a: {
  today: string; // YYYY-MM-DD in the user's timezone
  tz: string;
  profile: {
    heightCm: number | null;
    weightKg: number | null;
    age: number | null;
    sex: string | null;
    activityLevel: string | null;
  } | null;
  goal: {
    type: string;
    rateKgPerWeek: number | null;
    kcal: number;
    proteinG: number;
    carbsG: number;
    fatG: number;
    startedAt: Date | string | null;
  };
  dayRows: { day: string; kcal: number }[];
  weights: { date: string; kg: number }[];
  dayTypes?: Record<string, string>;
}): AdaptiveResult {
  // Give a fresh target time to work before suggesting another change.
  if (a.goal.startedAt) {
    const started = a.goal.startedAt instanceof Date ? a.goal.startedAt : new Date(a.goal.startedAt);
    const age = daysBetween(a.today, tzDate(started, a.tz));
    if (Number.isFinite(age) && age < MIN_GOAL_AGE_DAYS)
      return { status: "cooldown", daysLeft: MIN_GOAL_AGE_DAYS - Math.max(0, age) };
  }

  const from = shiftDate(a.today, -(WINDOW_DAYS - 1));
  const windowRows = a.dayRows.filter((r) => r.day >= from && r.day <= a.today && r.kcal > 0);
  // Planned treat days (cheat / mega cheat) shouldn't inflate the maintenance
  // estimate — they're deliberate deviations, not the user's baseline intake.
  const isTreat = (day: string) => {
    const t = normalizeDayType(a.dayTypes?.[day]);
    return t === "cheat" || t === "mega_cheat";
  };
  const excludedTreatDays = windowRows.filter((r) => isTreat(r.day)).length;
  const logged = windowRows.filter((r) => !isTreat(r.day));
  if (logged.length < MIN_LOGGED_DAYS)
    return { status: "not_enough_data", reason: "logged_days", loggedDays: logged.length, needLoggedDays: MIN_LOGGED_DAYS };

  const byDate = new Map(a.weights.map((w) => [w.date, w] as const));
  const ws = [...byDate.values()]
    .filter((w) => w.date >= from && w.date <= a.today)
    .sort((x, y) => x.date.localeCompare(y.date));
  if (ws.length < MIN_WEIGH_INS || daysBetween(ws[ws.length - 1].date, ws[0].date) < MIN_WEIGHT_SPAN_DAYS)
    return { status: "not_enough_data", reason: "weigh_ins", loggedDays: logged.length, needLoggedDays: MIN_LOGGED_DAYS };

  const p = a.profile;
  if (!p || !p.heightCm || !p.weightKg || !p.age || !p.sex || !p.activityLevel) return { status: "unreliable" };

  const avgIntake = Math.round(logged.reduce((s, r) => s + r.kcal, 0) / logged.length);
  const weeklyChangeKg = weeklyWeightSlope(ws);
  const estTdee = Math.round(avgIntake - weeklyChangeKg * KCAL_PER_KG_PER_WEEK);

  const sex = (["male", "female", "other"].includes(p.sex) ? p.sex : "male") as Sex;
  const activity = p.activityLevel as Activity;
  const baseline = computeTargets({
    heightCm: p.heightCm,
    weightKg: p.weightKg,
    age: p.age,
    sex,
    activity,
    goal: "maintain",
    rateKgPerWeek: 0,
  });
  // Reject estimates that are implausible vs the formula (usually noisy logs).
  if (estTdee < baseline.tdee * 0.7 || estTdee > baseline.tdee * 1.4)
    return { status: "unreliable" };

  const goalType = (["lose", "maintain", "gain"].includes(a.goal.type) ? a.goal.type : "maintain") as GoalType;
  const dir = goalType === "lose" ? -1 : goalType === "gain" ? 1 : 0;
  const rate = goalType === "maintain" ? 0 : (a.goal.rateKgPerWeek ?? 0.5);
  const raw = estTdee + dir * rate * KCAL_PER_KG_PER_WEEK;
  const kcal = Math.round(Math.max(calorieFloor(sex), raw) / 10) * 10;
  const macros = macrosForKcal(kcal, p.weightKg);

  const deltaKcal = kcal - a.goal.kcal;
  if (Math.abs(deltaKcal) < MIN_DELTA_KCAL)
    return { status: "on_target", estTdee, currentKcal: a.goal.kcal };

  return {
    status: "suggest",
    windowDays: WINDOW_DAYS,
    loggedDays: logged.length,
    excludedTreatDays,
    avgIntake,
    weeklyChangeKg,
    estTdee,
    current: { kcal: a.goal.kcal, proteinG: a.goal.proteinG, carbsG: a.goal.carbsG, fatG: a.goal.fatG },
    suggested: { kcal, ...macros },
    deltaKcal,
  };
}
