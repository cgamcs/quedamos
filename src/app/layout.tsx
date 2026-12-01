import type { Metadata, Viewport } from "next";
import { grotesk, inter } from "@/shared/fonts";
import { Toaster } from "@/shared/ui/toaster";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Quedamos", template: "%s · Quedamos" },
  description: "Encuentra la mejor fecha para ver a tus amigos.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f7f5" },
    { media: "(prefers-color-scheme: dark)", color: "#0e1014" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-MX" className={`${inter.variable} ${grotesk.variable}`}>
      <body className="min-h-dvh">
        {children}
        <Toaster />
      </body>
    </html>
  );
}
