import { date, index, pgTable, smallint, text, time, timestamp, uuid } from "drizzle-orm/pg-core";
import { user } from "../auth/schema";

/** Personal recurring busy blocks ("Mon–Fri 08:00–17:00, work"). */
export const busyBlock = pgTable(
  "busy_block",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    weekdays: smallint("weekdays").array().notNull(),
    startTime: time("start_time").notNull(),
    endTime: time("end_time").notNull(),
    startsOn: date("starts_on").notNull(),
    endsOn: date("ends_on"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("busy_block_user_idx").on(t.userId)],
);

/** Cache of Google Calendar free/busy ranges (no titles, no details). */
export const externalBusy = pgTable(
  "external_busy",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    fetchedAt: timestamp("fetched_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("external_busy_user_start_idx").on(t.userId, t.startsAt)],
);
