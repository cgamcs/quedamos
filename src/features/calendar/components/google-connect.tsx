"use client";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { authClient } from "@/features/auth/client";
import { Button } from "@/shared/ui/button";
import { disconnectGoogle, refreshGoogle } from "../server/actions";

// Busy/free only + the list of the user's calendars (names, no events).
const SCOPES = ["https://www.googleapis.com/auth/calendar.freebusy", "https://www.googleapis.com/auth/calendar.calendarlist.readonly"];

function connect() {
  return authClient.linkSocial({
    provider: "google",
    scopes: SCOPES,
    callbackURL: "/calendario?google=ok",
    additionalParams: { access_type: "offline", prompt: "consent" },
  });
}

export function GoogleConnect({ enabled, connected, allCalendars }: { enabled: boolean; connected: boolean; allCalendars: boolean }) {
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
          await connect();
        }}
      >
        Conectar Google Calendar
      </Button>
    );
  }
  return (
    <div className="flex flex-col gap-3">
      {!allCalendars ? (
        <div className="flex flex-col items-start gap-2 rounded-xl border border-warn-ink/30 bg-warn-bg p-3 text-sm text-warn-ink">
          Solo se está leyendo tu calendario principal. Vuelve a conectar para incluir tus otros calendarios (por ejemplo «trabajo»).
          <Button
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              await connect();
            }}
          >
            Volver a conectar
          </Button>
        </div>
      ) : null}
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
    </div>
  );
}
