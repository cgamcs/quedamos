import { z } from "zod";
import { daysBetween, minutesOf } from "@/shared/lib/dates";

const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Hora inválida");

export const createPlanSchema = z
  .object({
    groupId: z.uuid(),
    title: z.string().trim().min(2, "Ponle un título").max(80),
    description: z.string().trim().max(500).optional(),
    location: z.string().trim().max(120).optional(),
    windowStart: z.iso.date(),
    windowEnd: z.iso.date(),
    dayStart: hhmm,
    dayEnd: hhmm,
    slotMinutes: z.coerce.number().pipe(z.union([z.literal(30), z.literal(60)])),
    durationMinutes: z.coerce.number().int().min(30).max(24 * 60),
    minAttendees: z.coerce.number().int().min(1).max(100),
    prefer: z.enum(["any", "weekend", "weekday"]),
    deadline: z.iso.date().optional(),
    required: z.array(z.string()).default([]),
    timezone: z.string().min(1),
  })
  .superRefine((v, ctx) => {
    const span = daysBetween(v.windowStart, v.windowEnd);
    if (span < 0) ctx.addIssue({ code: "custom", path: ["windowEnd"], message: "La fecha final va después de la inicial" });
    if (span > 21) ctx.addIssue({ code: "custom", path: ["windowEnd"], message: "La ventana es de máximo 21 días" });
    const hours = minutesOf(v.dayEnd) - minutesOf(v.dayStart);
    if (hours <= 0) ctx.addIssue({ code: "custom", path: ["dayEnd"], message: "La hora final va después de la inicial" });
    if (v.durationMinutes % v.slotMinutes !== 0)
      ctx.addIssue({ code: "custom", path: ["durationMinutes"], message: "La duración debe ser múltiplo de la franja" });
    if (v.durationMinutes > hours) ctx.addIssue({ code: "custom", path: ["durationMinutes"], message: "No cabe en el horario del día" });
    if (v.deadline && v.deadline > v.windowEnd) ctx.addIssue({ code: "custom", path: ["deadline"], message: "La fecha límite va antes del final" });
  });

export type CreatePlanInput = z.infer<typeof createPlanSchema>;
