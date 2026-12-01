"use client";
import { useActionState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { Button } from "@/shared/ui/button";
import { Field, Input } from "@/shared/ui/field";
import { addBusyBlock, type FormState } from "../server/actions";
import { WEEKDAYS } from "../validators";

export function BusyBlockForm({ today }: { today: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(addBusyBlock, undefined);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) {
      toast.success(state.ok);
      ref.current?.reset();
    }
  }, [state]);
  return (
    <form ref={ref} action={action} className="flex flex-col gap-4">
      <Field label="Nombre">
        <Input name="title" required maxLength={60} placeholder="Trabajo, clases, gym…" />
      </Field>
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">Días</legend>
        <div className="flex flex-wrap gap-2">
          {WEEKDAYS.map((d) => (
            <label key={d.n} className="press flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-xl border border-line px-3 text-sm has-checked:border-ink has-checked:bg-ink has-checked:text-bg">
              <input type="checkbox" name="weekdays" value={d.n} defaultChecked={d.n >= 1 && d.n <= 5} className="sr-only" />
              {d.short}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Desde">
          <Input name="startTime" type="time" defaultValue="08:00" required />
        </Field>
        <Field label="Hasta">
          <Input name="endTime" type="time" defaultValue="17:00" required />
        </Field>
        <Field label="A partir del">
          <Input name="startsOn" type="date" defaultValue={today} required />
        </Field>
        <Field label="Hasta el" hint="Vacío = sin fin">
          <Input name="endsOn" type="date" />
        </Field>
      </div>
      {state?.error ? <p role="alert" className="text-sm text-danger">{state.error}</p> : null}
      <Button type="submit" disabled={pending} className="self-start">
        Agregar bloque
      </Button>
    </form>
  );
}
