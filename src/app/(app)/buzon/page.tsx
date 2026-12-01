import type { Metadata } from "next";
import { requireUser } from "@/features/auth";
import { InboxList, listNotifications, markAllRead, MarkReadOnView } from "@/features/notifications";
import { Button } from "@/shared/ui/button";
import { Empty } from "@/shared/ui/empty";
import { PageHeader } from "@/shared/ui/page-header";

export const metadata: Metadata = { title: "Buzón" };

export default async function InboxPage() {
  const me = await requireUser();
  const items = await listNotifications(me.id);
  const hasUnread = items.some((n) => !n.readAt);
  return (
    <>
      <PageHeader
        title="Buzón"
        actions={
          hasUnread ? (
            <form action={markAllRead}>
              <Button type="submit" variant="secondary">
                Marcar todo como leído
              </Button>
            </form>
          ) : null
        }
      />
      <div className="max-w-2xl">{items.length ? <InboxList items={items} /> : <Empty title="Nada por aquí">Aquí llegan invitaciones, planes nuevos y fechas confirmadas.</Empty>}</div>
      <MarkReadOnView hasUnread={hasUnread} />
    </>
  );
}
