import "server-only";
import { inArray } from "drizzle-orm";
import { db } from "@/db/client";
import { user } from "@/db/schema";
import { sendMail } from "@/shared/lib/mailer";
import { notification } from "../schema";

type NotificationType = (typeof notification.$inferInsert)["type"];

export type NotifyInput = {
  userIds: string[];
  actorId?: string | null;
  type: NotificationType;
  groupId?: string | null;
  planId?: string | null;
  payload?: Record<string, string | number>;
  /** When present, the same notice also goes out by email. */
  email?: { subject: string; text: string; html?: string };
};

/**
 * The only way features create notifications. The inbox stream picks new rows up
 * within a few seconds; email (if any) is sent after the insert and never throws.
 */
export async function notify(input: NotifyInput) {
  const ids = [...new Set(input.userIds)].filter((id) => id !== input.actorId);
  if (ids.length === 0) return;
  await db.insert(notification).values(
    ids.map((userId) => ({
      userId,
      actorId: input.actorId ?? null,
      type: input.type,
      groupId: input.groupId ?? null,
      planId: input.planId ?? null,
      payload: input.payload ?? {},
    })),
  );
  if (input.email) {
    const rows = await db.select({ email: user.email }).from(user).where(inArray(user.id, ids));
    await Promise.all(rows.map((r) => sendMail({ to: r.email, ...input.email! })));
  }
}
