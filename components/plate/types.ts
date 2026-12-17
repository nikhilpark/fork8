import type { Candidate } from "@/lib/nutrition";

export type Item = {
  id?: string;
  foodId?: string | null;
  name: string;
  qty: number;
  unit: string;
  grams: number;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  micros?: Record<string, number>;
  confidence?: number;
  estimated?: boolean;
  mealType?: string;
  loggedAt?: string;
  rawText?: string;
};

export type Meal = { type: string; items: Item[] };

export type DItem = Item & {
  key: string;
  query?: string;
  candidates?: Candidate[];
  food?: Candidate;
  busy?: boolean;
  err?: string;
};

export type Draft = { mealType: string; items: DItem[]; rawText?: string };

export const mkKey = () => Math.random().toString(36).slice(2, 9);

export const prepItems = (items: any[]): DItem[] =>
  items.map((i) => ({
    ...i,
    key: mkKey(),
    food: i.candidates?.find((c: Candidate) => c.foodId && c.foodId === i.foodId),
  }));

export const DEFAULT_TARGETS = { kcal: 2000, protein: 120, carbs: 220, fat: 60 };
export const fmt = (n: number) => Math.round(n);
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const todayStr = () => new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD, local time
