// A1-S14: one call turns a server refusal into a lost-demand line (A1-S02 sorts the code, A1-S12 saves it).
// A refusal the customer can still fix (price_changed and the like) is not noted. Never throws: true or null.
// A sold_out refusal does not name the dish (web orders/index.ts:70, quote.ts:62), so the whole bag is kept.
import type { SupabaseClient } from "@supabase/supabase-js";
import { lostDemandKindOf, type LostDemandStage } from "@goserve/brain";
import { saveLostDemand } from "./lostDemandSave";

// ponytail: the once set lives as long as the app; a new day after a restart may note the same look again, which A1-S03 merges.
const noted = new Set<string>();

export async function noteLostDemand(
  x: { code: string; stage: LostDemandStage; items: readonly { menuItemId: string; quantity: number }[]; kitchenId: string | null; pin: string | null; once?: string },
  c?: Pick<SupabaseClient, "rpc">,
): Promise<true | null> {
  const kind = lostDemandKindOf(x.code);
  if (kind === null) return null;
  if (x.once !== undefined) {
    if (noted.has(x.once)) return null;
    noted.add(x.once);
  }
  const pin = x.pin !== null && /^[0-9]{6}$/.test(x.pin) ? x.pin : null;
  return saveLostDemand({ kind, stage: x.stage, kitchenId: x.kitchenId, dishes: x.items.map((i) => ({ id: i.menuItemId, qty: i.quantity })), pin }, c);
}
