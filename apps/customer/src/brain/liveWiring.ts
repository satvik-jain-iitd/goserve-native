// Lane W: the AI parts on the customer's screens, fed by the live reads. A read runs only in a live build; a null, a throw
// or a slow answer leaves the prop undefined, so the screen draws what it drew before. No tap or order waits on these.
import { useEffect, useState } from "react";
import type { OrderItem } from "@goserve/domain-models";
import { liveBrain } from "@goserve/api-client";
import type { ConsentLine, PurposeId } from "@goserve/brain";
import type { RateDeps } from "./RateCardLive";
import type { Dish } from "./DishThumbs";

/** W7 (11-S17): one dish per menu item of the order; the menu item id is the dish rate_my_dish_v1 checks. */
export function dishesOf(items: readonly Pick<OrderItem, "menuItemId" | "name">[] | undefined): Dish[] {
  const seen = new Map<string, Dish>();
  for (const i of items ?? []) if (i.menuItemId && !seen.has(i.menuItemId)) seen.set(i.menuItemId, { id: i.menuItemId, name: i.name });
  return [...seen.values()];
}

/** W7 (A5-S27): the rating card's deps. The card reads the saved stars itself, so not live means no card and no read. */
export const rateOf = (live: boolean, order: { items?: readonly Pick<OrderItem, "menuItemId" | "name">[] } | null | undefined): RateDeps | undefined =>
  live && order ? { dishes: dishesOf(order.items) } : undefined;

/** One live read: undefined when not live (no call), or when it answers null or throws. */
export async function readLive<T>(live: boolean, read: () => Promise<T | null>): Promise<T | undefined> {
  if (!live) return undefined;
  try {
    return (await read()) ?? undefined;
  } catch {
    return undefined;
  }
}

/** A read for one key (an order id), again when `again` changes. Another key starts from undefined, so a slow answer for
 *  an old order never shows on a new one; a failed read keeps nothing. */
export function useLiveRead<T>(key: string | null, live: boolean, read: (key: string) => Promise<T | null>, again?: unknown): T | undefined {
  const [kept, setKept] = useState<{ key: string; v: T } | null>(null);
  useEffect(() => {
    if (!key) return;
    let on = true;
    void readLive(live, () => read(key)).then((v) => { if (on && v !== undefined) setKept({ key, v }); });
    return () => { on = false; };
  }, [key, live, again]);   // eslint-disable-line react-hooks/exhaustive-deps
  return key !== null && kept?.key === key ? kept.v : undefined;
}

/** W11 (F6-S14): the switches from the person's own consent lines; the newest line of each use wins. */
export function consentOn(lines: readonly ConsentLine[]): Partial<Record<PurposeId, boolean>> {
  const on: Partial<Record<PurposeId, boolean>> = {};
  for (const l of [...lines].sort((a, b) => Date.parse(a.at) - Date.parse(b.at))) on[l.purpose] = l.given;
  return on;
}

/** W11: one switch turn saved (saveConsent, F6-S12). True only when saved; the caller turns the switch back otherwise. */
export async function saveTurn(p: PurposeId, given: boolean, version: string, save: typeof liveBrain.saveConsent = liveBrain.saveConsent): Promise<boolean> {
  return (await save(p, given, version).catch(() => null)) === true;
}
