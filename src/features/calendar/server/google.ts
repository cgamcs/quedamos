import "server-only";
import { and, eq, gt, gte, lt, lte } from "drizzle-orm";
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

  if (!force && (await coveredRecently(userId, from, to))) return { connected: true as const, cached: true };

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
      // Two zero-length markers record which range this sync covered (and that it ran, even with a free calendar).
      await tx.insert(externalBusy).values([
        ...ranges.map((r) => ({ userId, startsAt: new Date(r.start), endsAt: new Date(r.end) })),
        { userId, startsAt: from, endsAt: from },
        { userId, startsAt: to, endsAt: to },
      ]);
    });
    return { connected: true as const, count: ranges.length };
  } catch (error) {
    console.error("[google freebusy]", error);
    return { connected: true as const, error: true };
  }
}

/** True when a sync in the last 15 minutes covered all of [from, to]. */
async function coveredRecently(userId: string, from: Date, to: Date) {
  const since = new Date(Date.now() - CACHE_MS);
  const marker = (edge: "start" | "end") =>
    db
      .select({ id: externalBusy.id })
      .from(externalBusy)
      .where(
        and(
          eq(externalBusy.userId, userId),
          eq(externalBusy.startsAt, externalBusy.endsAt),
          gte(externalBusy.fetchedAt, since),
          edge === "start" ? lte(externalBusy.startsAt, from) : gte(externalBusy.startsAt, to),
        ),
      )
      .limit(1);
  const [a, b] = await Promise.all([marker("start"), marker("end")]);
  return a.length > 0 && b.length > 0;
}

/** Real busy ranges (markers excluded) of one user that touch [from, to]. */
export async function googleBusyBetween(userId: string, from: Date, to: Date) {
  return db
    .select({ startsAt: externalBusy.startsAt, endsAt: externalBusy.endsAt })
    .from(externalBusy)
    .where(and(eq(externalBusy.userId, userId), gt(externalBusy.endsAt, externalBusy.startsAt), lt(externalBusy.startsAt, to), gt(externalBusy.endsAt, from)))
    .orderBy(externalBusy.startsAt);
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
