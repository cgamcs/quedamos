import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession, SignUpForm } from "@/features/auth";
import { env } from "@/shared/lib/env";
import { safeNext } from "../safe-next";

export const metadata: Metadata = { title: "Crear cuenta" };

export default async function SignUpPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const next = safeNext((await searchParams).next);
  if (await getSession()) redirect(next);
  return (
    <>
      <h1 className="font-display text-3xl font-semibold">Crear cuenta</h1>
      <SignUpForm next={next} googleEnabled={env.googleEnabled} verify={env.requireEmailVerification} />
    </>
  );
}
