import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireUser } from "@/features/auth";
import { getGroupForMember, listMembers } from "@/features/groups";
import { CreatePlanForm } from "@/features/plans";
import { planWindowDefaults, TIMEZONES } from "@/shared/lib/dates";
import { PageHeader } from "@/shared/ui/page-header";

export const metadata: Metadata = { title: "Nuevo plan" };

export default async function NewPlanPage({ params }: { params: Promise<{ groupId: string }> }) {
  const { groupId } = await params;
  const me = await requireUser();
  const g = /^[0-9a-f-]{36}$/i.test(groupId) ? await getGroupForMember(groupId, me.id) : null;
  if (!g || (g.role !== "owner" && g.role !== "admin")) notFound();
  const members = await listMembers(g.id);
  const { today, defaultEnd } = planWindowDefaults(me.timezone);
  return (
    <>
      <PageHeader eyebrow={g.name} title="Nuevo plan" />
      <div className="max-w-2xl">
        <CreatePlanForm groupId={g.id} members={members.map((m) => ({ id: m.id, name: m.name }))} timezone={me.timezone} timezones={TIMEZONES} today={today} defaultEnd={defaultEnd} />
      </div>
    </>
  );
}
