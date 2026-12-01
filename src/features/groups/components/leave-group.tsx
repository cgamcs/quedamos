"use client";
import { Button } from "@/shared/ui/button";
import { leaveGroup } from "../server/actions";

export function LeaveGroupButton({ groupId }: { groupId: string }) {
  return (
    <form
      action={leaveGroup.bind(null, groupId)}
      onSubmit={(e) => {
        if (!confirm("¿Salir del grupo? Dejarás de ver sus planes.")) e.preventDefault();
      }}
    >
      <Button type="submit" variant="danger">
        Salir del grupo
      </Button>
    </form>
  );
}
