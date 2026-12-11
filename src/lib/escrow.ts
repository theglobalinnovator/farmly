// src/lib/escrow.ts  (used by both the browser and the server)
// Escrow rules in one place: money is "held" from checkout until the admin confirms delivery,
// then it's "released" and counts as the seller's income.
import type { OrderTrack } from "@/app/context/AppContext";

export type EscrowStatus = "held" | "released";

/** Orders from before escrow existed have no escrowStatus: delivered ones count as released. */
export const escrowOf = (o: OrderTrack): EscrowStatus =>
  o.escrowStatus ?? (o.status === "Delivered" || o.status === "Verified" ? "released" : "held");

export function escrowTotals(orders: OrderTrack[]) {
  let held = 0;
  let released = 0;
  let heldCount = 0;
  for (const o of orders) {
    const amount = Number(o.amount) || 0;
    if (escrowOf(o) === "released") released += amount;
    else {
      held += amount;
      heldCount += 1;
    }
  }
  return { held, released, heldCount };
}