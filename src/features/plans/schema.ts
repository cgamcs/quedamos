import { sql } from "drizzle-orm";
import { check, date, index, integer, pgEnum, pgTable, primaryKey, text, time, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { user } from "../auth/schema";
import { group } from "../groups/schema";

export const planStatus = pgEnum("plan_status", ["open", "decided", "cancelled"]);
export const planPreference = pgEnum("plan_preference", ["any", "weekend", "weekday"]);

export const plan = pgTable(
  "plan",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    groupId: uuid("group_id")
      .notNull()
      .references(() => group.id, { onDelete: "cascade" }),
    createdBy: text("created_by")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description"),
    location: text("location"),
    timezone: text("timezone").notNull(),
    windowStart: date("window_start").notNull(),
    windowEnd: date("window_end").notNull(),
    dayStart: time("day_start").notNull(),
    dayEnd: time("day_end").notNull(),
    slotMinutes: integer("slot_minutes").notNull(),
    durationMinutes: integer("duration_minutes").notNull(),
    minAttendees: integer("min_attendees").notNull().default(2),
    prefer: planPreference("prefer").notNull().default("any"),
    deadlineAt: timestamp("deadline_at", { withTimezone: true }),
    status: planStatus("status").notNull().default("open"),
    chosenStartsAt: timestamp("chosen_starts_at", { withTimezone: true }),
    chosenEndsAt: timestamp("chosen_ends_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("plan_group_status_idx").on(t.groupId, t.status),
    check("plan_window_ok", sql`${t.windowEnd} >= ${t.windowStart} and ${t.windowEnd} - ${t.windowStart} <= 21`),
    check("plan_hours_ok", sql`${t.dayStart} < ${t.dayEnd}`),
    check("plan_slot_ok", sql`${t.slotMinutes} in (30, 60)`),
  ],
);

export const planRequired = pgTable(
  "plan_required",
  {
    planId: uuid("plan_id")
      .notNull()
      .references(() => plan.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.planId, t.userId] })],
);

export const planOption = pgTable(
  "plan_option",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    planId: uuid("plan_id")
      .notNull()
      .references(() => plan.id, { onDelete: "cascade" }),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
  },
  (t) => [uniqueIndex("plan_option_plan_start_idx").on(t.planId, t.startsAt)],
);
