import type { Metadata } from "next";
import { requireUser } from "@/features/auth";
import { BusyBlockForm, BusyBlockList, buildWeek, googleCalendarAccount, GoogleConnect, listBusyBlocks, WeekView } from "@/features/calendar";
import { listDecidedPlansForUser } from "@/features/plans";
import { addDays, dayInZone, mondayOf, zonedToUtc } from "@/shared/lib/dates";
import { env } from "@/shared/lib/env";
import { Card } from "@/shared/ui/card";
import { Empty } from "@/shared/ui/empty";
import { PageHeader } from "@/shared/ui/page-header";

export const metadata: Metadata = { title: "Calendario" };

export default async function CalendarPage({ searchParams }: { searchParams: Promise<{ semana?: string; google?: string }> }) {
  const me = await requireUser();
  const sp = await searchParams;
  const today = dayInZone(new Date(), me.timezone);
  const monday = mondayOf(sp.semana && /^\d{4}-\d{2}-\d{2}$/.test(sp.semana) ? sp.semana : today);

  const plans = await listDecidedPlansForUser(me.id, zonedToUtc(monday, "00:00", me.timezone), zonedToUtc(addDays(monday, 7), "00:00", me.timezone));
  const [week, blocks, google] = await Promise.all([
    buildWeek(
      me.id,
      me.timezone,
      monday,
      plans.filter((p) => p.startsAt && p.endsAt).map((p) => ({ id: p.id, title: p.title, startsAt: p.startsAt!, endsAt: p.endsAt!, href: `/planes/${p.id}` })),
      // Just (re)connected: read Google again instead of the 15-minute cache.
      { force: sp.google === "ok" },
    ),
    listBusyBlocks(me.id),
    googleCalendarAccount(me.id),
  ]);

  return (
    <>
      <PageHeader title="Tu calendario">
        <p className="max-w-2xl text-ink-2">Tu semana con lo ocupado en Google Calendar, tus bloques y los planes confirmados. Esto prellena tu disponibilidad; tus amigos solo ven si estás libre u ocupado.</p>
      </PageHeader>
      <Card>
        <WeekView week={week} />
      </Card>
      <div className="flex flex-wrap items-start gap-6">
        <div className="flex min-w-0 flex-[999_1_480px] flex-col gap-6">
          <Card className="flex flex-col gap-3">
            <h2 className="font-semibold">Google Calendar</h2>
            <p className="text-sm text-ink-2">
              {google ? "Conectado. Se lee si estás libre u ocupado en todos tus calendarios, sin títulos ni detalles. Se actualiza cada 15 minutos." : "Conéctalo para no copiar a mano lo que ya tienes en tu calendario."}
            </p>
            <GoogleConnect enabled={env.googleEnabled} connected={Boolean(google)} allCalendars={Boolean(google?.canListCalendars)} />
          </Card>
          <Card className="flex flex-col gap-2">
            <h2 className="font-semibold">Bloques que se repiten</h2>
            {blocks.length ? <BusyBlockList blocks={blocks} /> : <Empty title="Sin bloques">Agrega tu horario de trabajo o de clases.</Empty>}
          </Card>
        </div>
        <Card className="flex min-w-0 flex-[1_1_320px] flex-col gap-4">
          <h2 className="font-semibold">Agregar bloque ocupado</h2>
          <BusyBlockForm today={today} />
        </Card>
      </div>
    </>
  );
}
