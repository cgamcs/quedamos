"use server";
import { randomBytes } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db/client";
import { user } from "@/db/schema";
import { requireUser } from "@/features/auth";
import { notify } from "@/features/notifications";
import { env } from "@/shared/lib/env";
import { escapeHtml, mailLayout, sendMail } from "@/shared/lib/mailer";
import { group, groupInvite, groupMember } from "../schema";
import { createGroupSchema, inviteEmailSchema } from "../validators";
import { getGroupForMember, memberIds, resolveInvite } from "./queries";

export type FormState = { error?: string; ok?: string } | undefined;

const token = (bytes = 12) => randomBytes(bytes).toString("base64url");

export async function createGroup(_: FormState, form: FormData): Promise<FormState> {
  const me = await requireUser();
  const parsed = createGroupSchema.safeParse({ name: form.get("name"), color: form.get("color") || undefined });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const id = await db.transaction(async (tx) => {
    const [g] = await tx
      .insert(group)
      .values({ name: parsed.data.name, color: parsed.data.color, ownerId: me.id, inviteCode: token(9) })
      .returning({ id: group.id });
    await tx.insert(groupMember).values({ groupId: g!.id, userId: me.id, role: "owner" });
    return g!.id;
  });
  redirect(`/grupos/${id}`);
}

export async function inviteByEmail(_: FormState, form: FormData): Promise<FormState> {
  const me = await requireUser();
  const parsed = inviteEmailSchema.safeParse({ groupId: form.get("groupId"), email: form.get("email") });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const g = await getGroupForMember(parsed.data.groupId, me.id);
  if (!g) return { error: "No perteneces a este grupo." };
  const email = parsed.data.email.toLowerCase();

  const t = token();
  await db.insert(groupInvite).values({
    groupId: g.id,
    invitedBy: me.id,
    email,
    token: t,
    expiresAt: new Date(Date.now() + 7 * 86400000),
  });
  const url = `${env.appUrl}/invitacion/${t}`;
  const subject = `${me.name} te invitó a ${g.name} en Quedamos`;
  await sendMail({
    to: email,
    subject,
    text: `${me.name} te invitó al grupo ${g.name}. Únete aquí (el enlace dura 7 días): ${url}`,
    html: mailLayout(escapeHtml(subject), "Únete al grupo para decidir juntos cuándo se ven. El enlace dura 7 días.", { label: "Unirme al grupo", url }),
  });
  const [existing] = await db.select({ id: user.id }).from(user).where(eq(user.email, email));
  if (existing) {
    await notify({ userIds: [existing.id], actorId: me.id, type: "invite", groupId: g.id, payload: { groupName: g.name, inviteUrl: `/invitacion/${t}` } });
  }
  return { ok: `Invitación enviada a ${email}` };
}

export async function acceptInvite(linkToken: string) {
  const me = await requireUser();
  const found = await resolveInvite(linkToken);
  if (!found) redirect("/grupos?invitacion=invalida");
  if (found.invite && (found.invite.acceptedAt || found.invite.expiresAt < new Date())) redirect("/grupos?invitacion=vencida");

  const joined = await db.transaction(async (tx) => {
    const inserted = await tx
      .insert(groupMember)
      .values({ groupId: found.group.id, userId: me.id, role: "member" })
      .onConflictDoNothing()
      .returning({ userId: groupMember.userId });
    if (found.invite) await tx.update(groupInvite).set({ acceptedAt: new Date() }).where(eq(groupInvite.id, found.invite.id));
    return inserted.length > 0;
  });
  if (joined) {
    await notify({
      userIds: await memberIds(found.group.id),
      actorId: me.id,
      type: "member_joined",
      groupId: found.group.id,
      payload: { groupName: found.group.name },
    });
  }
  redirect(`/grupos/${found.group.id}`);
}

export async function leaveGroup(groupId: string) {
  const me = await requireUser();
  const g = await getGroupForMember(groupId, me.id);
  if (!g) redirect("/grupos");
  if (g.role === "owner") {
    const others = (await memberIds(groupId)).filter((id) => id !== me.id);
    if (others.length > 0) {
      // Hand ownership to the longest-standing member before leaving.
      await db.transaction(async (tx) => {
        await tx.update(groupMember).set({ role: "owner" }).where(and(eq(groupMember.groupId, groupId), eq(groupMember.userId, others[0]!)));
        await tx.update(group).set({ ownerId: others[0]! }).where(eq(group.id, groupId));
        await tx.delete(groupMember).where(and(eq(groupMember.groupId, groupId), eq(groupMember.userId, me.id)));
      });
    } else {
      await db.delete(group).where(eq(group.id, groupId));
    }
  } else {
    await db.delete(groupMember).where(and(eq(groupMember.groupId, groupId), eq(groupMember.userId, me.id)));
  }
  revalidatePath("/grupos");
  redirect("/grupos");
}

export async function setMemberRole(groupId: string, userId: string, role: "admin" | "member") {
  const me = await requireUser();
  const g = await getGroupForMember(groupId, me.id);
  if (!g || g.role !== "owner" || userId === me.id) return;
  await db.update(groupMember).set({ role }).where(and(eq(groupMember.groupId, groupId), eq(groupMember.userId, userId)));
  revalidatePath(`/grupos/${groupId}`);
}
