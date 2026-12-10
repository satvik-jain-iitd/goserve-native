// F1-S15: one call gives the notebook rows of a window: the orders (S14), their step times (S22) and shown times (S13),
// built into clean rows by orderRow (F1-S08). No shown-time table yet: the rows still come, with no shown minutes.
import type { SupabaseClient } from "@supabase/supabase-js";
import { orderRow, shownSummary, type IsoTime, type OrderRow } from "@goserve/brain";
import { getClient } from "../live";
import { readNotebookOrders } from "./notebookOrders";
import { readOrderStages } from "./orderStages";
import { readShownTimes } from "./shownTimes";

export async function readNotebook(q: { from: IsoTime; to: IsoTime; withSynthetic?: boolean }, c: Pick<SupabaseClient, "from"> = getClient()): Promise<OrderRow[] | null> {
  const all = await readNotebookOrders(q.from, q.to, c);
  if (!all) return null;
  const orders = q.withSynthetic ? all : all.filter((o) => !o.synthetic);
  const ids = orders.map((o) => o.orderId);
  const [stages, shown] = await Promise.all([readOrderStages(ids, c), readShownTimes(ids, c)]);
  if (!stages) return null;
  return orders.map((o) => orderRow({
    orderId: o.orderId, kitchenId: o.kitchenId, status: o.status, synthetic: o.synthetic, promisedAt: o.promisedAt,
    itemCount: o.itemCount, billPaise: o.billPaise,
    times: { placed: o.placedAt, ...stages[o.orderId] },
    shown: shown ? shownSummary(shown, o.orderId) : null,
  }));
}
