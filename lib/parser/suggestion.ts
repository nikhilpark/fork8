import { z } from "zod";
import { getAI } from "./llm";
import type { DayType } from "@/lib/dayTypes";

const DietLabel: Record<string, string> = {
  veg: "vegetarian (no meat, fish, or eggs)",
  eggetarian: "eggetarian (eggs allowed, no meat or fish)",
  non_veg: "non-vegetarian (anything allowed)",
};

const SYSTEM = `You suggest one practical meal for a food-tracking app used mostly in India.
Reply with ONLY a JSON object, no markdown, in exactly this shape:
{"title":"<short appetizing name>","items":["<loggable item with quantity>", "..."],"kcal":0,"protein":0,"note":"<one short practical line>"}
Rules:
- Respect the diet strictly.
- Use common foods and simple loggable quantities: "2 rotis", "1 katori dal", "1 katori curd", "150 g paneer", "1 glass buttermilk", "2 boiled eggs", "1 scoop whey".
- Fit the calorie budget closely (within about 10%) and get as close to the protein remaining as possible while staying near the calorie budget.
- If the remaining calories are very low (under 150), suggest something very light like fruit, curd, buttermilk, soup, or black coffee, and keep it under budget.
- 1 to 4 items. Keep it realistic and easy to assemble in India.
- kcal and protein must be realistic totals for exactly the items listed.
- Do not include oil/ghee unless listed explicitly as an item.
- "note" should be one short helpful line, e.g. why it fits.`;

const schema = {
  type: "object",
  properties: {
    title: { type: "string" },
    items: { type: "array", items: { type: "string" } },
    kcal: { type: "number" },
    protein: { type: "number" },
    note: { type: "string" },
  },
  required: ["title", "items", "kcal", "protein", "note"],
};

const Raw = z.object({
  title: z.string().trim().min(1).max(80),
  items: z.array(z.string().trim().min(1).max(80)).min(1).max(5),
  kcal: z.number().finite().min(0).max(5000),
  protein: z.number().finite().min(0).max(400),
  note: z.string().trim().max(200).optional().default(""),
});

export type MealSuggestion = {
  title: string;
  items: string[];
  kcal: number;
  protein: number;
  note: string;
};

export async function suggestMeal(a: {
  mealType: string;
  kcalLeft: number;
  proteinLeft: number;
  dietType?: string | null;
  dayType?: DayType;
}): Promise<MealSuggestion> {
  const diet = DietLabel[a.dietType ?? ""] ?? "no restriction";
  // A single meal shouldn't try to consume the whole day's remaining calories.
  const mealCap = a.mealType === "Snack" ? 350 : 850;
  const mealBudget = Math.max(0, Math.min(a.kcalLeft, mealCap));
  const prompt = [
    `Meal: ${a.mealType}`,
    `Calories to target for this meal: ${Math.round(mealBudget)} kcal (of ${Math.max(0, Math.round(a.kcalLeft))} kcal left today)`,
    `Protein still to go: ${Math.max(0, Math.round(a.proteinLeft))} g`,
    `Diet: ${diet}`,
    a.dayType && a.dayType !== "normal" ? `Day context: it's a ${a.dayType.replace("_", " ")} day` : null,
  ]
    .filter(Boolean)
    .join("\n");

  const res = await getAI().models.generateContent({
    model: "gemini-3.5-flash-lite",
    contents: prompt,
    config: {
      systemInstruction: SYSTEM,
      responseMimeType: "application/json",
      responseSchema: schema,
      temperature: 0.6,
    },
  });
  const parsed = JSON.parse(res.text ?? "{}");
  const raw = Raw.parse(parsed);
  return {
    title: raw.title,
    items: raw.items,
    kcal: Math.round(raw.kcal),
    protein: Math.round(raw.protein),
    note: raw.note ?? "",
  };
}
