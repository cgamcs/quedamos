import type { Metadata } from "next";
import { requireUser } from "@/features/auth";
import { CreateGroupButton, GroupGrid, listMyGroups } from "@/features/groups";
import { Empty } from "@/shared/ui/empty";
import { PageHeader } from "@/shared/ui/page-header";

export const metadata: Metadata = { title: "Grupos" };

export default async function GroupsPage({ searchParams }: { searchParams: Promise<{ invitacion?: string }> }) {
  const me = await requireUser();
  const [groups, sp] = await Promise.all([listMyGroups(me.id), searchParams]);
  return (
    <>
      <PageHeader title="Tus grupos" actions={<CreateGroupButton />} />
      {sp.invitacion ? (
        <p role="status" className="rounded-xl border border-warn-ink/30 bg-warn-bg p-3 text-sm text-warn-ink">
          {sp.invitacion === "vencida" ? "Esa invitación ya se usó o venció." : "Esa invitación no existe."} Pide un enlace nuevo.
        </p>
      ) : null}
      {groups.length ? (
        <GroupGrid groups={groups} />
      ) : (
        <Empty title="Aún no estás en ningún grupo">Crea uno para tus amigos o abre el enlace de invitación que te mandaron.</Empty>
      )}
    </>
  );
}
