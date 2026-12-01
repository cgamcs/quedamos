import "server-only";
import { and, eq, gte, lte } from "drizzle-orm";
import { headers } from "next/headers";
import { db } from "@/db/client";
import { account } from "@/db/schema";
import { auth } from "@/features/auth";
import { externalBusy } from "../schema";

export const FREEBUSY_SCOPE = "https://www.googleapis.com/auth/calendar.freebusy";
const CACHE_MS = 15 * 60 * 1000;

export async function googleCalendarAccount(userId: string) {
  const rows = await db
    .select({ id: account.id, scope: account.scope })
    .from(account)
    .where(and(eq(account.userId, userId), eq(account.providerId, "google")));
  return rows.find((r) => (r.scope ?? "").includes("calendar.freebusy")) ?? null;
}

/**
 * Reads only free/busy ranges (no titles) of the signed-in user's primary
 * calendar for [from, to] and caches them in external_busy for 15 minutes.
 * Runs with the user's own session; other members' data comes from their last sync.
 */
export async function syncGoogleBusy(userId: string, from: Date, to: Date, { force = false } = {}) {
  const acc = await googleCalendarAccount(userId);
  if (!acc) return { connected: false as const };

  if (!force) {
    const [recent] = await db
      .select({ fetchedAt: externalBusy.fetchedAt })
      .from(externalBusy)
      .where(and(eq(externalBusy.userId, userId), gte(externalBusy.fetchedAt, new Date(Date.now() - CACHE_MS))))
      .limit(1);
    if (recent) return { connected: true as const, cached: true };
  }

  try {
    const token = await auth.api.getAccessToken({ body: { accountId: acc.id, userId }, headers: await headers() });
    const res = await fetch("https://www.googleapis.com/calendar/v3/freeBusy", {
      method: "POST",
      headers: { Authorization: `Bearer ${token.accessToken}`, "Content-Type": "application/json" },
      body: JSON.stringify({ timeMin: from.toISOString(), timeMax: to.toISOString(), items: [{ id: "primary" }] }),
      cache: "no-store",
    });
    if (!res.ok) {
      console.error("[google freebusy]", res.status, await res.text());
      return { connected: true as const, error: true };
    }
    const data = (await res.json()) as { calendars?: Record<string, { busy?: Array<{ start: string; end: string }> }> };
    const ranges = data.calendars?.primary?.busy ?? [];
    await db.transaction(async (tx) => {
      await tx
        .delete(externalBusy)
        .where(and(eq(externalBusy.userId, userId), lte(externalBusy.startsAt, to), gte(externalBusy.endsAt, from)));
      if (ranges.length) {
        await tx.insert(externalBusy).values(ranges.map((r) => ({ userId, startsAt: new Date(r.start), endsAt: new Date(r.end) })));
      } else {
        // A marker row (zero-length) records that the sync happened even with a free calendar.
        await tx.insert(externalBusy).values({ userId, startsAt: from, endsAt: from });
      }
    });
    return { connected: true as const, count: ranges.length };
  } catch (error) {
    console.error("[google freebusy]", error);
    return { connected: true as const, error: true };
  }
}

export async function disconnectGoogleCalendar(userId: string) {
  const acc = await googleCalendarAccount(userId);
  await db.delete(externalBusy).where(eq(externalBusy.userId, userId));
  if (acc?.scope) {
    const remaining = acc.scope
      .split(/[ ,]+/)
      .filter((s) => s && !s.includes("calendar.freebusy"))
      .join(" ");
    await db.update(account).set({ scope: remaining }).where(eq(account.id, acc.id));
  }
}
