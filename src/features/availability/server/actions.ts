"use server";
import { and, count, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db/client";
import { planOption } from "@/db/schema";
import { requireUser } from "@/features/auth";
import { calendarBusyFor } from "@/features/calendar";
import { notify } from "@/features/notifications";
import { getPlanForMember, optionIdsOfPlan } from "@/features/plans";
import { availability } from "../schema";

const changesSchema = z
  .array(z.object({ optionId: z.uuid(), status: z.enum(["yes", "maybe", "no"]).nullable() }))
  .max(1000);

export type SaveResult = { ok: true } | { ok: false; error: string };

async function guard(planId: string, userId: string) {
  const found = await getPlanForMember(planId, userId);
  if (!found) return { error: "No perteneces a este plan." } as const;
  if (found.plan.status !== "open") return { error: "Este plan ya no acepta respuestas." } as const;
  if (found.plan.deadlineAt && found.plan.deadlineAt < new Date()) return { error: "Ya pasó la fecha límite para responder." } as const;
  return { found } as const;
}

/** Batched upsert of the viewer's answers; null clears a cell. */
export async function saveAvailability(planId: string, input: unknown): Promise<SaveResult> {
  const me = await requireUser();
  const parsed = changesSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Datos inválidos." };
  const g = await guard(planId, me.id);
  if ("error" in g) return { ok: false, error: g.error! };

  const valid = await optionIdsOfPlan(planId);
  const changes = parsed.data.filter((c) => valid.has(c.optionId));
  if (changes.length === 0) return { ok: true };

  const [before] = await db
    .select({ n: count() })
    .from(availability)
    .where(and(eq(availability.userId, me.id), inArray(availability.optionId, [...valid])));

  const now = new Date();
  const set = changes.filter((c) => c.status !== null);
  const clear = changes.filter((c) => c.status === null).map((c) => c.optionId);
  await db.transaction(async (tx) => {
    if (set.length) {
      for (const status of ["yes", "maybe", "no"] as const) {
        const ids = set.filter((c) => c.status === status).map((c) => c.optionId);
        if (!ids.length) continue;
        await tx
          .insert(availability)
          .values(ids.map((optionId) => ({ optionId, userId: me.id, status, updatedAt: now })))
          .onConflictDoUpdate({ target: [availability.optionId, availability.userId], set: { status, updatedAt: now } });
      }
    }
    if (clear.length) await tx.delete(availability).where(and(eq(availability.userId, me.id), inArray(availability.optionId, clear)));
  });

  // First answer on this plan: tell the organizer once.
  if ((before?.n ?? 0) === 0 && set.length > 0) {
    await notify({
      userIds: [g.found.plan.createdBy],
      actorId: me.id,
      type: "response",
      groupId: g.found.plan.groupId,
      planId,
      payload: { planTitle: g.found.plan.title },
    });
  }
  return { ok: true };
}

/** Fills the viewer's unanswered slots from their calendars: busy → no, free → yes. */
export async function prefillFromCalendar(planId: string): Promise<SaveResult & { filled?: number }> {
  const me = await requireUser();
  const g = await guard(planId, me.id);
  if ("error" in g) return { ok: false, error: g.error! };
  const options = await db.select().from(planOption).where(eq(planOption.planId, planId));
  const mine = await db
    .select({ optionId: availability.optionId })
    .from(availability)
    .where(and(eq(availability.userId, me.id), inArray(availability.optionId, options.map((o) => o.id))));
  const answered = new Set(mine.map((m) => m.optionId));
  const { busy, withCalendar } = await calendarBusyFor([me.id], options);
  if (!withCalendar.has(me.id)) return { ok: false, error: "Agrega bloques en tu calendario o conecta Google Calendar primero." };
  const changes = options
    .filter((o) => !answered.has(o.id))
    .map((o) => ({ optionId: o.id, status: busy.has(`${o.id}:${me.id}`) ? ("no" as const) : ("yes" as const) }));
  const r = await saveAvailability(planId, changes);
  return r.ok ? { ok: true, filled: changes.length } : r;
}
