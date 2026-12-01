import { capitalize, formatRange } from "@/shared/lib/dates";
import { buttonClass } from "@/shared/ui/button";
import { googleCalendarUrl } from "../lib/ics";
import type { PlanRow } from "../server/queries";

export function DecidedBanner({ plan, url, viewerTz }: { plan: PlanRow; url: string; viewerTz: string }) {
  if (plan.status !== "decided" || !plan.chosenStartsAt || !plan.chosenEndsAt) return null;
  const when = capitalize(formatRange(plan.chosenStartsAt, plan.chosenEndsAt, viewerTz));
  return (
    <div className="flex flex-col gap-3 rounded-2xl border-2 border-accent bg-surface-2 p-5" role="status">
      <span className="text-xs font-semibold tracking-wide text-accent uppercase">Fecha confirmada</span>
      <span className="font-display text-2xl font-semibold">{when}</span>
      <div className="flex flex-wrap gap-2">
        <a className={buttonClass("primary")} href={`/api/planes/${plan.id}/ics`}>
          Descargar .ics
        </a>
        <a className={buttonClass("secondary")} href={googleCalendarUrl({ title: plan.title, startsAt: plan.chosenStartsAt, endsAt: plan.chosenEndsAt, location: plan.location, url })} target="_blank" rel="noreferrer">
          Agregar a Google Calendar
        </a>
      </div>
    </div>
  );
}
