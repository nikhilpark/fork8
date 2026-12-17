import { NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { requireUser } from "@/lib/supabase/server";
import { db } from "@/db";
import { profiles } from "@/db/schema";
import { suggestMeal } from "@/lib/parser/suggestion";
import { normalizeDayType } from "@/lib/dayTypes";

export const maxDuration = 30;

const Body = z.object({
  mealType: z.enum(["Breakfast", "Lunch", "Dinner", "Snack"]),
  kcalLeft: z.number().min(-5000).max(8000),
  proteinLeft: z.number().min(-400).max(400),
  dayType: z.string().optional(),
});

// in-memory per-user daily cap (resets on restart)
const used = new Map<string, { day: string; n: number }>();
function allow(userId: string, limit = 25) {
  const day = new Date().toISOString().slice(0, 10);
  const e = used.get(userId);
  if (!e || e.day !== day) {
    used.set(userId, { day, n: 1 });
    return true;
  }
  if (e.n >= limit) return false;
  e.n++;
  return true;
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = Body.parse(await req.json());
    if (!allow(user.id))
      return NextResponse.json(
        { error: "Daily limit for meal suggestions reached. Try again tomorrow." },
        { status: 429 },
      );
    const [profile] = await db.select().from(profiles).where(eq(profiles.id, user.id));
    const suggestion = await suggestMeal({
      mealType: body.mealType,
      kcalLeft: body.kcalLeft,
      proteinLeft: body.proteinLeft,
      dietType: profile?.dietType,
      dayType: normalizeDayType(body.dayType),
    });
    return NextResponse.json({ suggestion });
  } catch (e) {
    if (e instanceof Response) return e;
    console.error("meal-suggestion failed", e);
    return NextResponse.json(
      { error: "Couldn't come up with a suggestion right now." },
      { status: 400 },
    );
  }
}
