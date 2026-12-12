// W13 (A6-S14, A2-S21): the live AI reads behind the admin order page. Each answers the prop or undefined: a failed,
// refused or not-live read draws nothing, and nothing here waits in a tap's way (AdminScreen fires them and moves on).
// The stop fix save stays off (A2/002 lacks the person codes), so only the stop line is read.
import { liveBrain } from "@goserve/api-client";
import { REASON_WORDS_PARAMS, stopLineOf, type RiskChose, type RiskLevel, type StopLine } from "@goserve/brain";
import { webStatus, type Order } from "@goserve/domain-models";

type Open = Pick<Order, "id" | "kitchenId" | "status" | "createdAt">;
const LEVELS: readonly RiskLevel[] = ["low", "check", "high"];

/** A6-S14: the open order's shadow risk, from the check (A6-S16). It does not save the diary line. */
export async function orderRisk(o: Open, live: boolean, check = liveBrain.checkOrderRisk): Promise<RiskChose | undefined> {
  if (!live || !o.kitchenId) return undefined;
  try {
    const line = await check({ orderId: o.id, kitchenId: o.kitchenId, at: new Date().toISOString() });
    const { level, reasons } = (line?.chose ?? {}) as Partial<RiskChose>;
    return LEVELS.includes(level as RiskLevel) && Array.isArray(reasons) ? { level: level as RiskLevel, reasons } : undefined;
  } catch {
    return undefined;
  }
}

/** A2-S21: the stop line of an open cancelled order, from its cancel (A2-S03). Picks and events are not read: with no save, the page shows only the words. */
export async function orderStopLine(o: Open, live: boolean, read = liveBrain.readStopOrders): Promise<StopLine | undefined> {
  if (!live || webStatus(o.status) !== "cancelled") return undefined;
  try {
    const rows = await read({ from: o.createdAt, to: new Date(Date.now() + 60_000).toISOString(), ...(o.kitchenId ? { kitchenId: o.kitchenId } : {}) });
    const s = rows?.find((r) => r.orderId === o.id);
    return s ? stopLineOf({ ...s, words: s.cancelReason, events: null }, REASON_WORDS_PARAMS) : undefined;
  } catch {
    return undefined;
  }
}
