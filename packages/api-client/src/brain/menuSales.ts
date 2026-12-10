// 11-S09: the dishes sold in a window, with the price each customer paid, and no person.
// Only five columns of orders are asked for, so a name, phone, address, drop point or note is never read.
// Items are the native OrderLine shape (liveOrders.ts): { menu_item_id, qty, price_paise }.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { IsoTime } from "@goserve/brain";
import { getClient } from "../live";

// The same shape as MenuSaleLine in packages/brain/src/menuWindow.ts (11-S02). Swap for
// `import type { MenuSaleLine } from "@goserve/brain"` once that file is on the brain index.
type MenuSaleLine = { kitchenId: string; placedAt: IsoTime; dishId: string; plates: number; pricePaise: number };
type Row = { id: string; kitchen_id: string; created_at: IsoTime; status: string; items: { menu_item_id?: string; qty?: number; price_paise?: number }[] | null };

export async function readMenuSales(q: { from: IsoTime; to: IsoTime; kitchenId?: string }, c: Pick<SupabaseClient, "from"> = getClient()): Promise<MenuSaleLine[] | null> {
  try {
    let ask = c.from("orders").select("id, kitchen_id, created_at, status, items").eq("status", "delivered").gte("created_at", q.from).lt("created_at", q.to);
    if (q.kitchenId) ask = ask.eq("kitchen_id", q.kitchenId);
    const { data, error } = await ask;
    if (error || !Array.isArray(data)) return null;
    return (data as unknown as Row[]).filter((r) => r.status === "delivered").flatMap((r) =>
      (Array.isArray(r.items) ? r.items : []).map((i) => ({
        kitchenId: r.kitchen_id, placedAt: r.created_at, dishId: String(i?.menu_item_id ?? ""), plates: Number(i?.qty) || 0, pricePaise: Number(i?.price_paise) || 0,
      })));
  } catch {
    return null;
  }
}
