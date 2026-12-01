"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { UnreadBadge } from "@/features/notifications/client";
import { cn } from "@/shared/lib/cn";

const items = [
  { href: "/grupos", label: "Grupos", icon: "M9 8a3 3 0 1 0 0-.01M3 20c0-3 3-5 6-5s6 2 6 5M17 9a2.5 2.5 0 1 0 0-.01M16 15c3 0 5 2 5 5" },
  { href: "/calendario", label: "Calendario", icon: "M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM3 10h18M8 3v4M16 3v4" },
  { href: "/buzon", label: "Buzón", icon: "M4 13l2-8h12l2 8v6H4zM4 13h5l1 2h4l1-2h5" },
];

function Icon({ d }: { d: string }) {
  return (
    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}

export function TopNav({ name }: { name: string }) {
  const path = usePathname();
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-6">
          <Link href="/grupos" className="font-display text-xl font-bold tracking-tight">
            quedamos
          </Link>
          <nav aria-label="Principal" className="hidden gap-1 sm:flex">
            {items.map((i) => (
              <Link
                key={i.href}
                href={i.href}
                aria-current={path.startsWith(i.href) ? "page" : undefined}
                className={cn("flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm", path.startsWith(i.href) ? "bg-surface-2 font-semibold" : "text-ink-2 hover:text-ink")}
              >
                {i.label}
                {i.href === "/buzon" ? <UnreadBadge /> : null}
              </Link>
            ))}
          </nav>
        </div>
        <Link href="/ajustes" className="flex min-h-10 items-center gap-2 rounded-lg px-2 text-sm text-ink-2 hover:text-ink">
          <span className="hidden sm:inline">{name}</span>
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="8" r="4" />
            <path d="M4 21c0-4 4-6 8-6s8 2 8 6" />
          </svg>
          <span className="sr-only sm:hidden">Ajustes</span>
        </Link>
      </div>
    </header>
  );
}

export function BottomNav() {
  const path = usePathname();
  return (
    <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-3 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur sm:hidden">
      {items.map((i) => (
        <Link
          key={i.href}
          href={i.href}
          aria-current={path.startsWith(i.href) ? "page" : undefined}
          className={cn("flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px]", path.startsWith(i.href) ? "font-semibold text-ink" : "text-ink-2")}
        >
          <span className="relative">
            <Icon d={i.icon} />
            {i.href === "/buzon" ? (
              <span className="absolute -top-2 -right-4">
                <UnreadBadge />
              </span>
            ) : null}
          </span>
          {i.label}
        </Link>
      ))}
    </nav>
  );
}
