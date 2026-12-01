import { Avatar } from "@/shared/ui/avatar";

const roleLabel = { owner: "Dueño", admin: "Admin", member: "Miembro" } as const;

export function MemberList({ members }: { members: Array<{ id: string; name: string; role: "owner" | "admin" | "member" }> }) {
  return (
    <ul className="flex flex-col">
      {members.map((m) => (
        <li key={m.id} className="flex items-center gap-3 border-b border-line py-2.5 last:border-b-0">
          <Avatar id={m.id} name={m.name} />
          <span className="flex-1 truncate">{m.name}</span>
          <span className="text-xs text-ink-2">{roleLabel[m.role]}</span>
        </li>
      ))}
    </ul>
  );
}
