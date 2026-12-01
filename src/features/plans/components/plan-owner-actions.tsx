import { Button } from "@/shared/ui/button";
import { cancelPlan, reopenPlan } from "../server/actions";

export function PlanOwnerActions({ planId, status }: { planId: string; status: "open" | "decided" | "cancelled" }) {
  return (
    <div className="flex flex-wrap gap-2">
      {status !== "open" ? (
        <form action={reopenPlan.bind(null, planId)}>
          <Button type="submit" variant="secondary">
            Reabrir votación
          </Button>
        </form>
      ) : null}
      {status !== "cancelled" ? (
        <form action={cancelPlan.bind(null, planId)}>
          <Button type="submit" variant="danger">
            Cancelar plan
          </Button>
        </form>
      ) : null}
    </div>
  );
}
