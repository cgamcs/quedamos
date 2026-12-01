import Link from "next/link";
import { buttonClass } from "@/shared/ui/button";

export default function NotFound() {
  return (
    <div className="flex flex-col items-start gap-4">
      <h1 className="font-display text-3xl font-semibold">No encontramos eso</h1>
      <p className="text-ink-2">Puede que no exista o que no seas parte del grupo.</p>
      <Link href="/grupos" className={buttonClass("secondary")}>
        Volver a tus grupos
      </Link>
    </div>
  );
}
