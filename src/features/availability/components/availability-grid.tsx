"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/shared/ui/button";
import { cn } from "@/shared/lib/cn";
import { prefillFromCalendar, saveAvailability } from "../server/actions";

type Answer = "yes" | "maybe" | "no";
type Brush = Answer | "clear";
type Cell = { optionId: string; startsAt: string; endsAt: string; mine: Answer | null; busy: boolean; yes: string[]; maybe: string[]; no: string[] };
type Day = { day: string; dow: string; num: number; month: string; weekend: boolean };

const BRUSHES: Array<{ id: Brush; label: string }> = [
  { id: "yes", label: "Puedo" },
  { id: "maybe", label: "Si es necesario" },
  { id: "no", label: "No puedo" },
  { id: "clear", label: "Borrar" },
];
const WORD: Record<Answer, string> = { yes: "puedo", maybe: "si es necesario", no: "no puedo" };

export function AvailabilityGrid({
  planId,
  days,
  times,
  cells,
  names,
  total,
  editable,
  hasCalendar,
}: {
  planId: string;
  days: Day[];
  times: string[];
  cells: Record<string, Cell>;
  names: Record<string, string>;
  total: number;
  editable: boolean;
  hasCalendar: boolean;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<"mine" | "group">(editable ? "mine" : "group");
  const [brush, setBrush] = useState<Brush>("yes");
  const [mine, setMine] = useState<Record<string, Answer | null>>(() => fromCells(cells));
  const [focus, setFocus] = useState<{ r: number; c: number }>({ r: 0, c: 0 });
  const [picked, setPicked] = useState<string | null>(null);
  const [saving, startSaving] = useTransition();
  const pending = useRef(new Map<string, Answer | null>());
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const painting = useRef<{ brush: Brush } | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  // Server props win whenever nothing of ours is waiting to be saved (live refresh).
  useEffect(() => {
    if (pending.current.size === 0) setMine(fromCells(cells));
  }, [cells]);

  const flush = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    const changes = [...pending.current.entries()].map(([optionId, status]) => ({ optionId, status }));
    if (!changes.length) return;
    pending.current.clear();
    startSaving(async () => {
      const r = await saveAvailability(planId, changes);
      if (!r.ok) toast.error(r.error);
      router.refresh();
    });
  }, [planId, router]);

  useEffect(() => () => flush(), [flush]);

  const apply = useCallback(
    (optionId: string, b: Brush) => {
      const value: Answer | null = b === "clear" ? null : b;
      setMine((m) => (m[optionId] === value ? m : { ...m, [optionId]: value }));
      pending.current.set(optionId, value);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(flush, 600);
    },
    [flush],
  );

  const grid = useMemo(() => times.map((t) => days.map((d) => cells[`${d.day}|${t}`] ?? null)), [times, days, cells]);

  const cellFromPoint = (x: number, y: number) => {
    const el = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-option]");
    return el?.dataset.option ?? null;
  };

  const onKey = (e: React.KeyboardEvent, r: number, c: number) => {
    const move: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
    const d = move[e.key];
    if (d) {
      e.preventDefault();
      const nr = Math.min(times.length - 1, Math.max(0, r + d[0]));
      const nc = Math.min(days.length - 1, Math.max(0, c + d[1]));
      setFocus({ r: nr, c: nc });
      gridRef.current?.querySelector<HTMLElement>(`[data-rc="${nr}-${nc}"]`)?.focus();
    }
  };

  const responders = (cell: Cell) => cell.yes.length + cell.maybe.length * 0.5;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="Vista" className="inline-flex rounded-xl border border-line bg-bg p-1">
          {editable ? (
            <button role="tab" aria-selected={mode === "mine"} className={cn("press min-h-9 rounded-lg px-3 text-sm font-medium", mode === "mine" ? "bg-surface shadow-sm" : "text-ink-2")} onClick={() => setMode("mine")}>
              Mi disponibilidad
            </button>
          ) : null}
          <button role="tab" aria-selected={mode === "group"} className={cn("press min-h-9 rounded-lg px-3 text-sm font-medium", mode === "group" ? "bg-surface shadow-sm" : "text-ink-2")} onClick={() => setMode("group")}>
            Grupo
          </button>
        </div>
        {mode === "mine" ? (
          <div role="radiogroup" aria-label="Pincel" className="flex flex-wrap gap-1.5">
            {BRUSHES.map((b) => (
              <button
                key={b.id}
                role="radio"
                aria-checked={brush === b.id}
                onClick={() => setBrush(b.id)}
                className={cn("press flex min-h-9 items-center gap-2 rounded-lg border px-2.5 text-sm", brush === b.id ? "border-ink" : "border-line text-ink-2")}
              >
                <Swatch kind={b.id} />
                {b.label}
              </button>
            ))}
          </div>
        ) : (
          <span className="text-sm text-ink-2">Más oscuro = más gente puede. Toca una franja para ver quién.</span>
        )}
      </div>

      <div className="overflow-x-auto rounded-xl">
        <div
          ref={gridRef}
          role="grid"
          aria-label={mode === "mine" ? "Tu disponibilidad" : "Disponibilidad del grupo"}
          className="grid min-w-max gap-1 select-none"
          style={{ gridTemplateColumns: `56px repeat(${days.length}, minmax(44px, 1fr))` }}
          onPointerMove={(e) => {
            if (!painting.current || e.pointerType === "touch") return;
            const id = cellFromPoint(e.clientX, e.clientY);
            if (id) apply(id, painting.current.brush);
          }}
          onPointerUp={() => (painting.current = null)}
          onPointerLeave={() => (painting.current = null)}
        >
          <div role="row" className="contents">
            <span role="columnheader" className="sticky left-0 z-10 bg-surface" />
            {days.map((d) => (
              <span key={d.day} role="columnheader" className={cn("flex flex-col items-center pb-1 text-xs", d.weekend ? "font-semibold text-ink" : "text-ink-2")}>
                <span>{d.dow}</span>
                <span className="font-display text-base">{d.num}</span>
              </span>
            ))}
          </div>
          {grid.map((row, r) => (
            <div role="row" className="contents" key={times[r]}>
              <span role="rowheader" className="sticky left-0 z-10 flex items-center bg-surface pr-2 text-xs text-ink-2 tabular-nums">
                {times[r]}
              </span>
              {row.map((cell, c) => {
                if (!cell) return <span key={c} role="gridcell" aria-disabled="true" className="h-9 rounded-md bg-bg" />;
                const label = `${days[c]!.dow} ${days[c]!.num} ${days[c]!.month}, ${times[r]}`;
                if (mode === "mine") {
                  const v = mine[cell.optionId] ?? null;
                  return (
                    <button
                      key={cell.optionId}
                      role="gridcell"
                      data-option={cell.optionId}
                      data-rc={`${r}-${c}`}
                      tabIndex={focus.r === r && focus.c === c ? 0 : -1}
                      aria-label={`${label}: ${v ? WORD[v] : cell.busy ? "ocupado en tu calendario" : "sin responder"}`}
                      onKeyDown={(e) => {
                        onKey(e, r, c);
                        if (e.key === " " || e.key === "Enter") {
                          e.preventDefault();
                          apply(cell.optionId, v === brush ? "clear" : brush);
                        }
                      }}
                      onPointerDown={(e) => {
                        if (!editable) return;
                        setFocus({ r, c });
                        const b: Brush = v === brush ? "clear" : brush;
                        apply(cell.optionId, b);
                        if (e.pointerType !== "touch") painting.current = { brush: b };
                      }}
                      className={cn(
                        "cell h-9 rounded-md border",
                        v === "yes" && "border-yes bg-yes",
                        v === "maybe" && "border-maybe bg-maybe",
                        v === "no" && "border-line-strong bg-no",
                        !v && cell.busy && "hatch border-dashed border-line-strong",
                        !v && !cell.busy && "border-dashed border-line-strong bg-bg",
                      )}
                    />
                  );
                }
                const share = total ? responders(cell) / total : 0;
                return (
                  <button
                    key={cell.optionId}
                    role="gridcell"
                    data-rc={`${r}-${c}`}
                    tabIndex={focus.r === r && focus.c === c ? 0 : -1}
                    aria-label={`${label}: ${cell.yes.length} pueden, ${cell.maybe.length} quizá`}
                    aria-selected={picked === cell.optionId}
                    onKeyDown={(e) => onKey(e, r, c)}
                    onClick={() => {
                      setFocus({ r, c });
                      setPicked(picked === cell.optionId ? null : cell.optionId);
                    }}
                    className={cn("cell relative h-9 rounded-md border border-line text-[11px] font-semibold tabular-nums", picked === cell.optionId && "ring-2 ring-ink")}
                    style={{ background: share ? `color-mix(in oklab, var(--yes) ${Math.round(15 + share * 85)}%, var(--surface))` : undefined, color: share >= 0.5 ? "white" : "var(--ink)" }}
                  >
                    {cell.yes.length || ""}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {mode === "group" && picked ? <PickedDetail cell={Object.values(cells).find((x) => x.optionId === picked)!} names={names} /> : null}

      {mode === "mine" ? (
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-ink-2">
          <span aria-live="polite">{saving ? "Guardando…" : "Se guarda solo. Arrastra con el mouse para marcar varias."}</span>
          {hasCalendar ? (
            <Button
              variant="secondary"
              onClick={() =>
                startSaving(async () => {
                  const r = await prefillFromCalendar(planId);
                  if (!r.ok) toast.error(r.error);
                  else toast.success(r.filled ? `Rellené ${r.filled} franjas con tu calendario` : "No había franjas sin responder");
                  router.refresh();
                })
              }
            >
              Rellenar con mi calendario
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function fromCells(cells: Record<string, Cell>) {
  return Object.fromEntries(Object.values(cells).map((c) => [c.optionId, c.mine]));
}

function Swatch({ kind }: { kind: Brush }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "size-3.5 rounded",
        kind === "yes" && "bg-yes",
        kind === "maybe" && "bg-maybe",
        kind === "no" && "border border-line-strong bg-no",
        kind === "clear" && "border border-dashed border-line-strong",
      )}
    />
  );
}

function PickedDetail({ cell, names }: { cell: Cell; names: Record<string, string> }) {
  const list = (ids: string[]) => ids.map((id) => names[id] ?? "?").join(", ");
  const answered = new Set([...cell.yes, ...cell.maybe, ...cell.no]);
  const missing = Object.keys(names).filter((id) => !answered.has(id));
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 rounded-xl border border-line bg-bg p-3 text-sm">
      <dt className="text-ink-2">Pueden</dt>
      <dd>{list(cell.yes) || "—"}</dd>
      <dt className="text-ink-2">Quizá</dt>
      <dd>{list(cell.maybe) || "—"}</dd>
      <dt className="text-ink-2">No</dt>
      <dd>{list(cell.no) || "—"}</dd>
      <dt className="text-ink-2">Faltan</dt>
      <dd>{list(missing) || "—"}</dd>
    </dl>
  );
}
