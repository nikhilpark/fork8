import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/supabase/server";
import { db } from "@/db";
import { dayTypes } from "@/db/schema";
import { DAY_TYPES } from "@/lib/dayTypes";

const Body = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  type: z.enum(DAY_TYPES),
});

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = Body.parse(await req.json());
    const now = new Date();
    await db
      .insert(dayTypes)
      .values({ userId: user.id, date: body.date, type: body.type, updatedAt: now })
      .onConflictDoUpdate({
        target: [dayTypes.userId, dayTypes.date],
        set: { type: body.type, updatedAt: now },
      });
    return NextResponse.json({ date: body.date, type: body.type });
  } catch (e) {
    if (e instanceof Response) return e;
    console.error("day-type failed", e);
    return NextResponse.json({ error: "Couldn't update day type" }, { status: 400 });
  }
}
