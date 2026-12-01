/**
 * Time-zone helpers built on Intl only (no Temporal in Node 22 yet).
 * Plans store their IANA zone; wall-clock times ("19:00") are converted to
 * UTC instants per day so DST changes never shift a plan by an hour.
 */

export const DEFAULT_TZ = "America/Monterrey";

const partsCache = new Map<string, Intl.DateTimeFormat>();
function partsFormatter(tz: string) {
  let f = partsCache.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    partsCache.set(tz, f);
  }
  return f;
}

/** Offset in minutes of `tz` at instant `date` (e.g. -360 for UTC-6). */
export function tzOffsetMinutes(date: Date, tz: string): number {
  const p = Object.fromEntries(partsFormatter(tz).formatToParts(date).map((x) => [x.type, x.value]));
  const asUtc = Date.UTC(+p.year!, +p.month! - 1, +p.day!, +p.hour!, +p.minute!, +p.second!);
  return Math.round((asUtc - date.getTime()) / 60000);
}

/** "2026-12-19" + "19:30" in `tz` → UTC Date. */
export function zonedToUtc(day: string, time: string, tz: string): Date {
  const [y, m, d] = day.split("-").map(Number);
  const [hh, mm] = time.split(":").map(Number);
  const guess = Date.UTC(y!, m! - 1, d!, hh!, mm!);
  const offset = tzOffsetMinutes(new Date(guess), tz);
  let result = guess - offset * 60000;
  const second = tzOffsetMinutes(new Date(result), tz);
  if (second !== offset) result = guess - second * 60000;
  return new Date(result);
}

/** Calendar day ("YYYY-MM-DD") of an instant as seen in `tz`. */
export function dayInZone(date: Date, tz: string): string {
  const p = Object.fromEntries(partsFormatter(tz).formatToParts(date).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}`;
}

/** Every day from `start` to `end` inclusive, as "YYYY-MM-DD". */
export function eachDay(start: string, end: string): string[] {
  const out: string[] = [];
  const [y, m, d] = start.split("-").map(Number);
  const cur = new Date(Date.UTC(y!, m! - 1, d!));
  const last = end;
  for (let i = 0; i < 400; i++) {
    const iso = cur.toISOString().slice(0, 10);
    if (iso > last) break;
    out.push(iso);
    cur.setUTCDate(cur.getUTCDate() + 1);
  }
  return out;
}

export function daysBetween(start: string, end: string): number {
  return Math.round((Date.parse(end) - Date.parse(start)) / 86400000);
}

/** 0 = Sunday … 6 = Saturday, for a "YYYY-MM-DD". */
export function weekdayOf(day: string): number {
  return new Date(`${day}T12:00:00Z`).getUTCDay();
}

export function minutesOf(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h! * 60 + m!;
}

export function timeOf(minutes: number): string {
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

export function formatDay(date: Date, tz: string, opts: Intl.DateTimeFormatOptions = {}) {
  return new Intl.DateTimeFormat("es-MX", { timeZone: tz, weekday: "long", day: "numeric", month: "short", ...opts }).format(date);
}

export function formatTime(date: Date, tz: string) {
  return new Intl.DateTimeFormat("es-MX", { timeZone: tz, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(date);
}

export function formatRange(start: Date, end: Date, tz: string) {
  return `${formatDay(start, tz)} · ${formatTime(start, tz)}–${formatTime(end, tz)}`;
}

export function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function relativeTime(date: Date, now = new Date()) {
  const diff = Math.round((date.getTime() - now.getTime()) / 1000);
  const rtf = new Intl.RelativeTimeFormat("es-MX", { numeric: "auto" });
  const abs = Math.abs(diff);
  if (abs < 60) return rtf.format(diff, "second");
  if (abs < 3600) return rtf.format(Math.round(diff / 60), "minute");
  if (abs < 86400) return rtf.format(Math.round(diff / 3600), "hour");
  return rtf.format(Math.round(diff / 86400), "day");
}

export const TIMEZONES = [
  "America/Monterrey",
  "America/Mexico_City",
  "America/Tijuana",
  "America/Cancun",
  "America/Chihuahua",
  "America/Hermosillo",
  "America/Mazatlan",
  "America/Chicago",
  "America/New_York",
  "America/Los_Angeles",
  "Europe/Madrid",
  "UTC",
];

/** Default window for a new plan: today → 13 days later, in the user's zone. */
export function planWindowDefaults(tz: string, now = new Date()) {
  return { today: dayInZone(now, tz), defaultEnd: dayInZone(new Date(now.getTime() + 13 * 86400000), tz) };
}

/** "YYYY-MM-DD" shifted by n days. */
export function addDays(day: string, n: number): string {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Monday of the week that contains `day`. */
export function mondayOf(day: string): string {
  return addDays(day, -((weekdayOf(day) + 6) % 7));
}
