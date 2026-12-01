import "server-only";
import { asc, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db/client";
import { availability, user } from "@/db/schema";
import { getGroupForMember, listMembers } from "@/features/groups";
import { plan, planOption, planRequired } from "../schema";

export type PlanRow = typeof plan.$inferSelect;

export async function listGroupPlans(groupId: string) {
  return db.select().from(plan).where(eq(plan.groupId, groupId)).orderBy(asc(plan.status), desc(plan.createdAt));
}

/** Everything the plan page needs, or null when the viewer is not in the group. */
export async function getPlanView(planId: string, viewerId: string) {
  const [p] = await db.select().from(plan).where(eq(plan.id, planId));
  if (!p) return null;
  const g = await getGroupForMember(p.groupId, viewerId);
  if (!g) return null;
  const [members, required, options, creator] = await Promise.all([
    listMembers(p.groupId),
    db.select({ userId: planRequired.userId }).from(planRequired).where(eq(planRequired.planId, p.id)),
    db.select().from(planOption).where(eq(planOption.planId, p.id)).orderBy(asc(planOption.startsAt)),
    db.select({ name: user.name }).from(user).where(eq(user.id, p.createdBy)),
  ]);
  const answers = options.length
    ? await db
        .select({ optionId: availability.optionId, userId: availability.userId, status: availability.status })
        .from(availability)
        .where(inArray(availability.optionId, options.map((o) => o.id)))
    : [];
  return {
    plan: p,
    group: g,
    creatorName: creator[0]?.name ?? "",
    members,
    required: new Set(required.map((r) => r.userId)),
    options,
    answers,
  };
}

export async function getPlanForMember(planId: string, userId: string) {
  const [p] = await db.select().from(plan).where(eq(plan.id, planId));
  if (!p) return null;
  const g = await getGroupForMember(p.groupId, userId);
  return g ? { plan: p, group: g } : null;
}

export async function optionIdsOfPlan(planId: string) {
  const rows = await db.select({ id: planOption.id }).from(planOption).where(eq(planOption.planId, planId));
  return new Set(rows.map((r) => r.id));
}
