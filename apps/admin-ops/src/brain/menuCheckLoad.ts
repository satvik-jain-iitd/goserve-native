// 11-S28: one call that reads the sales, costs, ratings and price changes and gives the rows of the menu check.
// ponytail: one change read per dish; fine for 15 dishes, one batch read when a kitchen has many more.
import {
  lostDemandWindows, menuCheck, menuDaySlotsOf, menuPriceCheck, menuPriceSidesOf, menuPriceSpansOf, MENU_PARAMS,
  type ChangeLine, type ChangeThing, type DishCost, type IsoTime, type MenuCheckRow, type MenuParams, type MenuPriceVerdict,
  type MenuRatingRow, type MenuSaleLine,
} from "@goserve/brain";

/** The four reads, the shape of readMenuSales, readMenuRatings, readDishCosts and readStateChanges (api-client). */
export type MenuCheckReaders = {
  sales: (q: { from: IsoTime; to: IsoTime; kitchenId?: string }) => Promise<MenuSaleLine[] | null>;
  ratings: (q: { kitchenId: string; from: IsoTime; to: IsoTime }) => Promise<MenuRatingRow[] | null>;
  costs: () => Promise<DishCost[] | null>;
  changes: (q: { thing: ChangeThing; thingId: string; from: IsoTime; to: IsoTime }) => Promise<ChangeLine[] | null>;
};
export type MenuCheckAsk = { now: IsoTime; kitchenId: string; opensAt: string | null; closesAt: string | null; menu: { dishId: string; name: string; pricePaise: number }[] };
export type MenuCheckLoadRow = MenuCheckRow & { name: string; verdict: MenuPriceVerdict | null };

const DAY_MS = 86_400_000;

export async function loadMenuCheck(q: MenuCheckAsk, r: MenuCheckReaders, params: MenuParams = MENU_PARAMS): Promise<{ rows: MenuCheckLoadRow[] } | null> {
  const to = q.now, from = new Date(Date.parse(q.now) - params.windowDays * DAY_MS).toISOString();
  const [lines, costs, ratings, kitchenChanges] = await Promise.all([
    r.sales({ from, to, kitchenId: q.kitchenId }), r.costs(), r.ratings({ kitchenId: q.kitchenId, from, to }),
    r.changes({ thing: "kitchen", thingId: q.kitchenId, from, to }),
  ]);
  if (!lines || !costs) return null;
  const rows = menuCheck({ now: q.now, kitchenId: q.kitchenId, menu: q.menu.map(({ dishId, pricePaise }) => ({ dishId, pricePaise })), lines, costs, ratings: ratings ?? [] }, params).chose.rows;
  const slots = menuDaySlotsOf({ from, to, opensAt: q.opensAt, closesAt: q.closesAt });

  const verdictOf = async (dishId: string): Promise<MenuPriceVerdict | null> => {
    const dish = await r.changes({ thing: "dish", thingId: dishId, from, to });
    if (!dish || !kitchenChanges || !slots) return null; // a failed read or unknown hours: no verdict, never a guess
    const spans = menuPriceSpansOf(dish, { dishId, from, to, startPrice: null });
    if (!spans || spans.length < 2) return null; // no price change inside the window
    const changeAt = spans[spans.length - 1].from;
    const off = lostDemandWindows([...dish, ...kitchenChanges], { kitchenId: q.kitchenId, dishId, from, until: to });
    return menuPriceCheck(menuPriceSidesOf({ dishId, changeAt, from, to }, lines, slots, off), params).verdict;
  };
  const verdicts = await Promise.all(q.menu.map((m) => verdictOf(m.dishId)));
  return { rows: rows.map((row, i) => ({ ...row, name: q.menu[i].name, verdict: verdicts[i] })) };
}
