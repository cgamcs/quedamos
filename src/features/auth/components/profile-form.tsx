"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { authClient } from "../auth-client";
import { Button } from "@/shared/ui/button";
import { Field, Input, Select } from "@/shared/ui/field";

export function ProfileForm({ name, timezone, timezones }: { name: string; timezone: string; timezones: string[] }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const zones = timezones.includes(timezone) ? timezones : [timezone, ...timezones];
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        setPending(true);
        const { error } = await authClient.updateUser({ name: String(form.get("name")), timezone: String(form.get("timezone")) });
        setPending(false);
        if (error) return void toast.error("No se pudo guardar.");
        toast.success("Perfil guardado");
        router.refresh();
      }}
    >
      <Field label="Nombre">
        <Input name="name" defaultValue={name} required maxLength={60} />
      </Field>
      <Field label="Zona horaria" hint="Las fechas de los planes se muestran en esta zona.">
        <Select name="timezone" defaultValue={timezone}>
          {zones.map((z) => (
            <option key={z} value={z}>
              {z}
            </option>
          ))}
        </Select>
      </Field>
      <Button type="submit" disabled={pending} className="self-start">
        Guardar
      </Button>
    </form>
  );
}
