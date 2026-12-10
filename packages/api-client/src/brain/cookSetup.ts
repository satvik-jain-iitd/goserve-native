// 5-S15: read the cook set-up of one kitchen in one call: its cook cards, its pot limit and its recipe lines.
// Each part is null when its read failed (a missing table, the network). Null is never an empty list.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { CookCard, RecipeLine } from "@goserve/brain";
import { getClient } from "../live";

export type CookSetup = { cards: CookCard[] | null; limit: { batchesAtOnce: number | null } | null; recipes: RecipeLine[] | null };

export const COOK_CARD_COLS = "menu_item_id, mode, portions_per_batch, smallest_batch, cook_min, hold_min, menu_items(name)";
const RECIPE_LINE_COLS = "menu_item_id, makes_portions, item, amount, unit";

type Db = Pick<SupabaseClient, "from">;
type Row = Record<string, unknown>;

async function rowsOf(c: Db, table: string, cols: string, kitchenId: string): Promise<Row[] | null> {
  try {
    const { data, error } = await c.from(table).select(cols).eq("kitchen_id", kitchenId);
    return error || !Array.isArray(data) ? null : (data as unknown as Row[]);
  } catch { return null; }
}

const num = (v: unknown): number | null => (v === null || v === undefined ? null : Number(v));

const cookCardOf = (r: Row): CookCard => ({
  dishId: String(r.menu_item_id),
  dishName: String((r.menu_items as { name?: string } | null)?.name ?? ""),
  mode: r.mode === "batch" ? "batch" : "to_order",
  portionsPerBatch: num(r.portions_per_batch),
  smallestBatch: num(r.smallest_batch),
  cookMin: num(r.cook_min),
  holdMin: num(r.hold_min),
});

const recipeLineOf = (r: Row): RecipeLine => ({
  dishId: String(r.menu_item_id), makesPortions: Number(r.makes_portions), item: String(r.item), amount: Number(r.amount), unit: String(r.unit),
});

/** Never throws. No limit row for the kitchen gives { batchesAtOnce: null }: not set. */
export async function readCookSetup(kitchenId: string, c: Db = getClient()): Promise<CookSetup> {
  const [cards, limits, recipes] = await Promise.all([
    rowsOf(c, "dish_cook_cards", COOK_CARD_COLS, kitchenId),
    rowsOf(c, "kitchen_cook_limits", "batches_at_once", kitchenId),
    rowsOf(c, "dish_recipe_lines", RECIPE_LINE_COLS, kitchenId),
  ]);
  return {
    cards: cards && cards.map(cookCardOf),
    limit: limits && { batchesAtOnce: num(limits[0]?.batches_at_once) },
    recipes: recipes && recipes.map(recipeLineOf),
  };
}
