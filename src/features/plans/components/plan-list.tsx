import Link from "next/link";
import { capitalize, formatRange } from "@/shared/lib/dates";
import type { PlanRow } from "../server/queries";

const statusLabel = { open: "Votando", decided: "Con fecha", cancelled: "Cancelado" } as const;

export function PlanList({ plans, tz }: { plans: PlanRow[]; tz: string }) {
  return (
    <ul className="flex flex-col overflow-hidden rounded-2xl border border-line bg-surface">
      {plans.map((p) => (
        <li key={p.id} className="border-b border-line last:border-b-0">
          <Link href={`/planes/${p.id}`} className="flex items-center gap-3 px-4 py-3.5 hover:bg-bg">
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="truncate font-medium">{p.title}</span>
              <span className="text-sm text-ink-2">
                {p.status === "decided" && p.chosenStartsAt && p.chosenEndsAt
                  ? capitalize(formatRange(p.chosenStartsAt, p.chosenEndsAt, tz))
                  : `${p.windowStart} → ${p.windowEnd}`}
              </span>
            </div>
            <span className="shrink-0 rounded-full border border-line px-2.5 py-1 text-xs">{statusLabel[p.status]}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
