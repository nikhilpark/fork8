import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/supabase/server";
import { db } from "@/db";
import { foods, logItems, mealLogs } from "@/db/schema";
import { eq } from "drizzle-orm";
import { MEAL_TYPES } from "@/lib/types";

const Body = z.object({
  mealType: z.enum(MEAL_TYPES),
  loggedAt: z.string().datetime().nullable().optional(),
  rawText: z.string().max(500).default(""),
  item: z.object({
    name: z.string().min(1).max(120),
    foodId: z.string().uuid().nullable().optional(),
    qty: z.number().positive().max(1000),
    unit: z.string().min(1).max(30),
    grams: z.number().min(0).max(100000),
    kcal: z.number().min(0).max(100000),
    protein: z.number().min(0).max(10000),
    carbs: z.number().min(0).max(10000),
    fat: z.number().min(0).max(10000),
    micros: z.record(z.string(), z.number()).optional(),
    estimated: z.boolean().optional(),
  }),
});

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = Body.parse(await req.json());
    const it = body.item;

    let foodId = it.foodId ?? null;
    if (foodId) {
      const [f] = await db.select({ id: foods.id }).from(foods).where(eq(foods.id, foodId));
      if (!f) foodId = null;
    }

    const id = await db.transaction(async (tx) => {
      const [log] = await tx.insert(mealLogs).values({
        userId: user.id,
        mealType: body.mealType,
        rawText: body.rawText,
        loggedAt: body.loggedAt ? new Date(body.loggedAt) : new Date(),
      }).returning({ id: mealLogs.id });
      const [row] = await tx.insert(logItems).values({
        logId: log.id,
        userId: user.id,
        foodId,
        name: it.name,
        qty: it.qty,
        unit: it.unit,
        grams: it.grams,
        kcal: it.kcal,
        protein: it.protein,
        carbs: it.carbs,
        fat: it.fat,
        micros: it.micros ?? {},
        estimated: it.estimated ?? false,
      }).returning({ id: logItems.id });
      return row.id;
    });

    return NextResponse.json({ ok: true, id }, { status: 201 });
  } catch (e) {
    if (e instanceof Response) return e;
    console.error("restore failed", e);
    return NextResponse.json({ error: "Couldn't restore item" }, { status: 400 });
  }
}
