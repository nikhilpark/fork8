import { adjustTargets, normalizeDayType, type DayType } from "./dayTypes";

export type DayRow = { day: string; kcal: number; protein: number; carbs: number; fat: number };
export type WeekDay = {
  date: string;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  logged: boolean;
  dayType: DayType;
  dayTargetKcal: number;
};

export type WeekSummary = {
  from: string;
  to: string;
  today: string;
  days: WeekDay[];
  loggedDays: number;
  consumed: { kcal: number; protein: number; carbs: number; fat: number };
  /**
   * Sum of targets for logged days plus today/future days that haven't
   * happened yet. Past days with no logs are excluded — they don't add
   * phantom budget or count as zero-calorie days.
   */
  budget: { kcal: number; protein: number; carbs: number; fat: number };
  /** Net day-type adjustment across budgeted days. */
  adjustmentKcal: number;
  remaining: { kcal: number; protein: number; carbs: number; fat: number };
  /** Average intake across logged days only. */
  avgKcal: number;
  overBudget: boolean;
};

const DAY_MS = 864e5;
const r1 = (n: number) => Math.round(n * 10) / 10;
const ms = (d: string) => Date.parse(`${d}T00:00:00Z`);
const dateOf = (n: number) => new Date(n).toISOString().slice(0, 10);
const addDays = (d: string, n: number) => dateOf(ms(d) + n * DAY_MS);

export function mondayOf(date: string) {
  const dow = new Date(ms(date)).getUTCDay(); // 0 = Sunday
  return addDays(date, -((dow + 6) % 7));
}

export function buildWeekly(a: {
  today: string; // YYYY-MM-DD in the user's timezone
  dayRows: DayRow[];
  targets: { kcal: number; proteinG: number; carbsG: number; fatG: number };
  dayTypes?: Record<string, string>;
  sex?: string | null;
}): WeekSummary {
  const from = mondayOf(a.today);
  const byDay = new Map(a.dayRows.map((d) => [d.day, d] as const));
  const base = {
    kcal: a.targets.kcal,
    protein: a.targets.proteinG,
    carbs: a.targets.carbsG,
    fat: a.targets.fatG,
  };
  const days: WeekDay[] = [];
  const consumed = { kcal: 0, protein: 0, carbs: 0, fat: 0 };
  const budget = { kcal: 0, protein: 0, carbs: 0, fat: 0 };
  let loggedDays = 0;
  let budgetedDays = 0;

  for (let i = 0; i < 7; i++) {
    const date = addDays(from, i);
    const d = byDay.get(date);
    const logged = !!d;
    // Days still today or ahead keep their budget for the rest of the week;
    // a past day with no logs is ignored completely.
    const budgeted = logged || date >= a.today;
    const dayType = normalizeDayType(a.dayTypes?.[date]);
    const t = adjustTargets(base, dayType, a.sex);
    days.push({
      date,
      kcal: Math.round(d?.kcal ?? 0),
      protein: r1(d?.protein ?? 0),
      carbs: r1(d?.carbs ?? 0),
      fat: r1(d?.fat ?? 0),
      logged,
      dayType,
      dayTargetKcal: t.kcal,
    });

    if (budgeted) {
      budgetedDays++;
      budget.kcal += t.kcal;
      budget.protein += t.protein;
      budget.carbs += t.carbs;
      budget.fat += t.fat;
    }
    if (!logged) continue;

    loggedDays++;
    consumed.kcal += Math.round(d?.kcal ?? 0);
    consumed.protein = r1(consumed.protein + (d?.protein ?? 0));
    consumed.carbs = r1(consumed.carbs + (d?.carbs ?? 0));
    consumed.fat = r1(consumed.fat + (d?.fat ?? 0));
  }

  const adjustmentKcal = budget.kcal - a.targets.kcal * budgetedDays;
  const remaining = {
    kcal: budget.kcal - consumed.kcal,
    protein: r1(budget.protein - consumed.protein),
    carbs: r1(budget.carbs - consumed.carbs),
    fat: r1(budget.fat - consumed.fat),
  };
  const overBudget = remaining.kcal < 0;
  const avgKcal = loggedDays ? Math.round(consumed.kcal / loggedDays) : 0;

  return {
    from,
    to: addDays(from, 6),
    today: a.today,
    days,
    loggedDays,
    consumed,
    budget,
    adjustmentKcal,
    remaining,
    avgKcal,
    overBudget,
  };
}
