// W13 (A6-S14, A2-S21) and W14 (F4-S21): the live AI reads behind the admin order page and the Decisions screen. Each answers the prop or undefined: a failed,
// refused or not-live read draws nothing, and nothing here waits in a tap's way (AdminScreen fires them and moves on).
// W13b: the stop fix save is on (A2/003 lets the admin save every person code, test server, log 159).
import { liveBrain } from "@goserve/api-client";
import { REASON_WORDS_PARAMS, stopLineOf, type RiskChose, type RiskLevel, type StopCode, type StopLine } from "@goserve/brain";
import { webStatus, type Order } from "@goserve/domain-models";
import { seatRowsOf, type SeatWordsRow } from "./seatWords";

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

/** A2-S21: the stop line of an open cancelled order, from its cancel (A2-S03) and its saved pick (A2-S17), so the fix sheet
 *  shows the saved code as picked (L2 4b). Events are not read. A failed pick read leaves the line as its words sort it. */
export async function orderStopLine(o: Open, live: boolean, read = liveBrain.readStopOrders, readPicks = liveBrain.readStopPicks): Promise<StopLine | undefined> {
  if (!live || webStatus(o.status) !== "cancelled") return undefined;
  try {
    const rows = await read({ from: o.createdAt, to: new Date(Date.now() + 60_000).toISOString(), ...(o.kitchenId ? { kitchenId: o.kitchenId } : {}) });
    const s = rows?.find((r) => r.orderId === o.id);
    if (!s) return undefined;
    const pick = (await readPicks([o.id]).catch(() => null))?.[o.id];
    return stopLineOf({ ...s, words: s.cancelReason, events: null, picked: pick ? { code: pick.code as StopCode, by: pick.by } : null }, REASON_WORDS_PARAMS);
  } catch {
    return undefined;
  }
}

/** W14 (F4-S21): who decides each choice at this kitchen, from readSeats (F4-S19). Null seats or a throw: undefined, the Rules row stays alone. */
export async function kitchenSeats(kitchenId: string | undefined, live: boolean, read = liveBrain.readSeats): Promise<SeatWordsRow[] | undefined> {
  if (!live || !kitchenId) return undefined;
  try {
    return seatRowsOf(await read(kitchenId), kitchenId) ?? undefined;
  } catch {
    return undefined;
  }
}

/** W13b (A2-S21): save the owner's fix through save_stop_reason_v1. The server sets the role (admin, is_fix) from the login;
 *  the actor here only checks the code against the list the sheet showed, which is the stopper's. Not saved: a throw, so the sheet says so. */
export async function saveStopFix(line: StopLine, code: StopCode, save = liveBrain.saveStopReason): Promise<void> {
  const by = line.by;
  if (by !== "customer" && by !== "kitchen" && by !== "rider" && by !== "admin") throw new Error("no person stopped it");
  if ((await save(line.orderId, by, code, null)) !== true) throw new Error("not saved");
}
