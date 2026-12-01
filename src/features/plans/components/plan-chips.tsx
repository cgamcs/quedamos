import { formatDay } from "@/shared/lib/dates";
import type { PlanRow } from "../server/queries";

const chip = "rounded-full border border-line bg-surface px-2.5 py-1 text-[13px]";

export function PlanChips({ plan }: { plan: PlanRow }) {
  const range = (d: string) => new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${d}T12:00:00Z`));
  const dur = plan.durationMinutes >= 60 ? `${plan.durationMinutes / 60} h` : `${plan.durationMinutes} min`;
  return (
    <div className="flex flex-wrap gap-2">
      <span className={chip}>
        {range(plan.windowStart)} – {range(plan.windowEnd)}
      </span>
      <span className={chip}>
        {plan.dayStart.slice(0, 5)}–{plan.dayEnd.slice(0, 5)} · franjas de {plan.slotMinutes} min
      </span>
      <span className={chip}>Dura {dur}</span>
      <span className={chip}>Mínimo {plan.minAttendees}</span>
      {plan.prefer !== "any" ? <span className={chip}>Prefiere {plan.prefer === "weekend" ? "fin de semana" : "entre semana"}</span> : null}
      {plan.location ? <span className={chip}>{plan.location}</span> : null}
      {plan.deadlineAt && plan.status === "open" ? (
        <span className="rounded-full border border-warn-ink/30 bg-warn-bg px-2.5 py-1 text-[13px] text-warn-ink">
          Responder antes del {formatDay(plan.deadlineAt, plan.timezone, { weekday: undefined })}
        </span>
      ) : null}
    </div>
  );
}
