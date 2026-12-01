import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { env } from "./env";

type Mail = { to: string; subject: string; text: string; html?: string };

let transporter: Transporter | null = null;
function getTransporter() {
  if (!env.gmailUser || !env.gmailAppPassword) return null;
  transporter ??= nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: { user: env.gmailUser, pass: env.gmailAppPassword },
  });
  return transporter;
}

/**
 * Sends through the app's Gmail (500 recipients/day on a free account).
 * Without credentials it logs the mail, so local testing works offline.
 * Never throws: a failed mail must not break the action that triggered it.
 */
export async function sendMail(mail: Mail): Promise<void> {
  const t = getTransporter();
  if (!t) {
    console.info(`\n[correo de prueba] Para: ${mail.to}\nAsunto: ${mail.subject}\n${mail.text}\n`);
    return;
  }
  try {
    await t.sendMail({ from: `Quedamos <${env.gmailUser}>`, ...mail });
  } catch (error) {
    console.error("[correo] no se pudo enviar", error);
  }
}

export function mailLayout(title: string, body: string, cta?: { label: string; url: string }) {
  const button = cta
    ? `<p style="margin:24px 0"><a href="${cta.url}" style="background:#16181D;color:#fff;padding:12px 18px;border-radius:10px;text-decoration:none;font-weight:600">${cta.label}</a></p>`
    : "";
  return `<div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:auto;color:#16181D">
<p style="font-weight:700;font-size:20px">quedamos</p><h1 style="font-size:20px">${title}</h1>
<p style="line-height:1.5;color:#33384A">${body}</p>${button}
<p style="font-size:12px;color:#6B7080">Recibiste este correo porque tienes una cuenta en Quedamos.</p></div>`;
}

export function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}
