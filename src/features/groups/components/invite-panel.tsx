"use client";
import { useActionState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { Button } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import { Field, Input } from "@/shared/ui/field";
import { inviteByEmail, type FormState } from "../server/actions";

export function InvitePanel({ groupId, link }: { groupId: string; link: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(inviteByEmail, undefined);
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) {
      toast.success(state.ok);
      formRef.current?.reset();
    }
  }, [state]);

  return (
    <Card className="flex flex-col gap-4">
      <h2 className="font-semibold">Invitar</h2>
      <div className="flex flex-col gap-2">
        <span className="text-sm text-ink-2">Enlace del grupo: quien lo abra y tenga cuenta entra directo.</span>
        <div className="flex gap-2">
          <Input readOnly value={link} aria-label="Enlace de invitación" onFocus={(e) => e.currentTarget.select()} />
          <Button
            variant="secondary"
            onClick={async () => {
              await navigator.clipboard.writeText(link);
              toast.success("Enlace copiado");
            }}
          >
            Copiar
          </Button>
        </div>
      </div>
      <form ref={formRef} action={action} className="flex flex-col gap-2">
        <input type="hidden" name="groupId" value={groupId} />
        <Field label="O por correo" error={state?.error}>
          <div className="flex gap-2">
            <Input name="email" type="email" required placeholder="amiga@correo.com" />
            <Button type="submit" disabled={pending}>
              Enviar
            </Button>
          </div>
        </Field>
      </form>
    </Card>
  );
}
