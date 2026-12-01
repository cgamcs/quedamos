"use client";
import { useActionState, useState } from "react";
import { Button } from "@/shared/ui/button";
import { Dialog } from "@/shared/ui/dialog";
import { Field, Input } from "@/shared/ui/field";
import { createGroup, type FormState } from "../server/actions";
import { GROUP_COLORS } from "../validators";

export function CreateGroupButton() {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<FormState, FormData>(createGroup, undefined);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Nuevo grupo</Button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Nuevo grupo">
        <form action={action} className="flex flex-col gap-4">
          <Field label="Nombre" error={state?.error}>
            <Input name="name" required maxLength={50} placeholder="Los del Tec" autoFocus />
          </Field>
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1.5 text-sm font-medium">Color</legend>
            <div className="flex gap-2">
              {GROUP_COLORS.map((c, i) => (
                <label key={c} className="press relative size-11 cursor-pointer rounded-full has-checked:ring-2 has-checked:ring-ink has-checked:ring-offset-2 has-checked:ring-offset-surface" style={{ background: c }}>
                  <input type="radio" name="color" value={c} defaultChecked={i === 0} className="sr-only" />
                  <span className="sr-only">Color {i + 1}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Creando…" : "Crear grupo"}
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}
