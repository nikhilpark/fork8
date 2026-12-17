import { NextResponse } from "next/server";
import { requireUser } from "@/lib/supabase/server";
import { db } from "@/db";
import { mealLogs, logItems } from "@/db/schema";
import { SaveLogBody } from "@/lib/types";
import { createFood } from "@/lib/foodsServer";

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = SaveLogBody.parse(await req.json());

    const logId = await db.transaction(async (tx) => {
      const [log] = await tx.insert(mealLogs).values({
        userId: user.id, mealType: body.mealType, rawText: body.rawText,
        loggedAt: body.loggedAt ? new Date(body.loggedAt) : new Date(),
      }).returning({ id: mealLogs.id });

      const rows = [];
      for (const i of body.items) {
        const foodId = i.newFood ? await createFood(tx, user.id, i.newFood) : i.foodId;
        rows.push({
          logId: log.id, userId: user.id, foodId, name: i.name, qty: i.qty, unit: i.unit,
          grams: i.grams, kcal: i.kcal, protein: i.protein, carbs: i.carbs, fat: i.fat,
          micros: i.micros, estimated: i.estimated,
        });
      }
      await tx.insert(logItems).values(rows);
      return log.id;
    });

    return NextResponse.json({ id: logId }, { status: 201 });
  } catch (e) {
    if (e instanceof Response) return e;
    console.error("save failed", e);
    return NextResponse.json({ error: "Couldn't save" }, { status: 400 });
  }
}
