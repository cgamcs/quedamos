import { requireUser } from "@/features/auth";
import { LiveProvider, unreadCount } from "@/features/notifications";
import { BottomNav, TopNav } from "./nav";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const me = await requireUser();
  const unread = await unreadCount(me.id);
  return (
    <LiveProvider initialUnread={unread}>
      <TopNav name={me.name} />
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 pt-6 pb-28 sm:px-6 sm:pt-8 sm:pb-16">{children}</main>
      <BottomNav />
    </LiveProvider>
  );
}
