import Link from "next/link";
import type { listMyGroups } from "../server/queries";

export function GroupGrid({ groups }: { groups: Awaited<ReturnType<typeof listMyGroups>> }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {groups.map((g) => (
        <li key={g.id}>
          <Link href={`/grupos/${g.id}`} className="press flex h-full flex-col gap-3 rounded-2xl border border-line bg-surface p-5 hover:border-line-strong">
            <span aria-hidden="true" className="size-3 rounded-full" style={{ background: g.color }} />
            <span className="font-display text-xl font-semibold">{g.name}</span>
            <span className="text-sm text-ink-2">
              {g.members} {g.members === 1 ? "miembro" : "miembros"} · {g.openPlans} {g.openPlans === 1 ? "plan abierto" : "planes abiertos"}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
