import { NextResponse } from "next/server";
import { and, desc, eq, gte, inArray, lte, sql } from "drizzle-orm";
import { z } from "zod";
import { requireUser } from "@/lib/supabase/server";
import { db } from "@/db";
import { dayTypes, goals, mealLogs, logItems, profiles, foods, portionUnits } from "@/db/schema";
import { computeStreak } from "@/lib/streak";
import { buildWeekly, mondayOf } from "@/lib/weekly";
import { normalizeDayType } from "@/lib/dayTypes";

const Query = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  tz: z.string().default("Asia/Hong_Kong"),
});

export async function GET(req: Request) {
  try {
    const user = await requireUser();
    const url = new URL(req.url);
    const { date, tz } = Query.parse({
      date: url.searchParams.get("date"),
      tz: url.searchParams.get("tz") ?? undefined,
    });

    const logs = await db.select().from(mealLogs).where(and(
      eq(mealLogs.userId, user.id),
      sql`(${mealLogs.loggedAt} at time zone ${tz})::date = ${date}::date`
    )).orderBy(mealLogs.loggedAt);

    const items = logs.length
      ? await db.select().from(logItems).where(and(
          eq(logItems.userId, user.id),
          inArray(logItems.logId, logs.map((l) => l.id))
        ))
      : [];

    // Attach food candidates so the client can edit quantities/units/swaps locally.
    const foodIds = [...new Set(items.map((i) => i.foodId).filter(Boolean))] as string[];
    const [foodRows, portionRows] = foodIds.length
      ? await Promise.all([
          db.select().from(foods).where(inArray(foods.id, foodIds)),
          db.select().from(portionUnits).where(inArray(portionUnits.foodId, foodIds)),
        ])
      : [[], []];
    const foodMap = new Map<string, any>();
    for (const f of foodRows) {
      const portions: Record<string, number> = {};
      for (const p of portionRows) if (p.foodId === f.id) portions[p.unit] = p.grams;
      foodMap.set(f.id, {
        foodId: f.id,
        name: f.name,
        source: f.source,
        verified: !!f.verified,
        kcal100: f.kcal100,
        protein100: f.protein100,
        carbs100: f.carbs100,
        fat100: f.fat100,
        fiber100: f.fiber100 ?? 0,
        micros: (f.micros ?? {}) as Record<string, number>,
        portions,
      });
    }
    const itemsWithFood = items.map((i) => ({
      ...i,
      food: i.foodId ? foodMap.get(i.foodId) ?? null : null,
    }));

    const totals = { kcal: 0, protein: 0, carbs: 0, fat: 0, micros: {} as Record<string, number> };
    for (const i of items) {
      totals.kcal += i.kcal; totals.protein += i.protein;
      totals.carbs += i.carbs; totals.fat += i.fat;
      for (const [k, v] of Object.entries(i.micros ?? {}))
        totals.micros[k] = (totals.micros[k] ?? 0) + Number(v);
    }
    const r = (n: number) => Math.round(n * 10) / 10;
    totals.kcal = Math.round(totals.kcal);
    totals.protein = r(totals.protein); totals.carbs = r(totals.carbs); totals.fat = r(totals.fat);
    for (const k in totals.micros) totals.micros[k] = r(totals.micros[k]);

    const streakQ: any = await db.execute(sql`
  select to_char((ml.logged_at at time zone ${tz})::date, 'YYYY-MM-DD') as day
  from meal_logs ml join log_items li on li.log_id = ml.id
  where ml.user_id = ${user.id}
    and (ml.logged_at at time zone ${tz})::date >= (now() at time zone ${tz})::date - 364
  group by 1
  having sum(li.kcal) > 0`);
const { streak, loggedToday } = computeStreak(
  new Set<string>((streakQ.rows ?? streakQ).map((r: any) => r.day)),
  tz,
);

    // current week (Mon–Sun of the requested date) against the latest goal
    const monday = mondayOf(date);
    const weekQ: any = await db.execute(sql`
      select to_char((ml.logged_at at time zone ${tz})::date, 'YYYY-MM-DD') as day,
             sum(li.kcal)::float8 as kcal, sum(li.protein)::float8 as protein,
             sum(li.carbs)::float8 as carbs, sum(li.fat)::float8 as fat
      from meal_logs ml join log_items li on li.log_id = ml.id
      where ml.user_id = ${user.id}
        and (ml.logged_at at time zone ${tz})::date >= ${monday}::date
        and (ml.logged_at at time zone ${tz})::date < ${monday}::date + 7
      group by 1`);
    const [goal] = await db.select().from(goals)
      .where(eq(goals.userId, user.id)).orderBy(desc(goals.startedAt)).limit(1);
    const [profile] = await db.select().from(profiles).where(eq(profiles.id, user.id));
    const weekEnd = new Date(Date.parse(`${monday}T00:00:00Z`) + 6 * 864e5)
      .toISOString().slice(0, 10);
    const dtRows = await db.select().from(dayTypes).where(and(
      eq(dayTypes.userId, user.id),
      gte(dayTypes.date, monday),
      lte(dayTypes.date, weekEnd),
    ));
    const dtMap: Record<string, string> = {};
    for (const r of dtRows) dtMap[r.date] = r.type;
    const dayType = normalizeDayType(dtMap[date]);
    const dayTypeLocked = Object.prototype.hasOwnProperty.call(dtMap, date);
    const num = (v: any) => Number(v) || 0;
    const week = goal
      ? buildWeekly({
          today: date,
          dayRows: (weekQ.rows ?? weekQ).map((r: any) => ({
            day: r.day, kcal: num(r.kcal), protein: num(r.protein), carbs: num(r.carbs), fat: num(r.fat),
          })),
          targets: { kcal: goal.kcal, proteinG: goal.proteinG, carbsG: goal.carbsG, fatG: goal.fatG },
          dayTypes: dtMap,
          sex: profile?.sex ?? "male",
        })
      : null;

   return NextResponse.json({
  logs: logs.map((l) => ({ ...l, items: itemsWithFood.filter((i) => i.logId === l.id) })),
  totals,
  streak,
  loggedToday,
  week,
  dayType,
  dayTypeLocked,
});
  } catch (e) {
    if (e instanceof Response) return e;
    console.error("day failed", e);
    return NextResponse.json({ error: "Couldn't load day" }, { status: 400 });
  }
}