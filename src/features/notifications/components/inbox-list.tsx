import Link from "next/link";
import { Avatar } from "@/shared/ui/avatar";
import { relativeTime } from "@/shared/lib/dates";
import { cn } from "@/shared/lib/cn";
import type { listNotifications } from "../server/queries";

type Item = Awaited<ReturnType<typeof listNotifications>>[number];

function describe(n: Item): { text: string; href: string } {
  const p = n.payload as Record<string, string>;
  const actor = n.actorName ?? "Alguien";
  const plan = n.planId ? `/planes/${n.planId}` : "/grupos";
  switch (n.type) {
    case "invite":
      return { text: `${actor} te invitó a ${p.groupName ?? "un grupo"}`, href: p.inviteUrl ?? "/grupos" };
    case "member_joined":
      return { text: `${actor} se unió a ${p.groupName ?? "tu grupo"}`, href: `/grupos/${n.groupId}` };
    case "plan_created":
      return { text: `${actor} creó «${p.planTitle}»: marca cuándo puedes`, href: plan };
    case "response":
      return { text: `${actor} respondió en «${p.planTitle}»`, href: plan };
    case "reminder":
      return { text: `Te faltan respuestas en «${p.planTitle}»`, href: plan };
    case "plan_decided":
      return { text: `«${p.planTitle}» quedó para ${p.when}`, href: plan };
    case "plan_cancelled":
      return { text: `Se canceló «${p.planTitle}»`, href: plan };
  }
}

function bucket(date: Date, now: Date) {
  const days = (now.getTime() - date.getTime()) / 86400000;
  if (days < 1) return "Hoy";
  if (days < 7) return "Esta semana";
  return "Antes";
}

export function InboxList({ items }: { items: Item[] }) {
  const now = new Date();
  const groups = new Map<string, Item[]>();
  for (const n of items) {
    const key = bucket(n.createdAt, now);
    groups.set(key, [...(groups.get(key) ?? []), n]);
  }
  return (
    <div className="flex flex-col gap-6">
      {[...groups.entries()].map(([label, list]) => (
        <section key={label} className="flex flex-col gap-2">
          <h2 className="text-[13px] font-semibold text-ink-2">{label}</h2>
          <ul className="flex flex-col overflow-hidden rounded-2xl border border-line bg-surface">
            {list.map((n) => {
              const d = describe(n);
              const unread = !n.readAt;
              return (
                <li key={n.id} className="border-b border-line last:border-b-0">
                  <Link
                      href={d.href}
                      className={cn("flex items-center gap-3 px-4 py-3 hover:bg-bg", unread && "bg-surface-2/60")}
                    >
                      <Avatar id={n.actorId ?? n.id} name={n.actorName ?? "Q"} size={36} />
                      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <span className="text-[15px] leading-snug">
                          {d.text}
                          {unread ? <span className="sr-only"> (sin leer)</span> : null}
                        </span>
                        <span className="text-xs text-ink-2">{relativeTime(n.createdAt, now)}</span>
                      </span>
                      {unread ? <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-accent" /> : null}
                    </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
