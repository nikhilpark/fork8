import { calorieFloor } from "./targets";

export const DAY_TYPES = ["normal", "light", "cheat", "mega_cheat"] as const;
export type DayType = (typeof DAY_TYPES)[number];

export type DayTypeMeta = {
  label: string;
  short: string;
  deltaKcal: number;
  deltaLabel: string;
  icon: "utensils" | "leaf" | "pizza" | "flame";
  color: string;
  bg: string;
  soft: string;
  description: string;
};

export const DAY_TYPE_META: Record<DayType, DayTypeMeta> = {
  normal: {
    label: "Normal day", short: "Normal", deltaKcal: 0, deltaLabel: "",
    icon: "utensils", color: "#208850", bg: "#e2f5e7", soft: "#f4f8f4",
    description: "Your usual daily target.",
  },
  light: {
    label: "Light day", short: "Light", deltaKcal: -300, deltaLabel: "−300 kcal",
    icon: "leaf", color: "#177a6b", bg: "#e1f4f0", soft: "#eef8f6",
    description: "A lighter day — 300 kcal below your usual target.",
  },
  cheat: {
    label: "Cheat day", short: "Cheat", deltaKcal: 600, deltaLabel: "+600 kcal",
    icon: "pizza", color: "#9b7526", bg: "#fff3d6", soft: "#fff8e8",
    description: "A planned treat day — 600 kcal extra.",
  },
  mega_cheat: {
    label: "Mega cheat day", short: "Mega", deltaKcal: 1500, deltaLabel: "+1,500 kcal",
    icon: "flame", color: "#b4462d", bg: "#fde5de", soft: "#fff0ec",
    description: "A big planned feast — 1,500 kcal extra.",
  },
};

export const normalizeDayType = (v: unknown): DayType =>
  (DAY_TYPES as readonly string[]).includes(String(v)) ? (v as DayType) : "normal";

export type MacroTargets = { kcal: number; protein: number; carbs: number; fat: number };

/**
 * Applies a day type to the base daily targets. Protein stays constant; the
 * calorie delta is absorbed by carbs/fat in the same ratio as the base target.
 */
export function adjustTargets(
  base: MacroTargets,
  dayType: DayType,
  sex?: string | null,
): MacroTargets {
  const delta = DAY_TYPE_META[normalizeDayType(dayType)].deltaKcal;
  if (!delta) return { ...base };

  const floor = calorieFloor(sex === "male" ? "male" : "female");
  const kcal = Math.max(floor, Math.round(base.kcal + delta));
  const protein = base.protein;
  const baseNonProtein = Math.max(1, base.carbs * 4 + base.fat * 9);
  const newNonProtein = Math.max(0, kcal - protein * 4);
  const factor = newNonProtein / baseNonProtein;
  const fat = Math.round(base.fat * factor);
  const carbs = Math.max(0, Math.round((newNonProtein - fat * 9) / 4));
  return { kcal, protein, carbs, fat };
}
