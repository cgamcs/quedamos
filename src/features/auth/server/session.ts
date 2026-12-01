import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "../auth";

export const getSession = cache(async () => auth.api.getSession({ headers: await headers() }));

export type CurrentUser = { id: string; name: string; email: string; timezone: string; image: string | null };

/** For pages and Server Actions: the signed-in user, or a redirect to /entrar. */
export async function requireUser(): Promise<CurrentUser> {
  const session = await getSession();
  if (!session) redirect("/entrar");
  const u = session.user as typeof session.user & { timezone?: string | null };
  return { id: u.id, name: u.name, email: u.email, timezone: u.timezone || "America/Monterrey", image: u.image ?? null };
}
