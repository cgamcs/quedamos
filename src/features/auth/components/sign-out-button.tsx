"use client";
import { authClient } from "../auth-client";
import { Button } from "@/shared/ui/button";

export function SignOutButton() {
  return (
    <Button
      variant="secondary"
      onClick={async () => {
        await authClient.signOut();
        // Full reload so no server component keeps the old session in its payload.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.assign("/entrar");
      }}
    >
      Cerrar sesión
    </Button>
  );
}
