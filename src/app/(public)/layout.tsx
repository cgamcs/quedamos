import Link from "next/link";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-8 px-6 py-12">
      <Link href="/" className="font-display text-2xl font-bold tracking-tight">
        quedamos
      </Link>
      {children}
    </main>
  );
}
