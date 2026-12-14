// The live reads behind the kitchen's AI parts (wiring brief, pilot step 2). Each one gives the part's prop, or undefined:
// a build that is not live reads nothing, and a failed read (null or a throw) leaves the prop out, so the screen draws
// what it draws today. Nothing here blocks a tap or an order.
import {
  AUTOPILOT_PARAMS as P, FORECAST_PARAMS, addDays, buyList, forecastDemandOf, forecastMedian, forecastOpenSlots, forecastOrderCounts, slotKeyOf, slotOf, slotsOfDay,
  type ForecastOrderIn, istDayOf, purchaseCheck, stockOnHand, vendorPick, type IsoTime, type IstDay, type WasteDay, type WasteLine,
} from "@goserve/brain";
import { apiClient, liveBrain, liveStaff } from "@goserve/api-client";
import { buyListRows, type BuyListPartRow } from "./BuyListPart";
import { cookPlanRowsOf, type CookPlanRow } from "./cookPlanRows";
import { forecastRowsOf, type ForecastRow } from "./ForecastStrip";

/** Not live: undefined, and the read is never called. A null answer or a throw: undefined. */
export async function liveProp<T>(live: boolean, read: () => Promise<T | null | undefined>): Promise<T | undefined> {
  if (!live) return undefined;
  try { return (await read()) ?? undefined; } catch { return undefined; }
}

// ---- W1 (1-S20): tomorrow's busy hours ----
type KitchenHoursRow = { opens_at: string | null; closes_at: string | null };
export type ForecastReads = {
  orders: (kitchenId: string, since: string) => Promise<ForecastOrderIn[] | null>;
  hours: (kitchenId: string) => Promise<KitchenHoursRow | null>;
};
const FORECAST_READS: ForecastReads = {
  orders: (k, since) => liveBrain.readForecastOrders(k, since),
  hours: async (k) => { const r = await liveStaff.kitchenRow(k); return r.open === null ? null : r; },   // open null: the row could not be read
};
const HHMM = /^([01]\d|2[0-3]):[0-5]\d/;

/** The open span of each past day from the kitchen's hours; a close at or before the open runs past midnight. null: no usable hours. */
function openSpans(h: KitchenHoursRow, days: readonly string[]): { from: string; to: string }[] | null {
  const o = h.opens_at?.slice(0, 5) ?? "", c = h.closes_at?.slice(0, 5) ?? "";
  if (!HHMM.test(o) || !HHMM.test(c)) return null;
  return days.map((d) => ({ from: `${d}T${o}:00+05:30`, to: `${c > o ? d : addDays(d, 1)}T${c}:00+05:30` }));
}

/** Tomorrow's per-hour guess (forecastMedian, 1-S07) from the last four same weekdays' orders. No hour with a guess (a new
 *  kitchen) or no answer leaves the strip out: an always-empty "No forecast yet." tells the cook nothing (QA, rule 14). */
// ponytail: no kitchen hours (opens_at or closes_at null) counts every hour that had an order as open, so a quiet open hour
// is missing, not 0. No special days for the pilot (skipDays empty); add forecastSpecialDays (1-S08) when the pilot asks.
export function forecastPartRows(live: boolean, kitchenId: string, now: IsoTime, reads: ForecastReads = FORECAST_READS): Promise<ForecastRow[] | undefined> {
  return liveProp(live, async () => {
    const tomorrow = addDays(istDayOf(now), 1), W = FORECAST_PARAMS.weeksBack * 7;
    const days = Array.from({ length: W }, (_, i) => addDays(tomorrow, i - W));   // the 28 days before tomorrow, oldest first
    const [orders, hours] = await Promise.all([reads.orders(kitchenId, slotOf(`${days[0]}T00`).from), reads.hours(kitchenId)]);
    if (!orders || !hours) return null;
    const spans = openSpans(hours, days);
    const open = spans ? days.flatMap((d) => forecastOpenSlots(spans, d)) : [...new Set(orders.map((o) => slotKeyOf(o.placedAt)))];
    const past = forecastOrderCounts(orders, kitchenId, open).counts.map((c) => forecastDemandOf(c, null));
    const guesses = slotsOfDay(tomorrow).map(({ key }) => ({
      slot: key, chose: forecastMedian({ now, kitchenId, slot: key, of: "orders", past }, FORECAST_PARAMS).chose,
    }));
    // A row that says "about 0 · 0 to 0" tells the cook nothing (QA, rule 14): drop the hours whose high end shows 0.
    const rows = forecastRowsOf(guesses.filter(({ chose }) => !("hi" in chose) || Math.floor(chose.hi + 0.5) > 0));
    return rows.length ? rows : null;
  });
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
    // B1: past buys win; an item never bought here falls back to its usual vendor, not "No vendor yet".
    return buyListRows(chose, Object.fromEntries(items.map((it) => [it.item, { vendor: vendorPick(book.buys, it.item, now, P).vendor ?? it.usualVendor ?? null }])));
  });
}

// ---- W3 (5-S27): today's cook plan ----
/** The plan kept for today (todayCookPlan, 5-S17) as rows. No plan or no answer leaves the part out: an always-empty line tells the cook nothing (QA, rule 14). */
export function cookPlanPartRows(live: boolean, kitchenId: string, now: IsoTime, read: typeof liveBrain.todayCookPlan = liveBrain.todayCookPlan): Promise<CookPlanRow[] | undefined> {
  return liveProp(live, async () => {
    const r = await read(kitchenId, now);
    return r.plan ? cookPlanRowsOf(r.plan) : null;
  });
}

// ---- W4 (6-S23, 6-S24): the count of the day ----
/** Today's count lines (6-S16) for the count row; no table or no answer leaves the row out. */
export function countLastLines(live: boolean, kitchenId: string, now: IsoTime, read: typeof liveBrain.readWasteCounts = liveBrain.readWasteCounts): Promise<WasteLine[] | undefined> {
  const day = istDayOf(now);
  return liveProp(live, () => read(kitchenId, day, day));
}

export type CountSheetFacts = { day: IstDay; dishes: { id: string; name: string }[]; sold: Record<string, number>; carried: Record<string, number> };
type CountReads = { menu: () => Promise<{ id: string; name: string }[]>; day: (kitchenId: string, day: IstDay) => Promise<WasteDay | null> };
const COUNT_READS: CountReads = { menu: () => apiClient.getMenu(), day: (k, d) => liveBrain.readWasteDay(k, d) };

/** What the count sheet opens with: the kitchen's dishes, today's sold plates and what was kept from before (6-S29's day read).
 *  A failed read gives an empty part, so the sheet still opens: a tap is never lost. */
// ponytail: with no day read, carried is 0, so a dish with kept plates may show a problem until the read comes back.
export async function countSheetFacts(kitchenId: string, now: IsoTime, reads: CountReads = COUNT_READS): Promise<CountSheetFacts> {
  const day = istDayOf(now);
  const [menu, ledger] = await Promise.all([reads.menu().catch(() => []), reads.day(kitchenId, day).catch(() => null)]);
  const rows = ledger?.rows ?? [];
  return {
    day, dishes: menu.map((d) => ({ id: d.id, name: d.name })),
    sold: Object.fromEntries(rows.map((r) => [r.dishId, r.sold])), carried: Object.fromEntries(rows.map((r) => [r.dishId, r.carriedIn])),
  };
}

/** Saves each line (6-S17, insert only). The count saved, or null when any line failed: the sheet says "Could not save. Try again." */
export async function saveCountLines(lines: WasteLine[], carried: Record<string, number>, save: typeof liveBrain.saveWasteCount = liveBrain.saveWasteCount): Promise<number | null> {
  try {
    for (const l of lines) if ((await save(l, carried[l.dishId] ?? 0)) !== true) return null;
    return lines.length;
  } catch {
    return null;
  }
}
