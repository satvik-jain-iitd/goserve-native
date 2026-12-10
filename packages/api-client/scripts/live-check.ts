// The live check (CI): the apps' read calls against the test server, with the build's public key. It prints counts and
// yes/no only, never a value of the server's, a phone number or a key. It refuses any server but the test one.
//   EXPO_PUBLIC_SUPABASE_URL=... EXPO_PUBLIC_SUPABASE_ANON_KEY=... npx tsx packages/api-client/scripts/live-check.ts
import { appendFileSync } from "node:fs";
import { chooseKitchen, ensureSession, fetchDoorMethods, fetchKitchens, fetchMenuRows, getClient, isOpenNow, readFee, readSupportPhone, useServer, type Dish } from "../src/live";
import { readMobileReady, readSwitch } from "../src/liveAuth";
import { fetchQuote } from "../src/liveOrder";
import { fetchOrders } from "../src/liveOrders";
import { getRider, isAdmin, kitchenRow, myKitchen, readAdminSettings, staffWho } from "../src/liveStaff";

const TEST_HOST = /^tmxyiz/;   // the test project; production must never be used here (owner's rule)
const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? "";
const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? "";

type Line = { call: string; ok: boolean; says: string };
const lines: Line[] = [];
const step = async (call: string, run: () => Promise<string>) => {
  try { lines.push({ call, ok: true, says: await run() }); } catch (e) { lines.push({ call, ok: false, says: (e as { message?: string; code?: string }).code ?? (e as Error).message?.slice(0, 80) ?? "error" }); }
};

async function main() {
  if (!url || !key) { console.log("live check: the server's address or key is not set; nothing checked"); return; }
  const host = new URL(url).hostname;
  if (!TEST_HOST.test(host)) { console.log("live check: refused, this is not the test server"); process.exit(1); }
  useServer(url, key);
  let kitchens: Awaited<ReturnType<typeof fetchKitchens>> = [];
  let signedIn = false;
  await step("kitchens (no sign-in)", async () => { kitchens = await fetchKitchens(); return `${kitchens.length} kitchens, ${kitchens.filter((k) => isOpenNow(k, new Date())).length} open now`; });
  if (!lines[0].ok) {
    await step("guest sign-in", async () => { await ensureSession(); return "a guest session"; });
    await step("kitchens (as a guest)", async () => { kitchens = await fetchKitchens(); return `${kitchens.length} kitchens, ${kitchens.filter((k) => isOpenNow(k, new Date())).length} open now`; });
  }
  const real = kitchens.filter((k) => !k.synthetic);
  const first = real[0] ?? kitchens[0];
  if (first) {
    const pin = first.pin_codes[0] ?? "";
    await step("which kitchen serves its own pin code", async () => chooseKitchen(kitchens, pin).kind);
    let dishes: Dish[] = [];
    await step("menu of one kitchen", async () => { dishes = await fetchMenuRows(first.id); return `${dishes.length} dishes, ${dishes.filter((x) => x.available === false).length} sold out`; });
    const dish = dishes.find((d) => d.available !== false);
    const price = async () => {
      if (!dish) return "no dish on";
      const q = await fetchQuote({ kitchenId: first.id, pin, items: [{ menu_item_id: dish.id, qty: 1 }], code: null, none: true });
      return q.ok ? "a price, with its fee and total" : `no price: ${q.error}`;
    };
    await step("the price of one dish (no sign-in)", price);
    // With the test customer's account (the E2E_* secrets), the same question as a signed-in customer; nothing is ordered.
    const email = process.env.E2E_CUSTOMER_EMAIL ?? "", password = process.env.E2E_CUSTOMER_PASSWORD ?? "";
    if (email && password) {
      await step("test customer signs in (email and password)", async () => { const { error } = await getClient().auth.signInWithPassword({ email, password }); if (error) throw new Error(`refused (${error.status ?? "?"})`); signedIn = true; return "signed in"; });
      await step("the price of one dish (signed in)", price);
      if (signedIn) await step("the test customer's own orders (signed in)", async () => { const id = (await staffWho()).userId; return `${(await fetchOrders({ column: "session_id", value: id })).length} orders`; });
    } else lines.push({ call: "test customer signs in", ok: true, says: "skipped: the E2E customer secrets are not set" });
  }
  await step("sign-in switches", async () => { const [otp, email] = await Promise.all([readSwitch("otp_login_on"), readSwitch("email_login_on")]); return `phone code ${otp === null ? "unread" : otp ? "on" : "off"}, email ${email === null ? "unread" : email ? "on" : "off"}`; });
  await step("can a code reach a number", async () => { const r = await readMobileReady(); return r === null ? "no answer" : r ? "yes" : "no"; });
  await step("ways to pay at the door", async () => { const m = await fetchDoorMethods(); return m.length ? m.join(", ") : "none on"; });
  // The support number is read only by a signed-in phone (web reads it after the app's login; no sign-in answers 42501).
  if (signedIn) await step("support number (signed in)", async () => ((await readSupportPhone()) ? "set" : "not set"));
  else lines.push({ call: "support number", ok: true, says: "skipped: read only when signed in" });
  await step("delivery fee", async () => ((await readFee()) ? "read, with the server's time" : "no answer"));
  await getClient().auth.signOut({ scope: "local" }).catch(() => undefined);

  // The three staff test accounts (the E2E_* secrets): each signs in and its own door is read, as each app's gate reads it.
  // Read only: no invite is claimed, nothing is switched or saved.
  const staff: Array<[string, string, (userId: string) => Promise<string>]> = [
    ["kitchen", "KITCHEN", async (id) => { const k = await myKitchen(id); if (!k) throw new Error("not on any kitchen's staff"); const row = await kitchenRow(k); return `staff of ${row.name} (${row.open === null ? "open unread" : row.open ? "open" : "closed"})`;   // a test kitchen's name, never a person's }],
    ["rider", "RIDER", async (id) => { const r = await getRider(id); if (!r) throw new Error("not on the rider list"); return `on the rider list, ${r.online ? "online" : "offline"}`; }],
    ["admin", "ADMIN", async () => { if (!(await isAdmin())) throw new Error("not an admin"); const st = await readAdminSettings(); return `an admin; settings ${st ? "read" : "not read"}`; }],
  ];
  for (const [who, name, door] of staff) {
    const e = process.env[`E2E_${name}_EMAIL`] ?? "", pw = process.env[`E2E_${name}_PASSWORD`] ?? "";
    if (!e || !pw) { lines.push({ call: `test ${who} signs in`, ok: true, says: `skipped: the E2E ${who} secrets are not set` }); continue; }
    const me = { id: "" };
    await step(`test ${who} signs in`, async () => { const { error } = await getClient().auth.signInWithPassword({ email: e, password: pw }); if (error) throw new Error(`refused (${error.status ?? "?"})`); me.id = (await staffWho()).userId; return "signed in"; });
    if (me.id) await step(`the ${who} app's door`, () => door(me.id));
    await getClient().auth.signOut({ scope: "local" }).catch(() => undefined);
  }

  const table = ["| Call | Answered | What it says |", "|---|---|---|", ...lines.map((l) => `| ${l.call} | ${l.ok ? "yes" : "no"} | ${l.says} |`)].join("\n");
  console.log(table);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## Live check (test server)\n\n${table}\n`);
  if (lines.some((l) => !l.ok)) process.exit(1);
}
void main();
