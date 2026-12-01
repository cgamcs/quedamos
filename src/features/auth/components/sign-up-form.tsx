"use client";
import Link from "next/link";
import { useState } from "react";
import { authClient } from "../auth-client";
import { Button } from "@/shared/ui/button";
import { Field, Input } from "@/shared/ui/field";
import { GoogleButton } from "./google-button";

export function SignUpForm({ next, googleEnabled, verify }: { next: string; googleEnabled: boolean; verify: boolean }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  if (sentTo) {
    return (
      <div className="flex flex-col gap-2" role="status">
        <p className="font-semibold">Revisa tu correo</p>
        <p className="text-sm text-ink-2">
          Mandamos un enlace a <b className="text-ink">{sentTo}</b>. Ábrelo para confirmar tu cuenta y entrar.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <form
        method="post"
        className="flex flex-col gap-4"
        onSubmit={async (e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          const email = String(form.get("email"));
          setPending(true);
          setError(null);
          const { error } = await authClient.signUp.email({
            name: String(form.get("name")),
            email,
            password: String(form.get("password")),
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
            callbackURL: next,
          });
          setPending(false);
          if (error) {
            setError(
              error.status === 429
                ? "Demasiados intentos. Espera unos segundos."
                : error.code === "USER_ALREADY_EXISTS" || error.status === 422
                  ? "Ya hay una cuenta con ese correo."
                  : (error.message ?? "No se pudo crear la cuenta."),
            );
            return;
          }
          if (verify) {
            setSentTo(email);
            return;
          }
          // Full navigation so every server component re-renders with the new session cookie.
          window.location.assign(next);
        }}
      >
        <Field label="Nombre">
          <Input name="name" autoComplete="name" required maxLength={60} />
        </Field>
        <Field label="Correo">
          <Input name="email" type="email" autoComplete="email" required />
        </Field>
        <Field label="Contraseña" hint="Mínimo 8 caracteres.">
          <Input name="password" type="password" autoComplete="new-password" required minLength={8} />
        </Field>
        {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
        <Button type="submit" disabled={pending}>
          {pending ? "Creando cuenta…" : "Crear cuenta"}
        </Button>
      </form>
      {googleEnabled ? <GoogleButton next={next} /> : null}
      <p className="text-sm text-ink-2">
        ¿Ya tienes cuenta?{" "}
        <Link className="font-semibold text-accent" href={`/entrar?next=${encodeURIComponent(next)}`}>
          Entrar
        </Link>
      </p>
    </div>
  );
}
