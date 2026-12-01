import Link from "next/link";
import { cn } from "@/shared/lib/cn";
import type { Week } from "../server/week";

const HOUR_PX = 44;
const kindStyle = {
  google: "hatch border border-line-strong bg-surface text-ink-2",
  block: "border border-maybe bg-maybe/70 text-ink",
  plan: "border border-accent bg-accent text-accent-ink font-semibold",
} as const;

const dayLabel = (d: string) => {
  const date = new Date(`${d}T12:00:00Z`);
  const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("es-MX", { timeZone: "UTC", ...o }).format(date).replace(".", "");
  return { dow: fmt({ weekday: "short" }), num: date.getUTCDate(), month: fmt({ month: "short" }) };
};
const hhmm = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

export function WeekView({ week }: { week: Week }) {
  const hours: number[] = [];
  for (let m = week.first; m < week.last; m += 60) hours.push(m);
  const height = ((week.last - week.first) / 60) * HOUR_PX;
  const first = dayLabel(week.days[0]!.day);
  const last = dayLabel(week.days[6]!.day);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1">
          <Link href={`?semana=${week.prev}`} className="press flex size-10 items-center justify-center rounded-lg border border-line" aria-label="Semana anterior">
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M15 18l-6-6 6-6" /></svg>
          </Link>
          <Link href="?" className="press flex min-h-10 items-center rounded-lg border border-line px-3 text-sm">
            Hoy
          </Link>
          <Link href={`?semana=${week.next}`} className="press flex size-10 items-center justify-center rounded-lg border border-line" aria-label="Semana siguiente">
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M9 18l6-6-6-6" /></svg>
          </Link>
          <span className="ml-2 font-semibold">
            {first.num} {first.month} – {last.num} {last.month}
          </span>
        </div>
        <ul className="flex flex-wrap gap-3 text-xs text-ink-2">
          {week.googleConnected ? (
            <li className="flex items-center gap-1.5"><span className={cn("size-3 rounded", kindStyle.google)} />Google Calendar</li>
          ) : null}
          <li className="flex items-center gap-1.5"><span className={cn("size-3 rounded", kindStyle.block)} />Tus bloques</li>
          <li className="flex items-center gap-1.5"><span className={cn("size-3 rounded", kindStyle.plan)} />Planes confirmados</li>
        </ul>
      </div>
      {week.googleError ? <p role="status" className="text-sm text-warn-ink">Google no respondió; se muestra lo último que se guardó.</p> : null}

      <div className="overflow-x-auto">
        <div className="grid min-w-[640px] gap-x-1" style={{ gridTemplateColumns: "48px repeat(7, minmax(0, 1fr))" }}>
          <span />
          {week.days.map((d) => {
            const l = dayLabel(d.day);
            return (
              <span key={d.day} className={cn("flex flex-col items-center pb-2 text-xs", d.isToday ? "font-semibold text-accent" : "text-ink-2")}>
                <span>{l.dow}</span>
                <span className="font-display text-lg">{l.num}</span>
              </span>
            );
          })}

          <div className="relative" style={{ height }}>
            {hours.map((m) => (
              <span key={m} className="absolute right-2 -translate-y-1/2 text-[11px] text-ink-2 tabular-nums" style={{ top: ((m - week.first) / 60) * HOUR_PX }}>
                {hhmm(m)}
              </span>
            ))}
          </div>
          {week.days.map((d) => (
            <div key={d.day} className={cn("relative rounded-lg border border-line", d.isToday ? "bg-surface-2/40" : "bg-bg")} style={{ height }}>
              {hours.slice(1).map((m) => (
                <span key={m} aria-hidden="true" className="absolute inset-x-0 border-t border-line" style={{ top: ((m - week.first) / 60) * HOUR_PX }} />
              ))}
              {d.events.map((e) => {
                const style = { top: ((e.start - week.first) / 60) * HOUR_PX + 1, height: Math.max(18, ((e.end - e.start) / 60) * HOUR_PX - 2) };
                const label = `${e.title}, ${hhmm(e.start)}–${hhmm(e.end)}`;
                const body = (
                  <>
                    <span className="block truncate">{e.title}</span>
                    {e.end - e.start >= 60 ? <span className="block truncate opacity-80">{hhmm(e.start)}–{hhmm(e.end)}</span> : null}
                  </>
                );
                const cls = cn("absolute inset-x-0.5 overflow-hidden rounded-md px-1.5 py-1 text-[11px] leading-tight", kindStyle[e.kind], e.kind === "plan" && "z-10");
                return e.href ? (
                  <Link key={e.key} href={e.href} className={cls} style={style} aria-label={label}>
                    {body}
                  </Link>
                ) : (
                  <div key={e.key} className={cls} style={style} aria-label={label} role="img">
                    {body}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
