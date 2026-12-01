import { z } from "zod";

const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Hora inválida");

export const busyBlockSchema = z
  .object({
    title: z.string().trim().min(1, "Ponle un nombre").max(60),
    weekdays: z.array(z.coerce.number().int().min(0).max(6)).min(1, "Elige al menos un día"),
    startTime: hhmm,
    endTime: hhmm,
    startsOn: z.iso.date(),
    endsOn: z.iso.date().optional().or(z.literal("").transform(() => undefined)),
  })
  .refine((v) => v.startTime < v.endTime, { message: "La hora de fin debe ser después del inicio", path: ["endTime"] });

export const WEEKDAYS = [
  { n: 1, short: "Lun" },
  { n: 2, short: "Mar" },
  { n: 3, short: "Mié" },
  { n: 4, short: "Jue" },
  { n: 5, short: "Vie" },
  { n: 6, short: "Sáb" },
  { n: 0, short: "Dom" },
];
