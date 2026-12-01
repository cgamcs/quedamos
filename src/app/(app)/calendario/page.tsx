import type { Metadata } from "next";
import { requireUser } from "@/features/auth";
import { BusyBlockForm, BusyBlockList, googleCalendarAccount, GoogleConnect, listBusyBlocks } from "@/features/calendar";
import { dayInZone } from "@/shared/lib/dates";
import { env } from "@/shared/lib/env";
import { Card } from "@/shared/ui/card";
import { Empty } from "@/shared/ui/empty";
import { PageHeader } from "@/shared/ui/page-header";

export const metadata: Metadata = { title: "Calendario" };

export default async function CalendarPage() {
  const me = await requireUser();
  const [blocks, google] = await Promise.all([listBusyBlocks(me.id), googleCalendarAccount(me.id)]);
  return (
    <>
      <PageHeader title="Tu calendario">
        <p className="max-w-2xl text-ink-2">Lo que pongas aquí prellena tu disponibilidad en todos los planes. Nadie ve tus eventos: solo si estás libre u ocupado.</p>
      </PageHeader>
      <div className="flex flex-wrap items-start gap-6">
        <div className="flex min-w-0 flex-[999_1_480px] flex-col gap-6">
          <Card className="flex flex-col gap-3">
            <h2 className="font-semibold">Google Calendar</h2>
            <p className="text-sm text-ink-2">
              {google ? "Conectado. Se lee tu disponibilidad cuando abres un plan (se guarda 15 minutos)." : "Conéctalo para no copiar a mano lo que ya tienes en tu calendario."}
            </p>
            <GoogleConnect enabled={env.googleEnabled} connected={Boolean(google)} />
          </Card>
          <Card className="flex flex-col gap-2">
            <h2 className="font-semibold">Bloques que se repiten</h2>
            {blocks.length ? <BusyBlockList blocks={blocks} /> : <Empty title="Sin bloques">Agrega tu horario de trabajo o de clases.</Empty>}
          </Card>
        </div>
        <Card className="flex min-w-0 flex-[1_1_320px] flex-col gap-4">
          <h2 className="font-semibold">Agregar bloque ocupado</h2>
          <BusyBlockForm today={dayInZone(new Date(), me.timezone)} />
        </Card>
      </div>
    </>
  );
}
