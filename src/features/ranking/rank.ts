/**
 * Pure ranking of candidate times for a plan (no DB, no clock). Heir of the old
 * horarioEscolar scorer: hard filters first (required friends ≈ failed
 * prerequisites, minimum attendance), then a readable score instead of Poisson.
 *
 *   S = Σ w / N + 0.10·P + 0.05·C
 *   w: yes 1 · maybe 0.5 · free by calendar 0.25 · otherwise 0
 *   P: 1 when the day matches the plan's weekend/weekday preference
 *   C: closeness, 1 on the first day of the window → 0 on the last
 */

export type Answer = "yes" | "maybe" | "no";
export type MemberState = Answer | "free" | "unknown";
export type Preference = "any" | "weekend" | "weekday";

export type Slot = { id: string; startsAt: number; endsAt: number; day: string };
export type Member = { id: string; required: boolean };

export type RankInput = {
  slots: Slot[];
  members: Member[];
  /** key `${slotId}:${userId}` */
  answers: Map<string, Answer>;
  /** Unanswered cells the member's calendar marks busy (key as above). */
  calendarBusy?: Set<string>;
  /** Members who have any calendar data; their unanswered free cells weigh 0.25. */
  withCalendar?: Set<string>;
  durationMinutes: number;
  slotMinutes: number;
  minAttendees: number;
  prefer: Preference;
  /** Ordered list of the window's days, to compute closeness. */
  days: string[];
  limit?: number;
};

export type Candidate = {
  startsAt: number;
  endsAt: number;
  day: string;
  slotIds: string[];
  score: number;
  yes: string[];
  maybe: string[];
  no: string[];
  pending: string[];
  belowMinimum: boolean;
};

const WEIGHT: Record<MemberState, number> = { yes: 1, maybe: 0.5, free: 0.25, unknown: 0, no: 0 };

export function isWeekend(day: string) {
  const wd = new Date(`${day}T12:00:00Z`).getUTCDay();
  return wd === 0 || wd === 6;
}

function stateFor(input: RankInput, slotIds: string[], userId: string): MemberState {
  let sawMaybe = false;
  let sawUnanswered = false;
  let allUnansweredFree = true;
  for (const sid of slotIds) {
    const key = `${sid}:${userId}`;
    const a = input.answers.get(key);
    if (a === "no") return "no";
    if (a === "maybe") sawMaybe = true;
    if (!a) {
      sawUnanswered = true;
      if (input.calendarBusy?.has(key)) return "no";
      if (!input.withCalendar?.has(userId)) allUnansweredFree = false;
    }
  }
  if (sawUnanswered) {
    if (sawMaybe) return "maybe";
    return allUnansweredFree ? "free" : "unknown";
  }
  return sawMaybe ? "maybe" : "yes";
}

/** Runs of consecutive slots on the same day long enough for the plan. */
export function candidateWindows(slots: Slot[], durationMinutes: number, slotMinutes: number): Slot[][] {
  const need = Math.max(1, Math.ceil(durationMinutes / slotMinutes));
  const sorted = [...slots].sort((a, b) => a.startsAt - b.startsAt);
  const out: Slot[][] = [];
  for (let i = 0; i + need <= sorted.length; i++) {
    const run = sorted.slice(i, i + need);
    const contiguous = run.every((s, j) => j === 0 || (s.startsAt === run[j - 1]!.endsAt && s.day === run[0]!.day));
    if (contiguous) out.push(run);
  }
  return out;
}

export function rank(input: RankInput): Candidate[] {
  const limit = input.limit ?? 5;
  const n = Math.max(1, input.members.length);
  const dayIndex = new Map(input.days.map((d, i) => [d, i]));
  const span = Math.max(1, input.days.length - 1);

  const all: Candidate[] = [];
  for (const run of candidateWindows(input.slots, input.durationMinutes, input.slotMinutes)) {
    const slotIds = run.map((s) => s.id);
    const c: Candidate = {
      startsAt: run[0]!.startsAt,
      endsAt: run[run.length - 1]!.endsAt,
      day: run[0]!.day,
      slotIds,
      score: 0,
      yes: [],
      maybe: [],
      no: [],
      pending: [],
      belowMinimum: false,
    };
    let sum = 0;
    let blocked = false;
    for (const m of input.members) {
      const st = stateFor(input, slotIds, m.id);
      sum += WEIGHT[st];
      if (st === "yes") c.yes.push(m.id);
      else if (st === "maybe") c.maybe.push(m.id);
      else if (st === "no") c.no.push(m.id);
      else c.pending.push(m.id);
      if (m.required && st === "no") blocked = true;
    }
    if (blocked) continue;
    const weekend = isWeekend(c.day);
    const p = input.prefer === "any" ? 0 : (input.prefer === "weekend") === weekend ? 1 : 0;
    const closeness = 1 - (dayIndex.get(c.day) ?? 0) / span;
    c.score = sum / n + 0.1 * p + 0.05 * closeness;
    c.belowMinimum = c.yes.length < input.minAttendees;
    all.push(c);
  }

  const order = (a: Candidate, b: Candidate) => b.score - a.score || b.yes.length - a.yes.length || a.startsAt - b.startsAt;
  const pick = (pool: Candidate[], chosen: Candidate[]) => {
    for (const c of pool.sort(order)) {
      if (chosen.length >= limit) break;
      // Two suggestions that overlap in time are the same plan for people: keep the better one.
      if (chosen.some((x) => c.startsAt < x.endsAt && x.startsAt < c.endsAt)) continue;
      chosen.push(c);
    }
    return chosen;
  };
  const chosen = pick(all.filter((c) => !c.belowMinimum), []);
  if (chosen.length < limit) pick(all.filter((c) => c.belowMinimum), chosen);
  return chosen;
}
