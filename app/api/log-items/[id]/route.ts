import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { requireUser } from "@/lib/supabase/server";
import { db } from "@/db";
import { foods, logItems, mealLogs } from "@/db/schema";
import { MEAL_TYPES, NewFood } from "@/lib/types";
import { createFood } from "@/lib/foodsServer";

type Ctx = { params: Promise<{ id: string }> };

const PatchBody = z.object({
  qty: z.number().positive().max(1000).optional(),
  unit: z.string().trim().min(1).max(30).optional(),
  grams: z.number().positive().max(100000).optional(),
  name: z.string().trim().min(1).max(120).optional(),
  foodId: z.string().uuid().nullable().optional(),
  kcal: z.number().min(0).max(100000).optional(),
  protein: z.number().min(0).max(10000).optional(),
  carbs: z.number().min(0).max(10000).optional(),
  fat: z.number().min(0).max(10000).optional(),
  micros: z.record(z.string(), z.number()).optional(),
  estimated: z.boolean().optional(),
  mealType: z.enum(MEAL_TYPES).optional(),
  newFood: NewFood.optional(),
});

export async function DELETE(_: Request, { params }: Ctx) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const [existing] = await db.select().from(logItems)
      .where(and(eq(logItems.id, id), eq(logItems.userId, user.id)));
    if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const [log] = await db.select().from(mealLogs).where(eq(mealLogs.id, existing.logId));

    await db.delete(logItems).where(and(eq(logItems.id, id), eq(logItems.userId, user.id)));
    const left = await db.select({ id: logItems.id }).from(logItems)
      .where(eq(logItems.logId, existing.logId)).limit(1);
    if (!left.length) {
      await db.delete(mealLogs).where(and(eq(mealLogs.id, existing.logId), eq(mealLogs.userId, user.id)));
    }

    return NextResponse.json({
      ok: true,
      snapshot: {
        mealType: log?.mealType ?? "snack",
        loggedAt: log?.loggedAt?.toISOString?.() ?? null,
        rawText: log?.rawText ?? "",
        item: existing,
      },
    });
  } catch (e) {
    if (e instanceof Response) return e;
    console.error(e);
    return NextResponse.json({ error: "Couldn't delete" }, { status: 400 });
  }
}

export async function PATCH(req: Request, { params }: Ctx) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const body = PatchBody.parse(await req.json());

    const [item] = await db.select().from(logItems)
      .where(and(eq(logItems.id, id), eq(logItems.userId, user.id)));
    if (!item) return NextResponse.json({ error: "Not found" }, { status: 404 });
    const [log] = await db.select().from(mealLogs).where(eq(mealLogs.id, item.logId));

    const hasNutrition =
      body.kcal !== undefined || body.protein !== undefined || body.carbs !== undefined ||
      body.fat !== undefined || body.grams !== undefined || body.unit !== undefined ||
      body.foodId !== undefined || body.newFood !== undefined || body.name !== undefined;

    const updated = await db.transaction(async (tx) => {
      let patch: Record<string, any> = {};

      if (hasNutrition) {
        let foodId = body.foodId !== undefined ? body.foodId : item.foodId;
        if (body.newFood) foodId = await createFood(tx, user.id, body.newFood);
        if (foodId) {
          const [f] = await tx.select({ id: foods.id }).from(foods).where(eq(foods.id, foodId));
          if (!f) foodId = null;
        }
        patch = {
          qty: body.qty ?? item.qty,
          unit: body.unit ?? item.unit,
          grams: body.grams ?? item.grams,
          name: body.name ?? (body.newFood?.name ?? item.name),
          foodId,
          kcal: body.kcal ?? item.kcal,
          protein: body.protein ?? item.protein,
          carbs: body.carbs ?? item.carbs,
          fat: body.fat ?? item.fat,
          micros: body.micros ?? item.micros ?? {},
          estimated: body.estimated ?? item.estimated ?? false,
        };
      } else if (body.qty !== undefined) {
        // Backwards-compatible partial update: scale nutrition proportionally.
        const f = body.qty / item.qty;
        const r = (n: number) => Math.round(n * 10) / 10;
        patch = {
          qty: body.qty,
          grams: r(item.grams * f),
          kcal: Math.round(item.kcal * f),
          protein: r(item.protein * f),
          carbs: r(item.carbs * f),
          fat: r(item.fat * f),
          micros: Object.fromEntries(Object.entries(item.micros ?? {}).map(([k, v]) => [k, r(Number(v) * f)])),
        };
      }

      let targetLogId = item.logId;
      if (body.mealType && log && body.mealType !== log.mealType) {
        const [newLog] = await tx.insert(mealLogs).values({
          userId: user.id,
          mealType: body.mealType,
          rawText: log.rawText,
          loggedAt: log.loggedAt,
        }).returning({ id: mealLogs.id });
        targetLogId = newLog.id;
        patch = { ...patch, logId: targetLogId };
      }

      const [row] = await tx.update(logItems).set(patch)
        .where(and(eq(logItems.id, id), eq(logItems.userId, user.id)))
        .returning();

      if (targetLogId !== item.logId) {
        const left = await tx.select({ id: logItems.id }).from(logItems)
          .where(eq(logItems.logId, item.logId)).limit(1);
        if (!left.length) {
          await tx.delete(mealLogs).where(and(eq(mealLogs.id, item.logId), eq(mealLogs.userId, user.id)));
        }
      }
      return row;
    });

    return NextResponse.json({ ok: true, item: updated, mealType: body.mealType ?? log?.mealType ?? "snack" });
  } catch (e) {
    if (e instanceof Response) return e;
    console.error(e);
    return NextResponse.json({ error: "Couldn't update" }, { status: 400 });
  }
}
