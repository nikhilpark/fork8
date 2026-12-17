import { and, eq, inArray, isNull, or } from "drizzle-orm";
import { foods, foodAliases, portionUnits } from "@/db/schema";
import { db } from "@/db";
import type { NewFood } from "@/lib/types";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** Creates a custom or AI-estimated food plus aliases/portions. */
export async function createFood(tx: Tx, userId: string, nf: NewFood) {
  const [food] = await tx.insert(foods).values({
    name: nf.name,
    source: nf.source ?? "ai",
    verified: nf.source === "custom",
    ownerId: userId,
    sourceId: [nf.note, ...nf.sources].filter(Boolean).join(" | ").slice(0, 300) || null,
    kcal100: nf.kcal100,
    protein100: nf.protein100,
    carbs100: nf.carbs100,
    fat100: nf.fat100,
    fiber100: nf.fiber100,
    micros: {},
  }).returning({ id: foods.id });

  const names = [...new Set([nf.name, nf.query ?? "", ...nf.aliases]
    .map((s) => s.toLowerCase().trim()).filter((s) => s.length >= 2))];
  if (names.length) {
    const taken = await tx.select({ alias: foodAliases.alias }).from(foodAliases)
      .innerJoin(foods, eq(foods.id, foodAliases.foodId))
      .where(and(inArray(foodAliases.alias, names), or(isNull(foods.ownerId), eq(foods.ownerId, userId))));
    const takenSet = new Set(taken.map((t) => t.alias));
    const fresh = names.filter((n) => !takenSet.has(n));
    if (fresh.length) {
      await tx.insert(foodAliases).values(fresh.map((alias) => ({ foodId: food.id, alias })));
    }
  }
  if (nf.portions.length) {
    await tx.insert(portionUnits).values(
      nf.portions.map((p) => ({ foodId: food.id, unit: p.unit, grams: p.grams })),
    );
  }
  return food.id;
}
