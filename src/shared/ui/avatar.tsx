import { cn } from "@/shared/lib/cn";

const palette = ["#1B2A4A", "#7A3E9D", "#0F6B5C", "#A3471A", "#2448C9", "#5B6170", "#8A2B5A", "#2F6B2A"];

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
}

function colorFor(id: string) {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return palette[h % palette.length]!;
}

export function Avatar({ id, name, size = 32, className }: { id: string; name: string; size?: number; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white", className)}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.38), background: colorFor(id) }}
    >
      {initials(name)}
    </span>
  );
}
