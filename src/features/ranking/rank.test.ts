import { describe, expect, it } from "vitest";
import { candidateWindows, rank, type Answer, type RankInput, type Slot } from "./rank";

const H = 3600_000;
function slotsFor(days: string[], hours: number[]): Slot[] {
  return days.flatMap((day) =>
    hours.map((h) => {
      const start = Date.parse(`${day}T${String(h).padStart(2, "0")}:00:00Z`);
      return { id: `${day}@${h}`, startsAt: start, endsAt: start + H, day };
    }),
  );
}

const days = ["2026-12-11", "2026-12-12", "2026-12-13"]; // Fri, Sat, Sun
const base = (answers: Array<[string, string, Answer]>, extra: Partial<RankInput> = {}): RankInput => ({
  slots: slotsFor(days, [18, 19, 20]),
  members: [
    { id: "ana", required: false },
    { id: "luis", required: false },
    { id: "diego", required: true },
  ],
  answers: new Map(answers.map(([slot, u, a]) => [`${slot}:${u}`, a])),
  durationMinutes: 120,
  slotMinutes: 60,
  minAttendees: 2,
  prefer: "any",
  days,
  ...extra,
});

describe("candidateWindows", () => {
  it("only joins consecutive slots of the same day", () => {
    const w = candidateWindows(slotsFor(days, [18, 19, 21]), 120, 60);
    expect(w.map((r) => r.map((s) => s.id).join("+"))).toEqual(["2026-12-11@18+2026-12-11@19", "2026-12-12@18+2026-12-12@19", "2026-12-13@18+2026-12-13@19"]);
  });
});

describe("rank", () => {
  it("drops a time when a required friend cannot", () => {
    const all = (slot: string): Array<[string, string, Answer]> => [
      [slot, "ana", "yes"],
      [slot, "luis", "yes"],
    ];
    const res = rank(base([...all("2026-12-12@18"), ...all("2026-12-12@19"), ["2026-12-12@19", "diego", "no"], ...all("2026-12-13@18"), ...all("2026-12-13@19"), ["2026-12-13@18", "diego", "yes"], ["2026-12-13@19", "diego", "yes"]]));
    expect(res[0]!.day).toBe("2026-12-13");
    expect(res.every((c) => !(c.day === "2026-12-12" && c.slotIds.includes("2026-12-12@19")))).toBe(true);
  });

  it("prefers weekends when asked, all else equal", () => {
    const yes = (slot: string): Array<[string, string, Answer]> => ["ana", "luis", "diego"].map((u) => [slot, u, "yes"]);
    const answers = [...yes("2026-12-11@18"), ...yes("2026-12-11@19"), ...yes("2026-12-12@18"), ...yes("2026-12-12@19")];
    expect(rank(base(answers))[0]!.day).toBe("2026-12-11"); // closeness wins with no preference
    expect(rank(base(answers, { prefer: "weekend" }))[0]!.day).toBe("2026-12-12");
  });

  it("never suggests two overlapping times and puts below-minimum ones last", () => {
    const res = rank(base([["2026-12-11@18", "ana", "yes"], ["2026-12-11@19", "ana", "yes"]]));
    for (let i = 0; i < res.length; i++)
      for (let j = i + 1; j < res.length; j++) expect(res[i]!.startsAt < res[j]!.endsAt && res[j]!.startsAt < res[i]!.endsAt).toBe(false);
    expect(res.every((c) => c.belowMinimum)).toBe(true);
  });

  it("uses the calendar for people who have not answered", () => {
    const answers: Array<[string, string, Answer]> = [];
    const r = rank(
      base(answers, {
        members: [{ id: "ana", required: false }],
        minAttendees: 0,
        withCalendar: new Set(["ana"]),
        calendarBusy: new Set(["2026-12-11@18:ana"]),
      }),
    );
    const fri18 = r.find((c) => c.slotIds[0] === "2026-12-11@18");
    expect(fri18).toBeUndefined();
    expect(r[0]!.pending).toEqual(["ana"]);
    expect(r[0]!.score).toBeGreaterThan(0.25);
  });
});
