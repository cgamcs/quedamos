import type { ReactNode } from "react";

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-2 rounded-2xl border border-dashed border-line-strong p-6">
      <p className="font-semibold">{title}</p>
      {children ? <div className="text-sm text-ink-2">{children}</div> : null}
    </div>
  );
}
