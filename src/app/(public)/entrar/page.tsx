import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession, SignInForm } from "@/features/auth";
import { env } from "@/shared/lib/env";
import { safeNext } from "../safe-next";

export const metadata: Metadata = { title: "Entrar" };

export default async function SignInPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const next = safeNext((await searchParams).next);
  if (await getSession()) redirect(next);
  return (
    <>
      <h1 className="font-display text-3xl font-semibold">Entrar</h1>
      <SignInForm next={next} googleEnabled={env.googleEnabled} />
    </>
  );
}
