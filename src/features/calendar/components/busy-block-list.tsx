import { Button } from "@/shared/ui/button";
import { deleteBusyBlock } from "../server/actions";
import { WEEKDAYS } from "../validators";

type Block = { id: string; title: string; weekdays: number[]; startTime: string; endTime: string; endsOn: string | null };

export function BusyBlockList({ blocks }: { blocks: Block[] }) {
  return (
    <ul className="flex flex-col">
      {blocks.map((b) => (
        <li key={b.id} className="flex items-center gap-3 border-b border-line py-3 last:border-b-0">
          <div className="flex flex-1 flex-col">
            <span className="font-medium">{b.title}</span>
            <span className="text-sm text-ink-2">
              {WEEKDAYS.filter((d) => b.weekdays.includes(d.n))
                .map((d) => d.short)
                .join(", ")}{" "}
              · {b.startTime.slice(0, 5)}–{b.endTime.slice(0, 5)}
              {b.endsOn ? ` · hasta ${b.endsOn}` : ""}
            </span>
          </div>
          <form action={deleteBusyBlock.bind(null, b.id)}>
            <Button type="submit" variant="ghost" aria-label={`Borrar ${b.title}`}>
              Borrar
            </Button>
          </form>
        </li>
      ))}
    </ul>
  );
}
