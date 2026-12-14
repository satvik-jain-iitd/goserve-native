// 10-S24: a kitchen's item cards (pack size, unit, lead days) in base units, for the buy list.
// Table: docs/ai-plan/sql/10/003_kitchen_items.sql. A failed read is null; a row with a bad unit is left out.
import type { SupabaseClient } from "@supabase/supabase-js";
import { stockBaseOf, stockItemKey, type StockBaseUnit } from "@goserve/brain";
import { getClient } from "../live";

// B1: kitchen_vendors(name) is the usual vendor, through the usual_vendor_id key (003_kitchen_items.sql:30).
export const KITCHEN_ITEM_COLS = "item, unit, pack_amount, lead_days, kitchen_vendors(name)";
export type KitchenItemCard = { item: string; baseUnit: StockBaseUnit; packBase: number; leadDays: number; usualVendor?: string };

type Row = { item: string; unit: string; pack_amount: number; lead_days: number; kitchen_vendors?: { name?: unknown } | null };

export async function readKitchenItems(kitchenId: string, c: Pick<SupabaseClient, "from"> = getClient()): Promise<KitchenItemCard[] | null> {
  try {
    const r = await c.from("kitchen_items").select(KITCHEN_ITEM_COLS).eq("kitchen_id", kitchenId);
    if (r.error || !Array.isArray(r.data)) return null;
    return (r.data as unknown as Row[]).flatMap((x) => {
      const b = stockBaseOf(Number(x.pack_amount), x.unit);
      const usual = typeof x.kitchen_vendors?.name === "string" && x.kitchen_vendors.name.trim() ? { usualVendor: x.kitchen_vendors.name.trim() } : {};
      return b ? [{ item: stockItemKey(x.item), baseUnit: b.baseUnit, packBase: b.base, leadDays: Number(x.lead_days), ...usual }] : [];
    });
  } catch {
    return null;
  }
}
