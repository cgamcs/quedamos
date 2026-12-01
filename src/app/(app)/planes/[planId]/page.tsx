import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AvailabilityGrid } from "@/features/availability";
import { requireUser } from "@/features/auth";
import { buildPlanPage, DecidedBanner, PlanChips, PlanOwnerActions, TopFive } from "@/features/plans";
import { env } from "@/shared/lib/env";
import { Avatar } from "@/shared/ui/avatar";
import { Card } from "@/shared/ui/card";
import { PageHeader } from "@/shared/ui/page-header";

export const metadata: Metadata = { title: "Plan" };

export default async function PlanPage({ params }: { params: Promise<{ planId: string }> }) {
  const { planId } = await params;
  const me = await requireUser();
  const page = /^[0-9a-f-]{36}$/i.test(planId) ? await buildPlanPage(planId, me) : null;
  if (!page) notFound();
  const { plan, group, grid, members, responders } = page;
  const isOwner = plan.createdBy === me.id;
  const closed = plan.status !== "open" || (plan.deadlineAt !== null && plan.deadlineAt < new Date());
  const answered = responders.filter((r) => r.answered).length;

  return (
    <>
      <PageHeader
        eyebrow={
          <Link href={`/grupos/${group.id}`} className="hover:text-ink">
            {group.name} · propuesto por {page.creatorName}
          </Link>
        }
        title={plan.title}
        actions={isOwner ? <PlanOwnerActions planId={plan.id} status={plan.status} /> : null}
      >
        <PlanChips plan={plan} />
        {plan.description ? <p className="max-w-2xl text-ink-2">{plan.description}</p> : null}
      </PageHeader>

      {plan.status === "cancelled" ? (
        <p role="status" className="rounded-xl border border-line bg-surface p-4 text-ink-2">
          Este plan se canceló.
        </p>
      ) : null}
      <DecidedBanner plan={plan} url={`${env.appUrl}/planes/${plan.id}`} viewerTz={me.timezone} />

      <div className="flex flex-wrap items-start gap-8">
        <section className="flex min-w-0 flex-[999_1_620px] flex-col gap-4">
          <Card className="flex flex-col gap-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-lg font-semibold">Disponibilidad</h2>
              <span className="text-sm text-ink-2">
                {answered} de {members.length} respondieron · horas en {plan.timezone}
              </span>
            </div>
            <AvailabilityGrid
              planId={plan.id}
              days={grid.days}
              times={grid.times}
              cells={grid.cells}
              names={Object.fromEntries(members.map((m) => [m.id, m.name]))}
              total={members.length}
              editable={!closed}
              hasCalendar={page.viewerHasCalendar}
            />
          </Card>
          <Card className="flex flex-col gap-3">
            <h2 className="font-semibold">Quién ha respondido</h2>
            <ul className="flex flex-wrap gap-2">
              {responders.map((r) => (
                <li key={r.id} className="flex items-center gap-2 rounded-full border border-line py-1 pr-3 pl-1 text-sm">
                  <Avatar id={r.id} name={r.name} size={26} />
                  {r.name}
                  {r.required ? <span title="Imprescindible" className="text-warn-ink">★</span> : null}
                  <span className={r.answered ? "text-ink-2" : "text-warn-ink"}>{r.answered ? "✓" : "pendiente"}</span>
                </li>
              ))}
            </ul>
          </Card>
        </section>
        <aside className="flex min-w-0 flex-[1_1_320px] flex-col gap-4">
          <div className="flex items-baseline justify-between">
            <h2 className="text-lg font-semibold">Mejores fechas</h2>
            <span className="text-xs text-ink-2">se actualiza sola</span>
          </div>
          <TopFive page={page} canConfirm={isOwner} />
        </aside>
      </div>
    </>
  );
}
