"use server";
import { and, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db/client";
import { requireUser } from "@/features/auth";
import { notification } from "../schema";

export async function markAllRead() {
  const me = await requireUser();
  await db
    .update(notification)
    .set({ readAt: new Date() })
    .where(and(eq(notification.userId, me.id), isNull(notification.readAt)));
  revalidatePath("/", "layout");
}

export async function markRead(id: string) {
  const me = await requireUser();
  const parsed = z.uuid().safeParse(id);
  if (!parsed.success) return;
  await db
    .update(notification)
    .set({ readAt: new Date() })
    .where(and(eq(notification.id, parsed.data), eq(notification.userId, me.id), isNull(notification.readAt)));
  revalidatePath("/", "layout");
}
