import "server-only";
import { and, asc, count, eq, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { plan, user } from "@/db/schema";
import { group, groupInvite, groupMember } from "../schema";

export async function listMyGroups(userId: string) {
  return db
    .select({
      id: group.id,
      name: group.name,
      color: group.color,
      role: groupMember.role,
      members: sql<number>`(select count(*)::int from group_member m where m.group_id = ${group.id})`,
      openPlans: sql<number>`(select count(*)::int from plan p where p.group_id = ${group.id} and p.status = 'open')`,
    })
    .from(groupMember)
    .innerJoin(group, eq(group.id, groupMember.groupId))
    .where(eq(groupMember.userId, userId))
    .orderBy(asc(group.name));
}

/** The group if `userId` belongs to it, with their role; otherwise null. */
export async function getGroupForMember(groupId: string, userId: string) {
  const [row] = await db
    .select({ id: group.id, name: group.name, color: group.color, inviteCode: group.inviteCode, ownerId: group.ownerId, role: groupMember.role })
    .from(group)
    .innerJoin(groupMember, and(eq(groupMember.groupId, group.id), eq(groupMember.userId, userId)))
    .where(eq(group.id, groupId));
  return row ?? null;
}

export async function listMembers(groupId: string) {
  return db
    .select({ id: user.id, name: user.name, email: user.email, role: groupMember.role, joinedAt: groupMember.joinedAt })
    .from(groupMember)
    .innerJoin(user, eq(user.id, groupMember.userId))
    .where(eq(groupMember.groupId, groupId))
    .orderBy(asc(groupMember.joinedAt));
}

export async function memberIds(groupId: string) {
  const rows = await db.select({ id: groupMember.userId }).from(groupMember).where(eq(groupMember.groupId, groupId));
  return rows.map((r) => r.id);
}

export async function isMember(groupId: string, userId: string) {
  const [row] = await db
    .select({ n: count() })
    .from(groupMember)
    .where(and(eq(groupMember.groupId, groupId), eq(groupMember.userId, userId)));
  return (row?.n ?? 0) > 0;
}

/** Resolves a link token: a group's reusable code or a one-time e-mail invite. */
export async function resolveInvite(token: string) {
  const [byCode] = await db.select({ id: group.id, name: group.name }).from(group).where(eq(group.inviteCode, token));
  if (byCode) return { group: byCode, invite: null };
  const [row] = await db
    .select({ id: groupInvite.id, expiresAt: groupInvite.expiresAt, acceptedAt: groupInvite.acceptedAt, groupId: group.id, groupName: group.name })
    .from(groupInvite)
    .innerJoin(group, eq(group.id, groupInvite.groupId))
    .where(eq(groupInvite.token, token));
  if (!row) return null;
  return { group: { id: row.groupId, name: row.groupName }, invite: { id: row.id, expiresAt: row.expiresAt, acceptedAt: row.acceptedAt } };
}

export async function openPlansCount(groupId: string) {
  const [row] = await db.select({ n: count() }).from(plan).where(and(eq(plan.groupId, groupId), eq(plan.status, "open")));
  return row?.n ?? 0;
}
