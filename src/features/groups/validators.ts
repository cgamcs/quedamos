import { z } from "zod";

export const createGroupSchema = z.object({
  name: z.string().trim().min(2, "Ponle un nombre de al menos 2 letras.").max(50),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#2448C9"),
});

export const inviteEmailSchema = z.object({
  groupId: z.uuid(),
  email: z.email("Ese correo no parece válido."),
});

export const GROUP_COLORS = ["#2448C9", "#0F6B5C", "#A3471A", "#7A3E9D", "#8A2B5A", "#1B2A4A"];
