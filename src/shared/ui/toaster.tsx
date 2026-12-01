"use client";
import { Toaster as Sonner } from "sonner";

export function Toaster() {
  return <Sonner position="bottom-center" theme="system" richColors={false} toastOptions={{ className: "font-sans" }} />;
}
