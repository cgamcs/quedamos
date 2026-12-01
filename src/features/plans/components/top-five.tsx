import { ViewTransition } from "react";
import { Button } from "@/shared/ui/button";
import { cn } from "@/shared/lib/cn";
import { confirmPlan } from "../server/actions";
import type { PlanPage } from "../server/view-model";

export function TopFive({ page, canConfirm }: { page: PlanPage; canConfirm: boolean }) {
  const { suggestions, total, plan } = page;
  if (suggestions.length === 0) {
    return <p className="text-sm text-ink-2">Aún no hay fechas que cumplan las reglas. Pide al grupo que marque su disponibilidad.</p>;
  }
  return (
    <ol className="flex flex-col gap-3">
      {suggestions.map((s, i) => (
        <ViewTransition key={s.key} name={`sug-${s.key}`}>
          <li className={cn("flex flex-col gap-3 rounded-2xl border bg-surface p-4", i === 0 ? "border-2 border-accent" : "border-line")}>
            <div className="flex items-start gap-3">
              <span className={cn("w-6 font-display text-xl font-bold", i === 0 ? "text-accent" : "text-ink-2")}>{i + 1}</span>
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <span className="font-semibold">{s.title}</span>
                <div aria-hidden="true" className="flex h-1.5 overflow-hidden rounded-full bg-line">
                  <span className="bg-yes" style={{ width: `${(s.yes.length / total) * 100}%` }} />
                  <span className="bg-maybe" style={{ width: `${(s.maybe.length / total) * 100}%` }} />
                </div>
                <span className="text-xs text-ink-2">
                  {s.yes.length} pueden
                  {s.maybe.length ? ` · ${s.maybe.length} si es necesario` : ""}
                  {s.pending.length ? ` · ${s.pending.length} sin responder` : ""}
                  {s.no.length ? ` · ${s.no.length} no` : ""}
                  {s.belowMinimum ? " · no llega al mínimo" : ""}
                </span>
              </div>
            </div>
            <details className="text-sm">
              <summary className="cursor-pointer text-ink-2">Quién</summary>
              <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
                {s.yes.length ? (<><dt className="text-ink-2">Pueden</dt><dd>{s.yes.join(", ")}</dd></>) : null}
                {s.maybe.length ? (<><dt className="text-ink-2">Quizá</dt><dd>{s.maybe.join(", ")}</dd></>) : null}
                {s.no.length ? (<><dt className="text-ink-2">No</dt><dd>{s.no.join(", ")}</dd></>) : null}
                {s.pending.length ? (<><dt className="text-ink-2">Faltan</dt><dd>{s.pending.join(", ")}</dd></>) : null}
              </dl>
            </details>
            {canConfirm && plan.status === "open" ? (
              <form action={confirmPlan}>
                <input type="hidden" name="planId" value={plan.id} />
                <input type="hidden" name="startsAt" value={s.startsAt} />
                <input type="hidden" name="endsAt" value={s.endsAt} />
                <Button type="submit" variant={i === 0 ? "primary" : "secondary"} className="w-full">
                  Confirmar esta fecha
                </Button>
              </form>
            ) : null}
          </li>
        </ViewTransition>
      ))}
    </ol>
  );
}
