// 5-S16: save a dish's cook card. Null when saved, else one line (the adminSave pattern of liveStaff.ts).
import type { SupabaseClient } from "@supabase/supabase-js";
import { checkCookCard, type CookCard } from "@goserve/brain";
import { getClient } from "../live";

export const COOK_CARD_NOT_SET_UP = "Cook cards are not set up on the server yet.";

/** The card is checked first; a bad card sends nothing. Never throws. */
export async function saveCookCard(kitchenId: string, card: CookCard, c: Pick<SupabaseClient, "from"> = getClient()): Promise<string | null> {
  const problems = checkCookCard(card);
  if (problems.length) return problems.join(". ");
  try {
    const { error } = await c.from("dish_cook_cards").upsert({
      menu_item_id: card.dishId, kitchen_id: kitchenId, mode: card.mode, portions_per_batch: card.portionsPerBatch,
      smallest_batch: card.smallestBatch, cook_min: card.cookMin, hold_min: card.holdMin,
    }, { onConflict: "menu_item_id" });
    if (!error) return null;
    return (error as { code?: string }).code === "PGRST205" ? COOK_CARD_NOT_SET_UP : "Could not save. Try again.";
  } catch { return "Could not save. Try again."; }
}
