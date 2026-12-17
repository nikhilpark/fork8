import type { Activity, Sex } from "@/lib/targets";

export const DIET_LABEL: Record<string, string> = {
  veg: "Vegetarian",
  eggetarian: "Eggetarian",
  non_veg: "Non-vegetarian",
};

export const GOAL_LABEL: Record<string, string> = {
  lose: "Losing weight",
  maintain: "Maintaining",
  gain: "Gaining weight",
};

export const MILESTONES = [3, 7, 14, 30, 60, 100, 200, 365];

export const ACTIVITY: { key: Activity; title: string; desc: string }[] = [
  { key: "sedentary", title: "Sedentary", desc: "Mostly sitting" },
  { key: "light", title: "Lightly active", desc: "Walks and light exercise" },
  {
    key: "moderate",
    title: "Moderately active",
    desc: "Exercise 3–4 days/week",
  },
  { key: "active", title: "Very active", desc: "Hard training most days" },
];

export const DIETS = [
  { key: "veg", title: "Vegetarian" },
  { key: "eggetarian", title: "Eggetarian" },
  { key: "non_veg", title: "Non-vegetarian" },
] as const;

export const SEXES: { key: Sex; title: string }[] = [
  { key: "male", title: "Male" },
  { key: "female", title: "Female" },
  { key: "other", title: "Other" },
];
