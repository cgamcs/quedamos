import "server-only";
import { addDays, dayInZone, eachDay, minutesOf, weekdayOf, zonedToUtc } from "@/shared/lib/dates";
import { googleBusyBetween, googleCalendarAccount, syncGoogleBusy } from "./google";
import { listBusyBlocks } from "./busy";

export type WeekEvent = {
  key: string;
  kind: "google" | "block" | "plan";
  title: string;
  /** Minutes from local midnight, clipped to the day. */
  start: number;
  end: number;
  href?: string;
};

export type ExtraEvent = { id: string; title: string; startsAt: Date; endsAt: Date; href: string };

/**
 * One week (Mon–Sun) in the viewer's zone: Google busy ranges (synced on the
 * fly, cached 15 min), personal recurring blocks and any extra events (confirmed plans).
 */
export async function buildWeek(userId: string, tz: string, monday: string, extra: ExtraEvent[] = [], { force = false } = {}) {
  const days = eachDay(monday, addDays(monday, 6));
  const from = zonedToUtc(monday, "00:00", tz);
  const to = zonedToUtc(addDays(monday, 7), "00:00", tz);

  const google = await googleCalendarAccount(userId);
  let googleError = false;
  if (google) {
    const r = await syncGoogleBusy(userId, from, to, { force });
    googleError = "error" in r && Boolean(r.error);
  }
  const [busy, blocks] = await Promise.all([google ? googleBusyBetween(userId, from, to) : Promise.resolve([]), listBusyBlocks(userId)]);

  const byDay = new Map<string, WeekEvent[]>(days.map((d) => [d, []]));
  const push = (kind: WeekEvent["kind"], key: string, title: string, s: Date, e: Date, href?: string) => {
    for (const d of days) {
      const dayStart = zonedToUtc(d, "00:00", tz);
      const dayEnd = zonedToUtc(addDays(d, 1), "00:00", tz);
      if (e <= dayStart || s >= dayEnd) continue;
      const a = Math.max(s.getTime(), dayStart.getTime());
      const b = Math.min(e.getTime(), dayEnd.getTime());
      const startMin = Math.round((a - dayStart.getTime()) / 60000);
      const endMin = Math.round((b - dayStart.getTime()) / 60000);
      if (endMin > startMin) byDay.get(d)!.push({ key: `${key}-${d}`, kind, title, start: startMin, end: endMin, href });
    }
  };

  busy.forEach((b, i) => push("google", `g${i}`, "Ocupado", b.startsAt, b.endsAt));
  for (const b of blocks) {
    for (const d of days) {
      if (d < b.startsOn || (b.endsOn && d > b.endsOn) || !b.weekdays.includes(weekdayOf(d))) continue;
      byDay.get(d)!.push({ key: `${b.id}-${d}`, kind: "block", title: b.title, start: minutesOf(b.startTime), end: minutesOf(b.endTime) });
    }
  }
  for (const p of extra) push("plan", p.id, p.title, p.startsAt, p.endsAt, p.href);

  // Visible hours: 07:00–23:00, widened to fit anything outside.
  let first = 7 * 60;
  let last = 23 * 60;
  for (const list of byDay.values())
    for (const e of list) {
      first = Math.min(first, Math.floor(e.start / 60) * 60);
      last = Math.max(last, Math.ceil(e.end / 60) * 60);
    }

  const today = dayInZone(new Date(), tz);
  return {
    days: days.map((d) => ({ day: d, isToday: d === today, events: byDay.get(d)!.sort((a, b) => a.start - b.start) })),
    first,
    last,
    googleConnected: Boolean(google),
    googleError,
    prev: addDays(monday, -7),
    next: addDays(monday, 7),
  };
}

export type Week = Awaited<ReturnType<typeof buildWeek>>;
