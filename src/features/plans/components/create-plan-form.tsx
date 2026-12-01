"use client";
import { useActionState, useState } from "react";
import { Button } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import { Field, Input, Select, Textarea } from "@/shared/ui/field";
import { createPlan, type PlanFormState } from "../server/actions";

type Member = { id: string; name: string };

export function CreatePlanForm({
  groupId,
  members,
  timezone,
  timezones,
  today,
  defaultEnd,
}: {
  groupId: string;
  members: Member[];
  timezone: string;
  timezones: string[];
  today: string;
  defaultEnd: string;
}) {
  const [state, action, pending] = useActionState<PlanFormState, FormData>(createPlan, undefined);
  const [slot, setSlot] = useState(60);
  const e = state?.fieldErrors ?? {};
  const zones = timezones.includes(timezone) ? timezones : [timezone, ...timezones];
  const durations = slot === 30 ? [30, 60, 90, 120, 150, 180, 240, 300, 360] : [60, 120, 180, 240, 300, 360, 480];

  return (
    <form action={action} className="flex flex-col gap-6">
      <input type="hidden" name="groupId" value={groupId} />
      <Card className="flex flex-col gap-4">
        <Field label="Título" error={e.title}>
          <Input name="title" required maxLength={80} placeholder="Carne asada de fin de año" />
        </Field>
        <Field label="Detalles (opcional)" error={e.description}>
          <Textarea name="description" maxLength={500} />
        </Field>
        <Field label="Lugar (opcional)" error={e.location}>
          <Input name="location" maxLength={120} />
        </Field>
      </Card>

      <Card className="flex flex-col gap-4">
        <h2 className="font-semibold">¿Cuándo podría ser?</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Desde el día" error={e.windowStart}>
            <Input name="windowStart" type="date" defaultValue={today} min={today} required />
          </Field>
          <Field label="Hasta el día" hint="Máximo 21 días." error={e.windowEnd}>
            <Input name="windowEnd" type="date" defaultValue={defaultEnd} min={today} required />
          </Field>
          <Field label="Desde las" error={e.dayStart}>
            <Input name="dayStart" type="time" defaultValue="18:00" step={1800} required />
          </Field>
          <Field label="Hasta las" error={e.dayEnd}>
            <Input name="dayEnd" type="time" defaultValue="23:00" step={1800} required />
          </Field>
          <Field label="Franjas de" error={e.slotMinutes}>
            <Select name="slotMinutes" value={slot} onChange={(ev) => setSlot(Number(ev.target.value))}>
              <option value={60}>1 hora</option>
              <option value={30}>30 minutos</option>
            </Select>
          </Field>
          <Field label="Duración del plan" error={e.durationMinutes}>
            <Select name="durationMinutes" defaultValue={120} key={slot}>
              {durations.map((d) => (
                <option key={d} value={d}>
                  {d < 60 ? `${d} min` : `${d / 60} h`.replace(".5", " y media")}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Zona horaria" error={e.timezone}>
            <Select name="timezone" defaultValue={timezone}>
              {zones.map((z) => (
                <option key={z}>{z}</option>
              ))}
            </Select>
          </Field>
          <Field label="Preferencia" error={e.prefer}>
            <Select name="prefer" defaultValue="any">
              <option value="any">Cualquier día</option>
              <option value="weekend">Fin de semana</option>
              <option value="weekday">Entre semana</option>
            </Select>
          </Field>
        </div>
      </Card>

      <Card className="flex flex-col gap-4">
        <h2 className="font-semibold">Reglas</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Mínimo de personas" error={e.minAttendees}>
            <Input name="minAttendees" type="number" min={1} max={Math.max(1, members.length)} defaultValue={Math.min(2, members.length)} required />
          </Field>
          <Field label="Responder antes del (opcional)" error={e.deadline}>
            <Input name="deadline" type="date" min={today} />
          </Field>
        </div>
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-sm font-medium">Imprescindibles</legend>
          <p className="text-xs text-ink-2">Si alguno no puede, esa fecha se descarta.</p>
          <div className="flex flex-wrap gap-2">
            {members.map((m) => (
              <label key={m.id} className="press flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-line px-3 text-sm has-checked:border-ink has-checked:bg-ink has-checked:text-bg">
                <input type="checkbox" name="required" value={m.id} className="sr-only" />
                {m.name}
              </label>
            ))}
          </div>
        </fieldset>
      </Card>

      {state?.error ? <p role="alert" className="text-sm text-danger">{state.error}</p> : null}
      <Button type="submit" disabled={pending} className="self-start">
        {pending ? "Creando…" : "Crear plan"}
      </Button>
    </form>
  );
}
