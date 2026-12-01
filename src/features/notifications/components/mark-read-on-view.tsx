"use client";
import { useEffect } from "react";
import { markAllRead } from "../server/actions";

/** Opening the inbox counts as reading it; the badge clears on the next tick. */
export function MarkReadOnView({ hasUnread }: { hasUnread: boolean }) {
  useEffect(() => {
    if (!hasUnread) return;
    const t = setTimeout(() => void markAllRead(), 1200);
    return () => clearTimeout(t);
  }, [hasUnread]);
  return null;
}
