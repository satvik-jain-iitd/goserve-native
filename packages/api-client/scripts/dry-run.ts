// The dry run (CI, by hand only): the four test accounts walk real orders on the test server through the apps' own calls.
// It prints counts and yes/no only: never an email, a name, a phone, an address, a place, an order id or a token.
// It refuses any server but the test one, and any key but the public (anon) one.
//   EXPO_PUBLIC_SUPABASE_URL=... EXPO_PUBLIC_SUPABASE_ANON_KEY=... E2E_*=... npx tsx packages/api-client/scripts/dry-run.ts
import { randomUUID } from "node:crypto";
import { saveMyRating } from "../src/brain/ratings";
import { saveMyRatingTags } from "../src/brain/ratingTags";
import { saveStopReason } from "../src/brain/stopReasonSave";
import { chooseKitchen, fetchDoorMethods, fetchKitchens, fetchMenuRows, getClient, keepSessionIn, readFee, useServer, type KeyValue } from "../src/live";
import { codeSwitch, dropCode, kitchenHandover, pickupCode, riderDeliver } from "../src/liveCodes";
import { fetchQuote, placeOrder, PriceChanged } from "../src/liveOrder";
import { adminCancelOrder, LIVE, listRiders } from "../src/liveAdmin";
import { cancelMyOrder, fetchOrders } from "../src/liveOrders";
import { changeStatus, declineOrder, sayArriving, sendLocation, setRiderOnline } from "../src/liveStaff";

const TEST_REF = /^tmxyiz/;   // the test project; production must never be used here (owner's rule, check-settings.sh)
const KITCHEN_ID = "eb06af37-2083-4baf-b039-98839074ed83";   // "HSR Sector 7 Test Kitchen" on the test server (not a secret)
const ORDERS = 6, ACCEPT = 4, DELIVER = 3, RATE = 2;
const DECLINE_WORDS = "Sorry, we have too many orders right now.";   // the kitchen app's words for too_busy (DeclineReasonRows)
const DROP_LABEL = "Dry run test";
const END_WORDS = "Dry run: ended by the admin";

/** Null when the address is the test server and the key is its public key; else the one plain line why not. */
export function refuse(url: string, key: string): string | null {
  if (!url || !key) return "refused: the server's address or key is not set";
  let ref = "";
  try { ref = new URL(url).hostname.split(".")[0]; } catch { return "refused: the server's address is not an address"; }
  if (!TEST_REF.test(ref)) return "refused: this is not the test server";
  try {
    const part = key.split(".")[1] ?? "";
    const claims = JSON.parse(Buffer.from(part, "base64url").toString("utf8")) as { ref?: string; role?: string };
    if (claims.role !== "anon") return "refused: the key is not the public (anon) key";
    if (claims.ref !== ref) return "refused: the key is not for this server";
  } catch { return "refused: the key cannot be read"; }
  return null;
}

/** One count line. Only the number of rows is read, never what is in them. */
export const tally = (label: string, rows: readonly unknown[], of: number): string => `${label}: ${rows.length} of ${of}`;
/** The plain line of a failed step: the step, and only a code word of the error (never its message, which may carry data). */
export function failLine(step: string, e: unknown): string {
  const code = codeWord((e as { code?: unknown } | null)?.code);
  return `stopped at "${step}": ${code !== "?" ? code : e instanceof Stop ? e.why : e instanceof Error ? e.constructor.name : "error"}`;
}
/** A server's error code, only when it is a plain code word; anything else is "?". */
export const codeWord = (x: unknown): string => (typeof x === "string" && /^[a-z_]{1,40}$/.test(x) ? x : "?");
/** DR-PACE: PACE_MIN as whole minutes, 0 to 60. Unset or empty is 0 (no pace, the run as before); anything else is null (refused). */
export function paceMinOf(text: string | undefined): number | null {
  const s = (text ?? "").trim();
  if (s === "") return 0;
  return /^\d{1,2}$/.test(s) && Number(s) <= 60 ? Number(s) : null;
}
type Point = { lat: number; lng: number };
/** DR-PACE: the rider's two stops on the way: halfway from the kitchen to the drop, then about 70 m from the drop pin (true-door, A3). */
export const ridePoints = (kitchen: Point, drop: Point): { half: Point; near: Point } => ({
  half: { lat: (kitchen.lat + drop.lat) / 2, lng: (kitchen.lng + drop.lng) / 2 },
  near: { lat: drop.lat + 0.0006, lng: drop.lng },
});
const wait = (min: number) => new Promise((ok) => setTimeout(ok, min * 60_000));
const minSince = (t: number) => Math.round((Date.now() - t) / 60_000);

/** A failed step with our own plain words. */
export class Stop extends Error { constructor(public why: string) { super(why); } }

export type Role = "customer" | "kitchen" | "rider" | "admin";
const ROLES: Role[] = ["customer", "kitchen", "rider", "admin"];

// Each role keeps its sign-in in its own store; switching role points the apps' one client at that store (keepSessionIn).
const stores = new Map<Role, KeyValue>();
const storeOf = (): KeyValue => { const m = new Map<string, string>(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }; };
const ids = new Map<Role, string>();
/** The apps' calls now run as this role. */
export function actAs(role: Role): void {
  const s = stores.get(role);
  if (!s) throw new Stop(`${role} is not signed in`);
  keepSessionIn(s);
}

let current = "start";
const step = async <T>(name: string, run: () => Promise<T>): Promise<T> => { current = name; return run(); };

async function signIn(role: Role): Promise<boolean> {
  const name = role.toUpperCase();
  const email = process.env[`E2E_${name}_EMAIL`] ?? "", password = process.env[`E2E_${name}_PASSWORD`] ?? "";
  if (!email || !password) return false;
  stores.set(role, storeOf());
  actAs(role);
  const { data, error } = await getClient().auth.signInWithPassword({ email, password });
  if (error || !data.user) { stores.delete(role); return false; }
  ids.set(role, data.user.id);
  return true;
}

async function main(): Promise<void> {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? "", key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? "";
  const no = refuse(url, key);
  if (no) { console.log(`dry run: ${no}`); process.exit(1); }
  const pace = paceMinOf(process.env.PACE_MIN) ?? -1;
  if (pace < 0) { console.log("dry run: refused: PACE_MIN must be a whole number of minutes, 0 to 60"); process.exit(1); }
  if (pace > 0) console.log(`paced: ${pace} min to cook and ${pace} min to ride, each delivered order`);
  useServer(url, key);

  await step("sign in", async () => {
    for (const role of ROLES) {
      const ok = await signIn(role);
      console.log(`${role} signed in: ${ok ? "yes" : "no"}`);
      if (!ok) throw new Stop(`the ${role} account could not sign in`);
    }
  });

  // D5: the server gives a ready order to a free rider, so only the test rider may be online. The admin app has no
  // "set offline" button; the admin login runs the rider app's own setRiderOnline (riders admin_write policy), then reads again.
  await step("the admin sets the other riders offline", async () => {
    actAs("admin");
    const riderId = ids.get("rider") ?? "";
    const others = (await listRiders()).filter((r) => r.online && r.user_id !== riderId);
    for (const r of others) await setRiderOnline(r.user_id, false);
    const still = (await listRiders()).filter((r) => r.online && r.user_id !== riderId);
    console.log(tally("other riders set offline", others.slice(still.length), others.length));
    if (still.length) throw new Stop("another rider is still online");
  });
  await endLeftovers("the admin ends what an earlier run left open");

  // D2: the customer places six orders, as the customer app does (area, menu, quote, then place). No payment is asked:
  // an order placed this way is paid at the door, so no money moves.
  actAs("customer");
  const kitchens = await step("the customer reads the kitchens", () => fetchKitchens());
  const k = kitchens.find((x) => x.id === KITCHEN_ID);
  if (!k || k.lat === null || k.lng === null) throw new Stop("the test kitchen or its place is not on the server");
  const drop = { lat: k.lat + 0.001, lng: k.lng };   // about 110 m from the kitchen's own place, read now: inside its area
  const pin = k.pin_codes[0] ?? "";
  const area = chooseKitchen(kitchens, pin, drop);
  if (area.kind !== "ok" || area.kitchen.id !== KITCHEN_ID) throw new Stop(area.kind === "closed" ? "the test kitchen is closed now" : "the test kitchen does not serve the drop point");
  const dish = (await step("the customer reads the menu", () => fetchMenuRows(KITCHEN_ID))).find((d) => d.available !== false);
  if (!dish) throw new Stop("the test kitchen has no dish on");
  const fee = await step("the customer reads the fee", () => readFee());
  const placed: string[] = [];
  await step("the customer places the orders", async () => {
    const base = { kitchenId: KITCHEN_ID, pin, items: [{ menu_item_id: dish.id, qty: 1 }], code: null, none: true, feeAsOf: fee?.as_of ?? null };
    try {
      while (placed.length < ORDERS) {
        const q = await fetchQuote(base);
        if (!q.ok) throw new Stop(`no price (${codeWord(q.error)})`);
        const { order } = await placeOrder({ ...base, address: DROP_LABEL, key: randomUUID(), expectedPaise: q.quote.to_pay_paise, drop }).catch((e) => {
          throw e instanceof PriceChanged ? new Stop("the price changed between the quote and the order") : e;
        });
        placed.push(order.id);
      }
    } finally { console.log(tally("orders placed", placed, ORDERS)); }
  });

  // D3: the customer cancels the last order, the kitchen accepts four and declines one, the rider takes three to the door.
  const [cancelled, declined] = [placed[5], placed[4]];
  const kept = placed.slice(0, ACCEPT);
  await step("the customer cancels one order", async () => {
    await cancelMyOrder(cancelled);
    if ((await saveStopReason(cancelled, "customer", "changed_mind", null)) !== true) throw new Stop("the customer's reason was not saved");
    console.log(tally("customer cancelled, with a reason", [cancelled], 1));
  });
  actAs("kitchen");
  await step("the kitchen accepts orders", async () => {
    const ok: string[] = [];
    for (const id of kept) { await changeStatus(id, "accepted"); ok.push(id); }
    console.log(tally("kitchen accepted", ok, ACCEPT));
  });
  await step("the kitchen declines one order", async () => {
    await declineOrder(declined, DECLINE_WORDS);
    if ((await saveStopReason(declined, "kitchen", "too_busy", null)) !== true) throw new Stop("the kitchen's reason was not saved");
    console.log(tally("kitchen declined, with a reason", [declined], 1));
  });

  actAs("rider");
  const riderId = ids.get("rider") ?? "";
  const [pickupOn, dropOn, method] = await step("the rider goes online", async () => {
    if (!(await setRiderOnline(riderId, true))) throw new Stop("the rider could not go online");
    riderOnline = true;
    await sendLocation(k.lat!, k.lng!);   // at the kitchen, as the rider app sends its place
    const methods = await fetchDoorMethods();
    if (!methods.length) throw new Stop("no way to pay at the door is on");
    return [await codeSwitch("pickup_code_on"), await codeSwitch("drop_code_on"), methods.includes("cash") ? "cash" : methods[0]] as const;
  });
  console.log(`pick-up code on: ${pickupOn ? "yes" : "no"}, drop code on: ${dropOn ? "yes" : "no"}`);
  const ready: string[] = [], pickedUp: string[] = [], delivered: string[] = [];
  try {
    for (const id of kept.slice(0, DELIVER)) {
      actAs("kitchen");
      const cookFrom = Date.now();
      await step("the kitchen cooks an order", async () => { await changeStatus(id, "preparing"); await wait(pace); await changeStatus(id, "ready"); ready.push(id); });
      const cooked = minSince(cookFrom);
      actAs("rider");
      await step("the rider gets the order", async () => {
        const mine = await fetchOrders({ column: "rider_id", value: riderId });
        if (!mine.some((o) => o.id === id && o.status === "ready")) throw new Stop("the test rider was not given the order (another rider was free, or batch mode)");
      });
      await step("the rider picks the order up", async () => {
        if (!pickupOn) { await changeStatus(id, "out_for_delivery"); pickedUp.push(id); return; }
        const code = await pickupCode(id);   // the rider tells the kitchen the code; the kitchen types it
        if (!code) throw new Stop("no pick-up code");
        actAs("kitchen");
        const a = await kitchenHandover(id, code);
        actAs("rider");
        if (a.kind !== "ok") throw new Stop(`the kitchen's hand-over was refused (${a.kind})`);
        pickedUp.push(id);
      });
      const rideFrom = Date.now();
      if (pace > 0) {
        await step("the rider rides to the door", async () => {
          const { half, near } = ridePoints({ lat: k.lat!, lng: k.lng! }, drop);
          if (!(await sendLocation(half.lat, half.lng))) throw new Stop("the rider's place on the way was not saved");
          await wait(pace);
          if (!(await sendLocation(near.lat, near.lng))) throw new Stop("the rider's place at the door was not saved");
        });
      }
      await step("the rider says arriving", () => sayArriving(id));
      await step("the rider delivers", async () => {
        if (!dropOn) { await changeStatus(id, "delivered", method); delivered.push(id); return; }
        actAs("customer");
        const code = await dropCode(id);   // the customer reads the code out at the door
        actAs("rider");
        if (!code) throw new Stop("no drop code");
        const a = await riderDeliver(id, code, method);
        if (a.kind !== "ok") throw new Stop(`the drop code was refused (${a.kind})`);
        delivered.push(id);
      });
      if (pace > 0) console.log(`paced: cooked ${cooked} min, rode ${minSince(rideFrom)} min`);   // counts only
    }
  } finally {
    console.log([tally("kitchen ready", ready, DELIVER), tally("rider picked up", pickedUp, DELIVER), tally("rider delivered", delivered, DELIVER)].join("\n"));
  }

  // D4: the customer rates two delivered orders, as the "How was it?" card saves them: stars, and a tag on low food stars.
  actAs("customer");
  const rated: string[] = [];
  await step("the customer rates delivered orders", async () => {
    try {
      for (const id of delivered.slice(0, RATE)) {
        if (!(await saveMyRating(id, "food", 2)) || !(await saveMyRating(id, "rider", 5))) throw new Stop("the stars were not saved");
        const tags = await saveMyRatingTags(id, "food", ["cold"]);
        if (tags !== true) throw new Stop(tags ? `the tags were refused (${codeWord(tags.refused)})` : "the tags were not saved");
        rated.push(id);
      }
    } finally { console.log(tally("orders rated (stars and tags)", rated, RATE)); }
  });
}

/** D6: the admin cancels, with a reason, every open order the test customer has at the test kitchen (this run's or an
 *  earlier run's). The E2E customer is a test account, so all of its open orders there are dry-run orders. */
async function endLeftovers(name: string): Promise<void> {
  await step(name, async () => {
    actAs("admin");
    const { data, error } = await getClient().from("orders").select("id").eq("kitchen_id", KITCHEN_ID)
      .eq("session_id", ids.get("customer") ?? "").in("status", LIVE);   // admin_read; ids only, never printed
    if (error) throw new Stop("the admin could not read the open orders");
    const open = (data ?? []) as { id: string }[], ended: string[] = [];
    for (const o of open) if ((await adminCancelOrder(o.id, END_WORDS)) === null) ended.push(o.id);
    console.log(tally("left open, ended by the admin", ended, open.length));
    if (ended.length < open.length) throw new Stop("the admin could not end every open order");
  });
}

let riderOnline = false;
async function signOutAll(): Promise<void> {
  if (riderOnline) { actAs("rider"); await setRiderOnline(ids.get("rider") ?? "", false).catch(() => false); }   // the test rider takes no more orders
  for (const role of stores.keys()) { actAs(role); await getClient().auth.signOut({ scope: "local" }).catch(() => undefined); }
}

if (process.argv[1]?.endsWith("dry-run.ts")) {
  // D6: at the end, and after a failure, the admin ends what the run left open (when the admin is signed in).
  const end = async () => { if (stores.has("admin")) await endLeftovers("the admin ends what this run left open").catch((e) => { console.log(failLine(current, e)); }); };
  main().then(
    async () => { await end(); await signOutAll(); console.log("dry run: done"); process.exit(0); },
    async (e) => { console.log(failLine(current, e)); await end(); await signOutAll(); process.exit(1); },
  );
}
