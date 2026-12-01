import type { Metadata } from "next";
import Link from "next/link";
import { getSession } from "@/features/auth";
import { acceptInvite, isMember, resolveInvite } from "@/features/groups";
import { Button, buttonClass } from "@/shared/ui/button";

export const metadata: Metadata = { title: "Invitación" };

export default async function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const found = await resolveInvite(token);
  if (!found || (found.invite && (found.invite.acceptedAt || found.invite.expiresAt < new Date()))) {
    return (
      <>
        <h1 className="font-display text-3xl font-semibold">Esta invitación ya no sirve</h1>
        <p className="text-ink-2">Pide un enlace nuevo a quien te invitó.</p>
      </>
    );
  }
  const session = await getSession();
  const here = `/invitacion/${token}`;
  if (session && (await isMember(found.group.id, session.user.id))) {
    return (
      <>
        <h1 className="font-display text-3xl font-semibold">Ya estás en {found.group.name}</h1>
        <Link className={buttonClass("primary", "self-start")} href={`/grupos/${found.group.id}`}>
          Ir al grupo
        </Link>
      </>
    );
  }
  return (
    <>
      <div className="flex flex-col gap-2">
        <span className="text-sm text-ink-2">Te invitaron a</span>
        <h1 className="font-display text-3xl font-semibold">{found.group.name}</h1>
      </div>
      {session ? (
        <form action={acceptInvite.bind(null, token)}>
          <Button type="submit">Unirme al grupo</Button>
        </form>
      ) : (
        <div className="flex flex-col gap-3">
          <p className="text-ink-2">Necesitas una cuenta para unirte.</p>
          <div className="flex gap-2">
            <Link className={buttonClass("primary")} href={`/registro?next=${encodeURIComponent(here)}`}>
              Crear cuenta
            </Link>
            <Link className={buttonClass("secondary")} href={`/entrar?next=${encodeURIComponent(here)}`}>
              Ya tengo cuenta
            </Link>
          </div>
        </div>
      )}
    </>
  );
}
