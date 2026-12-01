import "server-only";
import { and, count, desc, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { user } from "@/db/schema";
import { notification } from "../schema";

export async function listNotifications(userId: string, limit = 60) {
  return db
    .select({
      id: notification.id,
      type: notification.type,
      payload: notification.payload,
      groupId: notification.groupId,
      planId: notification.planId,
      readAt: notification.readAt,
      createdAt: notification.createdAt,
      actorId: notification.actorId,
      actorName: user.name,
    })
    .from(notification)
    .leftJoin(user, eq(user.id, notification.actorId))
    .where(eq(notification.userId, userId))
    .orderBy(desc(notification.createdAt))
    .limit(limit);
}

export async function unreadCount(userId: string) {
  const [row] = await db
    .select({ n: count() })
    .from(notification)
    .where(and(eq(notification.userId, userId), isNull(notification.readAt)));
  return row?.n ?? 0;
}

/**
 * One cheap snapshot per stream tick: unread count, newest notification and the
 * newest availability change in any plan of the user's groups.
 */
export async function streamSnapshot(userId: string) {
  const result = await db.execute<{ unread: number; latest: string | null; changed: string | null }>(sql`
    select
      (select count(*)::int from notification n where n.user_id = ${userId} and n.read_at is null) as unread,
      (select max(n.created_at)::text from notification n where n.user_id = ${userId}) as latest,
      (select max(a.updated_at)::text
         from availability a
         join plan_option o on o.id = a.option_id
         join plan p on p.id = o.plan_id
         join group_member gm on gm.group_id = p.group_id
        where gm.user_id = ${userId} and p.status = 'open') as changed
  `);
  const row = (result as unknown as { rows: Array<{ unread: number; latest: string | null; changed: string | null }> }).rows[0];
  return row ?? { unread: 0, latest: null, changed: null };
}
