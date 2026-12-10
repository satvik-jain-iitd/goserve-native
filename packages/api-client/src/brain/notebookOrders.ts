// F1-S14: a day's orders for the notebook, with no personal column. The column list is fixed here, so a name, phone,
// address, drop point or note is never even asked for. Web columns: 0001_schema.sql:19-32, kitchens.synthetic 0028:5 (d7bd1305).
import type { SupabaseClient } from "@supabase/supabase-js";
import type { IsoTime } from "@goserve/brain";
import { getClient } from "../live";

export const NOTEBOOK_ORDER_COLS = "id, kitchen_id, status, created_at, promised_at, total_paise, items";
export type NotebookOrderHead = { orderId: string; kitchenId: string; status: string; placedAt: IsoTime; promisedAt: IsoTime | null; itemCount: number; billPaise: number; synthetic: boolean };

type Row = { id: string; kitchen_id: string; status: string; created_at: IsoTime; promised_at: IsoTime | null; total_paise: number; items: { qty?: number }[] | null };

export async function readNotebookOrders(from: IsoTime, to: IsoTime, c: Pick<SupabaseClient, "from"> = getClient()): Promise<NotebookOrderHead[] | null> {
  try {
    const [o, k] = await Promise.all([
      c.from("orders").select(NOTEBOOK_ORDER_COLS).gte("created_at", from).lt("created_at", to).order("created_at", { ascending: true }),
      c.from("kitchens").select("id, synthetic"),
    ]);
    if (o.error || k.error || !Array.isArray(o.data) || !Array.isArray(k.data)) return null;
    const fake = new Set((k.data as { id: string; synthetic: boolean | null }[]).filter((x) => x.synthetic).map((x) => x.id));
    return (o.data as unknown as Row[]).map((r) => ({
      orderId: r.id, kitchenId: r.kitchen_id, status: r.status, placedAt: r.created_at, promisedAt: r.promised_at ?? null,
      itemCount: (r.items ?? []).reduce((n, i) => n + (Number(i?.qty) || 0), 0), billPaise: r.total_paise, synthetic: fake.has(r.kitchen_id),
    }));
  } catch {
    return null;
  }
}
