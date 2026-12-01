"use server";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db/client";
import { requireUser } from "@/features/auth";
import { busyBlock } from "../schema";
import { busyBlockSchema } from "../validators";
import { disconnectGoogleCalendar, syncGoogleBusy } from "./google";

export type FormState = { error?: string; ok?: string } | undefined;

export async function addBusyBlock(_: FormState, form: FormData): Promise<FormState> {
  const me = await requireUser();
  const parsed = busyBlockSchema.safeParse({
    title: form.get("title"),
    weekdays: form.getAll("weekdays"),
    startTime: form.get("startTime"),
    endTime: form.get("endTime"),
    startsOn: form.get("startsOn"),
    endsOn: form.get("endsOn") ?? "",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  await db.insert(busyBlock).values({ userId: me.id, ...parsed.data, endsOn: parsed.data.endsOn ?? null });
  revalidatePath("/calendario");
  return { ok: "Bloque guardado" };
}

export async function deleteBusyBlock(id: string) {
  const me = await requireUser();
  await db.delete(busyBlock).where(and(eq(busyBlock.id, id), eq(busyBlock.userId, me.id)));
  revalidatePath("/calendario");
}

export async function refreshGoogle() {
  const me = await requireUser();
  const from = new Date();
  const to = new Date(Date.now() + 60 * 86400000);
  const r = await syncGoogleBusy(me.id, from, to, { force: true });
  revalidatePath("/calendario");
  return r;
}

export async function disconnectGoogle() {
  const me = await requireUser();
  await disconnectGoogleCalendar(me.id);
  revalidatePath("/calendario");
}
