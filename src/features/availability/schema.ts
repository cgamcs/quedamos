import { index, pgEnum, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { user } from "../auth/schema";
import { planOption } from "../plans/schema";

export const availabilityStatus = pgEnum("availability_status", ["yes", "maybe", "no"]);

export const availability = pgTable(
  "availability",
  {
    optionId: uuid("option_id")
      .notNull()
      .references(() => planOption.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    status: availabilityStatus("status").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.optionId, t.userId] }), index("availability_updated_idx").on(t.updatedAt)],
);
