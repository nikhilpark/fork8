"use client";
import { Apple, Coffee, Moon, Sun } from "lucide-react";
import { cx } from "./ui";

export const MEAL_TYPES = ["Breakfast", "Lunch", "Dinner", "Snack"] as const;
export type MealTypeName = (typeof MEAL_TYPES)[number];

export const MEAL_META: Record<
  string,
  { icon: typeof Coffee; color: string; bg: string; label: string }
> = {
  Breakfast: { icon: Coffee, color: "var(--warning)", bg: "var(--warningsoft)", label: "Breakfast" },
  Lunch: { icon: Sun, color: "var(--coral)", bg: "var(--dangersoft)", label: "Lunch" },
  Dinner: { icon: Moon, color: "var(--sky)", bg: "var(--brandsoft)", label: "Dinner" },
  Snack: { icon: Apple, color: "var(--brand)", bg: "var(--brandsoft)", label: "Snack" },
};

export function MealIcon({
  type,
  size = 18,
  className,
}: {
  type: string;
  size?: number;
  className?: string;
}) {
  const meta = MEAL_META[type] ?? MEAL_META.Snack;
  const Icon = meta.icon;
  return (
    <span
      className={cx("grid shrink-0 place-items-center rounded-2xl", className)}
      style={{ backgroundColor: meta.bg, color: meta.color }}
    >
      <Icon size={size} strokeWidth={2.2} />
    </span>
  );
}
