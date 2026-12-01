"use client";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { authClient } from "@/features/auth/client";
import { Button } from "@/shared/ui/button";
import { disconnectGoogle, refreshGoogle } from "../server/actions";

const SCOPE = "https://www.googleapis.com/auth/calendar.freebusy";

export function GoogleConnect({ enabled, connected }: { enabled: boolean; connected: boolean }) {
  const [busy, setBusy] = useState(false);
  const [pending, start] = useTransition();

  if (!enabled) {
    return <p className="text-sm text-ink-2">Falta configurar GOOGLE_CLIENT_ID y GOOGLE_CLIENT_SECRET en el servidor.</p>;
  }
  if (!connected) {
    return (
      <Button
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          await authClient.linkSocial({
            provider: "google",
            scopes: [SCOPE],
            callbackURL: "/calendario?google=ok",
            additionalParams: { access_type: "offline", prompt: "consent" },
          });
        }}
      >
        Conectar Google Calendar
      </Button>
    );
  }
  return (
    <div className="flex flex-wrap gap-2">
      <Button
        variant="secondary"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await refreshGoogle();
            if ("error" in r && r.error) toast.error("Google no respondió. Intenta de nuevo.");
            else toast.success("Calendario actualizado");
          })
        }
      >
        Actualizar ahora
      </Button>
      <Button variant="danger" disabled={pending} onClick={() => start(() => disconnectGoogle())}>
        Desconectar
      </Button>
    </div>
  );
}
