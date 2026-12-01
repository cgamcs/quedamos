import { sql } from "drizzle-orm";
import { index, jsonb, pgEnum, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { user } from "../auth/schema";
import { group } from "../groups/schema";
import { plan } from "../plans/schema";

export const notificationType = pgEnum("notification_type", [
  "invite",
  "member_joined",
  "plan_created",
  "response",
  "reminder",
  "plan_decided",
  "plan_cancelled",
]);

export const notification = pgTable(
  "notification",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    actorId: text("actor_id").references(() => user.id, { onDelete: "set null" }),
    type: notificationType("type").notNull(),
    groupId: uuid("group_id").references(() => group.id, { onDelete: "cascade" }),
    planId: uuid("plan_id").references(() => plan.id, { onDelete: "cascade" }),
    payload: jsonb("payload").$type<Record<string, string | number>>().notNull().default({}),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("notification_user_created_idx").on(t.userId, t.createdAt),
    index("notification_unread_idx").on(t.userId, t.createdAt).where(sql`${t.readAt} is null`),
  ],
);
