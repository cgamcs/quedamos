import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/features/auth";
import { buttonClass } from "@/shared/ui/button";

export default async function Home() {
  if (await getSession()) redirect("/grupos");
  return (
    <main className="mx-auto flex min-h-dvh max-w-3xl flex-col justify-center gap-8 px-6 py-16">
      <span className="font-display text-2xl font-bold tracking-tight">quedamos</span>
      <h1 className="font-display text-5xl leading-[1.05] font-semibold tracking-tight sm:text-6xl">¿Cuándo nos vemos? Que lo decida la disponibilidad de todos.</h1>
      <p className="max-w-xl text-lg text-ink-2">Crea un grupo, propone un plan y cada quien marca sus horas. Quedamos sugiere las 5 mejores fechas y avisa a todos cuando se confirma.</p>
      <div className="flex flex-wrap gap-3">
        <Link href="/registro" className={buttonClass("primary")}>
          Crear cuenta
        </Link>
        <Link href="/entrar" className={buttonClass("secondary")}>
          Entrar
        </Link>
      </div>
    </main>
  );
}
