"use client";
import { Flame, Leaf, Pizza, Utensils } from "lucide-react";
import { DAY_TYPE_META, normalizeDayType, type DayType } from "@/lib/dayTypes";

const ICONS = {
  utensils: Utensils,
  leaf: Leaf,
  pizza: Pizza,
  flame: Flame,
} as const;

export function DayTypeIcon({
  type,
  size = 12,
  className = "",
}: {
  type?: DayType | string;
  size?: number;
  className?: string;
}) {
  const t = normalizeDayType(type);
  const meta = DAY_TYPE_META[t];
  const Icon = ICONS[meta.icon] ?? Utensils;
  return (
    <Icon
      size={size}
      strokeWidth={2.2}
      className={className}
      style={{ color: meta.color }}
      aria-label={meta.label}
    />
  );
}
