import localFont from "next/font/local";

// Self-hosted variable fonts; next/font adds size-adjusted fallbacks to avoid layout shift.
export const inter = localFont({
  src: [
    { path: "./inter-latin-wght-normal.woff2", weight: "100 900", style: "normal" },
    { path: "./inter-latin-ext-wght-normal.woff2", weight: "100 900", style: "normal" },
  ],
  variable: "--font-inter",
  display: "swap",
});

export const grotesk = localFont({
  src: [{ path: "./space-grotesk-latin-wght-normal.woff2", weight: "300 700", style: "normal" }],
  variable: "--font-grotesk",
  display: "swap",
});
