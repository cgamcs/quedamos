import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/features/auth";
import { getGroupForMember, InvitePanel, LeaveGroupButton, listMembers, MemberList } from "@/features/groups";
import { listGroupPlans, PlanList } from "@/features/plans";
import { env } from "@/shared/lib/env";
import { buttonClass } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import { Empty } from "@/shared/ui/empty";
import { PageHeader } from "@/shared/ui/page-header";

export async function generateMetadata({ params }: { params: Promise<{ groupId: string }> }): Promise<Metadata> {
  const me = await requireUser();
  const g = await getGroupForMember((await params).groupId, me.id).catch(() => null);
  return { title: g?.name ?? "Grupo" };
}

export default async function GroupPage({ params }: { params: Promise<{ groupId: string }> }) {
  const { groupId } = await params;
  const me = await requireUser();
  const g = /^[0-9a-f-]{36}$/i.test(groupId) ? await getGroupForMember(groupId, me.id) : null;
  if (!g) notFound();
  const [members, plans] = await Promise.all([listMembers(g.id), listGroupPlans(g.id)]);
  const canPlan = g.role === "owner" || g.role === "admin";

  return (
    <>
      <PageHeader
        eyebrow={`${members.length} ${members.length === 1 ? "miembro" : "miembros"}`}
        title={g.name}
        actions={
          canPlan ? (
            <Link className={buttonClass("primary")} href={`/grupos/${g.id}/planes/nuevo`}>
              Nuevo plan
            </Link>
          ) : null
        }
      />
      <div className="flex flex-wrap items-start gap-8">
        <section className="flex min-w-0 flex-[999_1_480px] flex-col gap-3">
          <h2 className="font-semibold">Planes</h2>
          {plans.length ? (
            <PlanList plans={plans} tz={me.timezone} />
          ) : (
            <Empty title="Sin planes todavía">{canPlan ? "Propón uno con «Nuevo plan»." : "Cuando un admin proponga uno, te llegará al buzón."}</Empty>
          )}
        </section>
        <aside className="flex min-w-0 flex-[1_1_300px] flex-col gap-4">
          <InvitePanel groupId={g.id} link={`${env.appUrl}/invitacion/${g.inviteCode}`} />
          <Card className="flex flex-col gap-2">
            <h2 className="font-semibold">Miembros</h2>
            <MemberList members={members} />
          </Card>
          <LeaveGroupButton groupId={g.id} />
        </aside>
      </div>
    </>
  );
}
