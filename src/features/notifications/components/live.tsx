"use client";
import { useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";

type Snapshot = { unread: number; latest: string | null; changed: string | null };
const LiveContext = createContext<Snapshot | null>(null);

/**
 * One EventSource per tab. Children read the latest snapshot; when anything
 * changes the server components on screen are refreshed.
 */
export function LiveProvider({ initialUnread, children }: { initialUnread: number; children: ReactNode }) {
  const router = useRouter();
  const [snap, setSnap] = useState<Snapshot>({ unread: initialUnread, latest: null, changed: null });
  const prev = useRef<Snapshot | null>(null);

  useEffect(() => {
    const es = new EventSource("/api/stream");
    es.addEventListener("snapshot", (e) => {
      const next = JSON.parse((e as MessageEvent<string>).data) as Snapshot;
      const before = prev.current;
      prev.current = next;
      setSnap(next);
      if (before && (before.latest !== next.latest || before.changed !== next.changed)) router.refresh();
    });
    return () => es.close();
  }, [router]);

  return <LiveContext.Provider value={snap}>{children}</LiveContext.Provider>;
}

export function UnreadBadge() {
  const snap = useContext(LiveContext);
  const n = snap?.unread ?? 0;
  if (n === 0) return null;
  return (
    <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-semibold text-accent-ink" aria-label={`${n} sin leer`}>
      {n > 99 ? "99+" : n}
    </span>
  );
}
