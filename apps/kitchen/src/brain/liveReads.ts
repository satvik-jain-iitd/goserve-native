// The live reads behind the kitchen's AI parts (wiring brief, pilot step 2). Each one gives the part's prop, or undefined:
// a build that is not live reads nothing, and a failed read (null or a throw) leaves the prop out, so the screen draws
// what it draws today. Nothing here blocks a tap or an order.
import {
  AUTOPILOT_PARAMS as P, addDays, buyList, istDayOf, purchaseCheck, stockOnHand, vendorPick, type IsoTime,
} from "@goserve/brain";
import { liveBrain } from "@goserve/api-client";
import { buyListRows, type BuyListPartRow } from "./BuyListPart";
import { cookPlanRowsOf, type CookPlanRow } from "./cookPlanRows";

/** Not live: undefined, and the read is never called. A null answer or a throw: undefined. */
export async function liveProp<T>(live: boolean, read: () => Promise<T | null | undefined>): Promise<T | undefined> {
  if (!live) return undefined;
  try { return (await read()) ?? undefined; } catch { return undefined; }
}

// ---- W2 (10-S18): tomorrow's buy list ----
export type BuyListReads = {
  items: (kitchenId: string) => Promise<liveBrain.KitchenItemCard[] | null>;
  book: (kitchenId: string, since: string) => Promise<liveBrain.StockBook | null>;
};
const BUY_LIST_READS: BuyListReads = { items: (k) => liveBrain.readKitchenItems(k), book: (k, since) => liveBrain.readStockBook(k, since) };

/** The item cards and the stock book of the last vendor window, through the buy list rule (10-S06) and the vendor pick (10-S07). */
// ponytail: no dish plan read yet, so plannedPerDay is null (the rule buys by the past days' buys) and the use since the count is 0.
// Upgrade: pass the ingredient sheet's use (10-S20) when its read ships.
export function buyListPartRows(live: boolean, kitchenId: string, now: IsoTime, reads: BuyListReads = BUY_LIST_READS): Promise<BuyListPartRow[] | undefined> {
  return liveProp(live, async () => {
    const today = istDayOf(now);
    const [items, book] = await Promise.all([reads.items(kitchenId), reads.book(kitchenId, addDays(today, -Math.max(P.vendorWindowDays, P.historyDays)))]);
    if (!items || !book) return null;
    const past = Array.from({ length: P.historyDays }, (_, i) => addDays(today, i - P.historyDays));
    const bought = book.buys.flatMap((b) => { const c = purchaseCheck(b); return "error" in c ? [] : [c]; });
    const seen = items.map((it) => ({
      item: it.item, baseUnit: it.baseUnit, packBase: it.packBase, plannedPerDay: null,
      onHand: stockOnHand({ now, item: it.item, counts: book.counts, buys: book.buys, usedSinceCount: 0 }, P),
      pastDailyBuys: past.map((d) => bought.filter((b) => b.item === it.item && b.baseUnit === it.baseUnit && istDayOf(b.boughtAt) === d).reduce((n, b) => n + b.base, 0)),
    }));
    const chose = buyList({ now, kitchenId, day: addDays(today, 1), items: seen }, P).chose;
    return buyListRows(chose, Object.fromEntries(items.map((it) => [it.item, vendorPick(book.buys, it.item, now, P)])));
  });
}

// ---- W3 (5-S27): today's cook plan ----
/** The plan kept for today (todayCookPlan, 5-S17) as rows; no plan is the one empty row; no answer leaves the part out. */
export function cookPlanPartRows(live: boolean, kitchenId: string, now: IsoTime, read: typeof liveBrain.todayCookPlan = liveBrain.todayCookPlan): Promise<CookPlanRow[] | undefined> {
  return liveProp(live, async () => {
    const r = await read(kitchenId, now);
    return r.reason === "no_answer" ? null : cookPlanRowsOf(r.plan);
  });
}
