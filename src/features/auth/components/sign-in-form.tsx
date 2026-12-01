"use client";
import Link from "next/link";
import { useState } from "react";
import { authClient } from "../auth-client";
import { Button } from "@/shared/ui/button";
import { Field, Input } from "@/shared/ui/field";
import { GoogleButton } from "./google-button";

export function SignInForm({ next, googleEnabled }: { next: string; googleEnabled: boolean }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  return (
    <div className="flex flex-col gap-5">
      <form
        method="post"
        className="flex flex-col gap-4"
        onSubmit={async (e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          setPending(true);
          setError(null);
          const { error } = await authClient.signIn.email({
            email: String(form.get("email")),
            password: String(form.get("password")),
            callbackURL: next,
          });
          setPending(false);
          if (error) {
            setError(
              error.status === 403
                ? "Confirma tu correo primero: te mandamos un enlace al registrarte."
                : error.status === 429
                  ? "Demasiados intentos. Espera unos segundos y vuelve a intentar."
                  : "Correo o contraseña incorrectos.",
            );
            return;
          }
          // Full navigation so every server component re-renders with the new session cookie.
          window.location.assign(next);
        }}
      >
        <Field label="Correo">
          <Input name="email" type="email" autoComplete="email" required />
        </Field>
        <Field label="Contraseña">
          <Input name="password" type="password" autoComplete="current-password" required minLength={8} />
        </Field>
        {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
        <Button type="submit" disabled={pending}>
          {pending ? "Entrando…" : "Entrar"}
        </Button>
      </form>
      {googleEnabled ? <GoogleButton next={next} /> : null}
      <p className="text-sm text-ink-2">
        ¿No tienes cuenta?{" "}
        <Link className="font-semibold text-accent" href={`/registro?next=${encodeURIComponent(next)}`}>
          Crear cuenta
        </Link>
      </p>
    </div>
  );
}
