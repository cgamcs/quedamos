import "server-only";
import { streamSnapshot } from "./queries";

const TICK_MS = 3000;
// Close before the platform's max duration (Vercel Hobby: 300 s); EventSource reconnects by itself.
const LIFETIME_MS = 270_000;

export function inboxStream(userId: string, signal: AbortSignal) {
  const encoder = new TextEncoder();
  let last = "";
  let timer: ReturnType<typeof setTimeout> | undefined;

  return new ReadableStream<Uint8Array>({
    async start(controller) {
      const started = Date.now();
      const send = (event: string, data: unknown) =>
        controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
      const close = () => {
        if (timer) clearTimeout(timer);
        try {
          controller.close();
        } catch {}
      };
      signal.addEventListener("abort", close);
      controller.enqueue(encoder.encode("retry: 3000\n\n"));

      const tick = async () => {
        if (signal.aborted) return;
        if (Date.now() - started > LIFETIME_MS) return close();
        try {
          const snap = await streamSnapshot(userId);
          const key = JSON.stringify(snap);
          if (key !== last) {
            last = key;
            send("snapshot", snap);
          } else {
            controller.enqueue(encoder.encode(": ping\n\n"));
          }
        } catch (error) {
          console.error("[stream]", error);
        }
        timer = setTimeout(tick, TICK_MS);
      };
      await tick();
    },
    cancel() {
      if (timer) clearTimeout(timer);
    },
  });
}
