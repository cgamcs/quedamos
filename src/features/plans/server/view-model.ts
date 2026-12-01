import "server-only";
import { calendarBusyFor, syncGoogleBusy } from "@/features/calendar";
import { rank, type Answer } from "@/features/ranking";
import { capitalize, dayInZone, eachDay, formatDay, formatTime } from "@/shared/lib/dates";
import { getPlanView } from "./queries";

export type GridCell = { optionId: string; startsAt: string; endsAt: string; mine: Answer | null; busy: boolean; yes: string[]; maybe: string[]; no: string[] };

/**
 * Builds the plan page: the grid (rows = times, columns = days, all in the
 * plan's zone) and the ranked top 5. Syncs the viewer's Google busy first.
 */
export async function buildPlanPage(planId: string, viewer: { id: string; timezone: string }) {
  const view = await getPlanView(planId, viewer.id);
  if (!view) return null;
  const { plan: p, members, options, answers, required } = view;
  const tz = p.timezone;

  if (options.length && p.status === "open") {
    await syncGoogleBusy(viewer.id, options[0]!.startsAt, options[options.length - 1]!.endsAt);
  }
  const memberIds = members.map((m) => m.id);
  const { busy, withCalendar } = await calendarBusyFor(memberIds, options);

  const answerMap = new Map<string, Answer>(answers.map((a) => [`${a.optionId}:${a.userId}`, a.status]));
  const days = eachDay(p.windowStart, p.windowEnd);
  const slots = options.map((o) => ({ id: o.id, startsAt: o.startsAt.getTime(), endsAt: o.endsAt.getTime(), day: dayInZone(o.startsAt, tz) }));

  const top = rank({
    slots,
    members: members.map((m) => ({ id: m.id, required: required.has(m.id) })),
    answers: answerMap,
    calendarBusy: busy,
    withCalendar,
    durationMinutes: p.durationMinutes,
    slotMinutes: p.slotMinutes,
    minAttendees: p.minAttendees,
    prefer: p.prefer,
    days,
  });

  // Grid: one row per time of day, one column per day.
  const times = [...new Set(options.map((o) => formatTime(o.startsAt, tz)))].sort();
  const byKey = new Map<string, GridCell>();
  for (const o of options) {
    const yes: string[] = [];
    const maybe: string[] = [];
    const no: string[] = [];
    for (const m of members) {
      const a = answerMap.get(`${o.id}:${m.id}`);
      if (a === "yes") yes.push(m.id);
      else if (a === "maybe") maybe.push(m.id);
      else if (a === "no") no.push(m.id);
    }
    byKey.set(`${dayInZone(o.startsAt, tz)}|${formatTime(o.startsAt, tz)}`, {
      optionId: o.id,
      startsAt: o.startsAt.toISOString(),
      endsAt: o.endsAt.toISOString(),
      mine: answerMap.get(`${o.id}:${viewer.id}`) ?? null,
      busy: busy.has(`${o.id}:${viewer.id}`),
      yes,
      maybe,
      no,
    });
  }
  const grid = {
    days: days.map((d) => {
      const noon = new Date(`${d}T18:00:00Z`);
      const wd = noon.getUTCDay();
      return {
        day: d,
        dow: capitalize(new Intl.DateTimeFormat("es-MX", { weekday: "short", timeZone: "UTC" }).format(noon).replace(".", "")),
        num: Number(d.slice(8)),
        month: new Intl.DateTimeFormat("es-MX", { month: "short", timeZone: "UTC" }).format(noon).replace(".", ""),
        weekend: wd === 0 || wd === 6,
      };
    }),
    times,
    cells: Object.fromEntries(byKey),
  };

  const names = new Map(members.map((m) => [m.id, m.name]));
  const answeredBy = new Set(answers.map((a) => a.userId));
  const suggestions = top.map((c) => {
    const start = new Date(c.startsAt);
    const end = new Date(c.endsAt);
    return {
      key: `${c.startsAt}`,
      startsAt: start.toISOString(),
      endsAt: end.toISOString(),
      title: `${capitalize(formatDay(start, tz))} · ${formatTime(start, tz)}–${formatTime(end, tz)}`,
      yes: c.yes.map((id) => names.get(id) ?? "?"),
      maybe: c.maybe.map((id) => names.get(id) ?? "?"),
      no: c.no.map((id) => names.get(id) ?? "?"),
      pending: c.pending.map((id) => names.get(id) ?? "?"),
      belowMinimum: c.belowMinimum,
    };
  });

  return {
    ...view,
    grid,
    suggestions,
    total: members.length,
    responders: members.map((m) => ({ id: m.id, name: m.name, answered: answeredBy.has(m.id), required: required.has(m.id), hasCalendar: withCalendar.has(m.id) })),
    viewerHasCalendar: withCalendar.has(viewer.id),
  };
}

export type PlanPage = NonNullable<Awaited<ReturnType<typeof buildPlanPage>>>;
