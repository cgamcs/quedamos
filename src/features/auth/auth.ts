import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { db } from "@/db/client";
import { env } from "@/shared/lib/env";
import { escapeHtml, mailLayout, sendMail } from "@/shared/lib/mailer";
import * as schema from "./schema";

export const auth = betterAuth({
  baseURL: env.appUrl,
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: { user: schema.user, session: schema.session, account: schema.account, verification: schema.verification },
  }),
  user: {
    additionalFields: {
      timezone: { type: "string", required: false, defaultValue: "America/Monterrey", input: true },
    },
  },
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    requireEmailVerification: env.requireEmailVerification,
    sendResetPassword: async ({ user, url }) => {
      await sendMail({
        to: user.email,
        subject: "Restablece tu contraseña de Quedamos",
        text: `Hola ${user.name}, abre este enlace para elegir una contraseña nueva: ${url}`,
        html: mailLayout("Restablece tu contraseña", `Hola ${escapeHtml(user.name)}, el enlace dura 1 hora.`, { label: "Elegir contraseña", url }),
      });
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }) => {
      await sendMail({
        to: user.email,
        subject: "Confirma tu correo en Quedamos",
        text: `Hola ${user.name}, confirma tu correo abriendo: ${url}`,
        html: mailLayout("Confirma tu correo", `Hola ${escapeHtml(user.name)}, solo falta confirmar que este correo es tuyo.`, { label: "Confirmar correo", url }),
      });
    },
  },
  socialProviders: env.googleEnabled
    ? { google: { clientId: env.googleClientId, clientSecret: env.googleClientSecret } }
    : {},
  account: {
    accountLinking: { enabled: true, trustedProviders: ["google"], allowDifferentEmails: true },
  },
  plugins: [nextCookies()],
});

export type Session = typeof auth.$Infer.Session;
