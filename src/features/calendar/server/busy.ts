import "server-only";
import { and, eq, gte, inArray, lte } from "drizzle-orm";
import { db } from "@/db/client";
import { user } from "@/db/schema";
import { dayInZone, minutesOf, tzOffsetMinutes } from "@/shared/lib/dates";
import { busyBlock, externalBusy } from "../schema";

type SlotLike = { id: string; startsAt: Date; endsAt: Date };

function localParts(date: Date, tz: string) {
  const local = new Date(date.getTime() + tzOffsetMinutes(date, tz) * 60000);
  return { day: dayInZone(date, tz), weekday: local.getUTCDay(), minutes: local.getUTCHours() * 60 + local.getUTCMinutes() };
}

/**
 * For each member, which slots their calendars mark busy. `withCalendar` lists
 * members that have any calendar data at all (personal blocks or Google).
 */
export async function calendarBusyFor(userIds: string[], slots: SlotLike[]) {
  const busy = new Set<string>();
  const withCalendar = new Set<string>();
  if (userIds.length === 0 || slots.length === 0) return { busy, withCalendar };

  const from = slots.reduce((m, s) => (s.startsAt < m ? s.startsAt : m), slots[0]!.startsAt);
  const to = slots.reduce((m, s) => (s.endsAt > m ? s.endsAt : m), slots[0]!.endsAt);

  const [zones, blocks, external] = await Promise.all([
    db.select({ id: user.id, tz: user.timezone }).from(user).where(inArray(user.id, userIds)),
    db.select().from(busyBlock).where(inArray(busyBlock.userId, userIds)),
    db
      .select({ userId: externalBusy.userId, startsAt: externalBusy.startsAt, endsAt: externalBusy.endsAt })
      .from(externalBusy)
      .where(and(inArray(externalBusy.userId, userIds), lte(externalBusy.startsAt, to), gte(externalBusy.endsAt, from))),
  ]);
  const tzOf = new Map(zones.map((z) => [z.id, z.tz]));
  for (const b of blocks) withCalendar.add(b.userId);
  for (const e of external) withCalendar.add(e.userId);

  for (const s of slots) {
    for (const b of blocks) {
      const tz = tzOf.get(b.userId) ?? "America/Monterrey";
      const a = localParts(s.startsAt, tz);
      const slotEnd = a.minutes + Math.round((s.endsAt.getTime() - s.startsAt.getTime()) / 60000);
      const inRange = a.day >= b.startsOn && (!b.endsOn || a.day <= b.endsOn);
      if (inRange && b.weekdays.includes(a.weekday) && a.minutes < minutesOf(b.endTime) && slotEnd > minutesOf(b.startTime)) {
        busy.add(`${s.id}:${b.userId}`);
      }
    }
    for (const e of external) {
      if (e.endsAt > e.startsAt && s.startsAt < e.endsAt && e.startsAt < s.endsAt) busy.add(`${s.id}:${e.userId}`);
    }
  }
  return { busy, withCalendar };
}

export async function listBusyBlocks(userId: string) {
  return db.select().from(busyBlock).where(eq(busyBlock.userId, userId)).orderBy(busyBlock.startTime);
}
