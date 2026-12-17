import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { requireUser } from "@/lib/supabase/server";
import { db } from "@/db";
import { goals } from "@/db/schema";

const Body = z.object({
  kcal: z.number().int().min(1000).max(6000),
  proteinG: z.number().int().min(20).max(400),
  carbsG: z.number().int().min(0).max(800),
  fatG: z.number().int().min(10).max(300),
});

// Applies an adaptive target suggestion as a new goal row (keeps goal history).
export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const b = Body.parse(await req.json());
    const [latest] = await db.select().from(goals)
      .where(eq(goals.userId, user.id)).orderBy(desc(goals.startedAt)).limit(1);
    if (!latest) return NextResponse.json({ error: "Finish onboarding first" }, { status: 400 });

    const [goal] = await db.insert(goals).values({
      userId: user.id,
      type: latest.type,
      rateKgPerWeek: latest.rateKgPerWeek,
      targetWeightKg: latest.targetWeightKg,
      source: "adaptive",
      kcal: b.kcal,
      proteinG: b.proteinG,
      carbsG: b.carbsG,
      fatG: b.fatG,
    }).returning();

    return NextResponse.json({ ok: true, goal }, { status: 201 });
  } catch (e) {
    if (e instanceof Response) return e;
    console.error("goal apply failed", e);
    return NextResponse.json({ error: "Couldn't update targets" }, { status: 400 });
  }
}
