import { eachDay, minutesOf, timeOf, zonedToUtc } from "@/shared/lib/dates";

/** Every slot of the plan, as UTC instants built from the plan's zone. */
export function generateSlots(p: { windowStart: string; windowEnd: string; dayStart: string; dayEnd: string; slotMinutes: number; timezone: string }) {
  const out: Array<{ startsAt: Date; endsAt: Date }> = [];
  const start = minutesOf(p.dayStart);
  const end = minutesOf(p.dayEnd);
  for (const day of eachDay(p.windowStart, p.windowEnd)) {
    for (let m = start; m + p.slotMinutes <= end; m += p.slotMinutes) {
      out.push({ startsAt: zonedToUtc(day, timeOf(m), p.timezone), endsAt: zonedToUtc(day, timeOf(m + p.slotMinutes), p.timezone) });
    }
  }
  return out;
}
