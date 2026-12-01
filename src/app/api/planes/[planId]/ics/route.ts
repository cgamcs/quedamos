import { getSession } from "@/features/auth";
import { buildIcs, getPlanForMember } from "@/features/plans";
import { env } from "@/shared/lib/env";

export async function GET(_: Request, { params }: { params: Promise<{ planId: string }> }) {
  const session = await getSession();
  if (!session) return new Response("Unauthorized", { status: 401 });
  const { planId } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(planId)) return new Response("Not found", { status: 404 });
  const found = await getPlanForMember(planId, session.user.id);
  const p = found?.plan;
  if (!p || p.status !== "decided" || !p.chosenStartsAt || !p.chosenEndsAt) return new Response("Not found", { status: 404 });
  const body = buildIcs({ id: p.id, title: p.title, description: p.description, location: p.location, startsAt: p.chosenStartsAt, endsAt: p.chosenEndsAt, url: `${env.appUrl}/planes/${p.id}` });
  return new Response(body, {
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": `attachment; filename="quedamos-${p.id.slice(0, 8)}.ics"` },
  });
}
