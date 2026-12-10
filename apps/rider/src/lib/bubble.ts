// The rider bubble (DEC-29, design canvas "GoServe rider bubble", doc "Rider bubble: journeys, audit and integration").
// One rule: the bubble shows the step the rider app is on, in the app's own words, and only while GoServe is not on the
// screen. The app decides; the bubble repeats. Native only: web has no bubble (an ORPHAN item, FND-0167).
//
// The owner's answers (DEC-30, 10 Dec 2026, "theek h ab tum isko build krdo" on the recommended answers):
// the card only shows and opens GoServe (no step from the bubble); a new trip buzzes once; the pill shows the first name
// only; the ask is shown once; a drag to the cross hides it until the next new trip; the rider sees the distance.
import { setDutyBubble, type BubbleState, type BubbleStep } from "@goserve/native-rider-location";

export type { BubbleState, BubbleStep };

/** What the rider app knows about the job in hand, in its own words. */
export type BubbleJob = {
  id: string;
  no: string;                        // web's order number
  status: "ready" | "out_for_delivery";
  customer: string | null;
  address: string | null;
  phone: string | null;
  items: string;                     // "2 × Butter Chicken"
  money: string;                     // "Rs 640"
  paidOnline: boolean;
  step: 1 | 2 | 3;                   // the app's door step: far, near (Arriving), at the door
  awayText: string | null;           // "1.2 km", as the app shows it
};
export type BubbleFacts = {
  online: boolean;
  locOff: boolean;
  fresh: boolean;                    // the job in hand arrived while GoServe was not on the screen
  count: number;                     // the jobs the rider has not seen yet
  kitchenName: string | null;
  kitchenPhone: string | null;
  job: BubbleJob | null;
  packets: { n: number; nos: string[]; money: string } | null;   // a trip of many packets (web boards RT1, RT2)
  pickupCode: string | null;         // the code the rider tells the kitchen (the pick-up code switch)
  night: boolean;
};

export const PILL_MAX = 28;   // the doc: one line, never more than half a 360 px phone
export const clip = (s: string, max = PILL_MAX): string => (s.length <= max ? s : `${s.slice(0, max - 1).trimEnd()}…`);
const first = (name: string | null): string => (name ?? "").trim().split(/\s+/)[0] || "the customer";

/** The bubble for the rider app's step; null when there is no bubble (offline). */
export function bubbleState(f: BubbleFacts): BubbleState | null {
  if (!f.online) return null;
  const base = { night: f.night, count: 0, warn: false, orderId: f.job?.id ?? null };
  if (f.locOff) return { ...base, step: "location", pill: "Location is off", warn: true, card: null };
  const j = f.job;
  if (!j) return { ...base, step: "waiting", pill: null, card: null };
  const moneyLabel = j.paidOnline ? "Paid online" : "To collect at door";
  if (j.status === "ready") {
    const kitchen = f.kitchenName;
    const call = f.kitchenPhone ? { callLabel: "Call kitchen", call: f.kitchenPhone } : { callLabel: null, call: null };
    if (f.packets && f.packets.n > 1) {
      return { ...base, step: "packets", pill: clip(`Pick up ${f.packets.n} packets`), count: f.fresh ? f.count : 0,
        card: { kicker: "PICK UP", no: null, title: kitchen ?? "Pick up, this trip", lines: [`This trip · ${f.packets.n} packets`, f.packets.nos.map((n) => `No. ${n}`).join(", ")], moneyLabel: `To collect, ${f.packets.n} doors`, money: f.packets.money, code: null, ...call } };
    }
    if (f.pickupCode) {
      return { ...base, step: "code", pill: clip(`Code ${f.pickupCode} for the kitchen`), count: f.fresh ? f.count : 0,
        card: { kicker: "CODE FOR THE KITCHEN", no: `No. ${j.no}`, title: kitchen ?? "Pick up", lines: ["The order goes On the way by itself."], moneyLabel: null, money: null, code: f.pickupCode, ...call } };
    }
    const card = { kicker: "PICK UP", no: `No. ${j.no}`, title: kitchen ?? "Pick up", lines: [j.items], moneyLabel, money: j.money, code: null, ...call };
    if (f.fresh) return { ...base, step: "new", pill: clip(kitchen ? `Pick up at ${kitchen}` : `Pick up · No. ${j.no}`), count: Math.max(1, f.count), card };
    return { ...base, step: "pickup", pill: clip(`Pick up · No. ${j.no}`), card };
  }
  const name = first(j.customer);
  const call = j.phone ? { callLabel: `Call ${name}`, call: j.phone } : { callLabel: null, call: null };
  const lines = [j.address ?? ""].filter(Boolean);
  if (j.step === 3) {
    return { ...base, step: "door", pill: clip(j.paidOnline ? "At the door · paid online" : `At the door · collect ${j.money}`),
      card: { kicker: "AT THE DOOR", no: `No. ${j.no}`, title: j.customer?.trim() || name, lines, moneyLabel, money: j.money, code: null, callLabel: null, call: null } };
  }
  if (j.step === 2) {
    return { ...base, step: "near", pill: clip(`Tell ${name} you are arriving`),
      card: { kicker: "ON THE WAY", no: `No. ${j.no}`, title: j.customer?.trim() || name, lines: [...lines, "Arriving is in GoServe"], moneyLabel, money: j.money, code: null, ...call } };
  }
  return { ...base, step: "far", pill: clip(j.awayText ? `${name} · ${j.awayText}` : name),
    card: { kicker: "ON THE WAY", no: `No. ${j.no}`, title: j.customer?.trim() || name, lines: [...lines, ...(j.awayText ? [`${j.awayText} to the door`] : [])], moneyLabel, money: j.money, code: null, ...call } };
}

/**
 * The feed: the gate knows online and the location line, the screen knows the job. Each sends its part; the bubble gets
 * one state, and only when it changed. The rider's switch in Me turns the whole bubble off.
 */
export function makeBubbleFeed(send: (s: BubbleState | null) => void = setDutyBubble) {
  let facts: BubbleFacts = { online: false, locOff: false, fresh: false, count: 0, kitchenName: null, kitchenPhone: null, job: null, packets: null, pickupCode: null, night: false };
  let on = true;
  let last = "";
  const push = () => {
    const s = on ? bubbleState(facts) : null;
    const key = JSON.stringify(s);
    if (key === last) return;
    last = key;
    send(s);
  };
  return {
    set(part: Partial<BubbleFacts>) { facts = { ...facts, ...part }; push(); },
    switchOn(v: boolean) { on = v; push(); },
    get facts() { return facts; },
  };
}
export const bubbleFeed = makeBubbleFeed();

// The rider's choices, in the app's saved values.
export const BUBBLE_KEY = "gs-rider-bubble";          // "off" when the rider turned it off in Me
export const BUBBLE_ASKED_KEY = "gs-rider-bubble-asked";   // the one ask was shown
type Store = { getItem(k: string): string | null | undefined; setItem(k: string, v: string): void } | null | undefined;
export const bubbleSwitch = (store: Store): boolean => { try { return store?.getItem(BUBBLE_KEY) !== "off"; } catch { return true; } };
export const saveBubbleSwitch = (store: Store, on: boolean) => { try { store?.setItem(BUBBLE_KEY, on ? "on" : "off"); } catch { /* this visit only */ } };
export const bubbleAsked = (store: Store): boolean => { try { return store?.getItem(BUBBLE_ASKED_KEY) === "1"; } catch { return true; } };
export const markBubbleAsked = (store: Store) => { try { store?.setItem(BUBBLE_ASKED_KEY, "1"); } catch { /* this visit only */ } };
