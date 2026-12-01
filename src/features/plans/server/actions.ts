"use server";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db/client";
import { requireUser } from "@/features/auth";
import { getGroupForMember, memberIds } from "@/features/groups";
import { notify } from "@/features/notifications";
import { formatRange, zonedToUtc } from "@/shared/lib/dates";
import { env } from "@/shared/lib/env";
import { escapeHtml, mailLayout } from "@/shared/lib/mailer";
import { generateSlots } from "../lib/slots";
import { plan, planOption, planRequired } from "../schema";
import { createPlanSchema } from "../validators";
import { getPlanForMember } from "./queries";

export type PlanFormState = { error?: string; fieldErrors?: Record<string, string> } | undefined;

export async function createPlan(_: PlanFormState, form: FormData): Promise<PlanFormState> {
  const me = await requireUser();
  const raw = Object.fromEntries([...form.entries()].filter(([k]) => k !== "required"));
  const parsed = createPlanSchema.safeParse({
    ...raw,
    description: raw.description || undefined,
    location: raw.location || undefined,
    deadline: raw.deadline || undefined,
    required: form.getAll("required").map(String),
  });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[String(i.path[0])] ??= i.message;
    return { error: "Revisa los campos marcados.", fieldErrors };
  }
  const v = parsed.data;
  const g = await getGroupForMember(v.groupId, me.id);
  if (!g) return { error: "No perteneces a este grupo." };
  const members = await memberIds(v.groupId);
  const required = v.required.filter((id) => members.includes(id));
  const slots = generateSlots(v);
  if (slots.length === 0) return { error: "Con esas horas no cabe ninguna franja." };
  if (slots.length > 600) return { error: "Son demasiadas franjas: acorta la ventana o las horas." };

  const planId = await db.transaction(async (tx) => {
    const [row] = await tx
      .insert(plan)
      .values({
        groupId: v.groupId,
        createdBy: me.id,
        title: v.title,
        description: v.description ?? null,
        location: v.location ?? null,
        timezone: v.timezone,
        windowStart: v.windowStart,
        windowEnd: v.windowEnd,
        dayStart: v.dayStart,
        dayEnd: v.dayEnd,
        slotMinutes: v.slotMinutes,
        durationMinutes: v.durationMinutes,
        minAttendees: v.minAttendees,
        prefer: v.prefer,
        deadlineAt: v.deadline ? zonedToUtc(v.deadline, "23:59", v.timezone) : null,
      })
      .returning({ id: plan.id });
    const id = row!.id;
    await tx.insert(planOption).values(slots.map((s) => ({ planId: id, ...s })));
    if (required.length) await tx.insert(planRequired).values(required.map((userId) => ({ planId: id, userId })));
    return id;
  });

  const url = `${env.appUrl}/planes/${planId}`;
  await notify({
    userIds: members,
    actorId: me.id,
    type: "plan_created",
    groupId: v.groupId,
    planId,
    payload: { planTitle: v.title, groupName: g.name },
    email: {
      subject: `${me.name} propone «${v.title}» en ${g.name}`,
      text: `Marca cuándo puedes: ${url}`,
      html: mailLayout(escapeHtml(`«${v.title}»`), `${escapeHtml(me.name)} quiere organizar algo en ${escapeHtml(g.name)}. Marca cuándo puedes para encontrar la mejor fecha.`, { label: "Marcar mi disponibilidad", url }),
    },
  });
  redirect(`/planes/${planId}`);
}

const confirmSchema = z.object({ planId: z.uuid(), startsAt: z.coerce.date(), endsAt: z.coerce.date() });

export async function confirmPlan(form: FormData) {
  const me = await requireUser();
  const v = confirmSchema.parse({ planId: form.get("planId"), startsAt: form.get("startsAt"), endsAt: form.get("endsAt") });
  const found = await getPlanForMember(v.planId, me.id);
  if (!found || found.plan.createdBy !== me.id || found.plan.status !== "open") return;
  await db
    .update(plan)
    .set({ status: "decided", chosenStartsAt: v.startsAt, chosenEndsAt: v.endsAt })
    .where(and(eq(plan.id, v.planId), eq(plan.status, "open")));

  const when = `el ${formatRange(v.startsAt, v.endsAt, found.plan.timezone)}`;
  const url = `${env.appUrl}/planes/${v.planId}`;
  await notify({
    userIds: await memberIds(found.plan.groupId),
    actorId: me.id,
    type: "plan_decided",
    groupId: found.plan.groupId,
    planId: v.planId,
    payload: { planTitle: found.plan.title, when },
    email: {
      subject: `«${found.plan.title}» quedó para ${when}`,
      text: `Agrégalo a tu calendario: ${url}`,
      html: mailLayout(escapeHtml(`«${found.plan.title}» ya tiene fecha`), `Quedó para ${escapeHtml(when)} (hora de ${escapeHtml(found.plan.timezone)}).`, { label: "Ver y agregar a mi calendario", url }),
    },
  });
  revalidatePath(`/planes/${v.planId}`);
}

export async function cancelPlan(planId: string) {
  const me = await requireUser();
  const found = await getPlanForMember(planId, me.id);
  if (!found || found.plan.createdBy !== me.id || found.plan.status === "cancelled") return;
  await db.update(plan).set({ status: "cancelled" }).where(eq(plan.id, planId));
  await notify({
    userIds: await memberIds(found.plan.groupId),
    actorId: me.id,
    type: "plan_cancelled",
    groupId: found.plan.groupId,
    planId,
    payload: { planTitle: found.plan.title },
  });
  revalidatePath(`/planes/${planId}`);
}

export async function reopenPlan(planId: string) {
  const me = await requireUser();
  const found = await getPlanForMember(planId, me.id);
  if (!found || found.plan.createdBy !== me.id) return;
  await db.update(plan).set({ status: "open", chosenStartsAt: null, chosenEndsAt: null }).where(eq(plan.id, planId));
  revalidatePath(`/planes/${planId}`);
}
