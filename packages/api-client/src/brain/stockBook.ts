// 10-S17: a kitchen's stock counts and buys since a day, as checked lines for the buy list.
// Tables: docs/ai-plan/sql/10/001_vendors_purchases_counts.sql. Any failed read is null (architecture 3.2); never throws.
import type { SupabaseClient } from "@supabase/supabase-js";
import { purchaseCheck, stockCountCheck, type IstDay, type Purchase, type StockCount } from "@goserve/brain";
import { getClient } from "../live";

export const STOCK_COUNT_COLS = "kitchen_id, item, amount, unit, counted_at";
export const PURCHASE_COLS = "kitchen_id, item, amount, unit, paid_paise, bought_at, kitchen_vendors(name)";
export type StockBook = { counts: StockCount[]; buys: Purchase[]; problems: string[] };

type Row = Record<string, unknown>;

export async function readStockBook(kitchenId: string, since: IstDay, c: Pick<SupabaseClient, "from"> = getClient()): Promise<StockBook | null> {
  try {
    const at = `${since}T00:00:00+05:30`;
    const s = await c.from("kitchen_stock_counts").select(STOCK_COUNT_COLS).eq("kitchen_id", kitchenId).gte("counted_at", at);
    if (s.error || !Array.isArray(s.data)) return null;
    const p = await c.from("kitchen_purchases").select(PURCHASE_COLS).eq("kitchen_id", kitchenId).gte("bought_at", at);
    if (p.error || !Array.isArray(p.data)) return null;
    const book: StockBook = { counts: [], buys: [], problems: [] };
    for (const r of s.data as Row[]) {
      const line: StockCount = { kitchenId: String(r.kitchen_id), item: String(r.item), amount: Number(r.amount), unit: String(r.unit), countedAt: String(r.counted_at) };
      const ok = stockCountCheck(line);
      if ("error" in ok) book.problems.push(`count ${line.item}: ${ok.error}`);
      else book.counts.push(line);
    }
    for (const r of p.data as Row[]) {
      const line: Purchase = {
        kitchenId: String(r.kitchen_id), vendor: String((r.kitchen_vendors as { name?: unknown } | null)?.name ?? ""), item: String(r.item),
        amount: Number(r.amount), unit: String(r.unit), paidPaise: Number(r.paid_paise), boughtAt: String(r.bought_at),
      };
      const ok = purchaseCheck(line);
      if ("error" in ok) book.problems.push(`buy ${line.item}: ${ok.error}`);
      else book.buys.push(line);
    }
    return book;
  } catch {
    return null;
  }
}
