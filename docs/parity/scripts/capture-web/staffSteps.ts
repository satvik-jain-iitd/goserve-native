// States of the kitchen, rider, admin and ops apps for the parity ledger (REQ-13).
// Web's own picture list (docs/screens.txt) has 39 customer states, 9 admin, 2 kitchen and none for the rider app, so the
// port keeps its own list here. Every step uses web's own test helpers and the ways web's own tests reach these screens
// (kitchen-today, kitchen-rider-code, rider-collect, rider-trip, rider-me, staff-gate, admin, admin-decisions, ops).
// run.sh copies this file into the scratch copy of web beside the capture spec. The web repo is never changed.
// inventory.py reads the STAFF list below, so keep each entry on one line.
import { expect, type BrowserContext, type Page } from "@playwright/test";
import { ID, SESSION, order, setup, openSetting, phoneAt } from "./helpers";
import { NINE } from "./screensSteps";

export const STAFF: { name: string; path: string; screen: string }[] = [
  { name: "kitchen-signin", path: "/kitchen/", screen: "K-KitchenGate" },
  { name: "kitchen-not-staff", path: "/kitchen/", screen: "K-KitchenGate" },
  { name: "kitchen-empty", path: "/kitchen/", screen: "K-KitchenScreen" },
  { name: "kitchen-new", path: "/kitchen/", screen: "K-KitchenScreen" },
  { name: "kitchen-cooking", path: "/kitchen/", screen: "K-KitchenScreen" },
  { name: "kitchen-today", path: "/kitchen/", screen: "K-KitchenTools" },
  { name: "kitchen-enter-code", path: "/kitchen/", screen: "K-PickupCodeSheet" },
  { name: "rider-signin", path: "/rider/", screen: "R-RiderGate" },
  { name: "rider-location-off", path: "/rider/", screen: "R-RiderScreen" },
  { name: "rider-empty", path: "/rider/", screen: "R-RiderScreen" },
  { name: "rider-pickup-one", path: "/rider/", screen: "R-RiderScreen" },
  { name: "rider-pickup-many", path: "/rider/", screen: "R-RiderScreen" },
  { name: "rider-on-the-way", path: "/rider/", screen: "R-RiderScreen" },
  { name: "rider-at-door", path: "/rider/", screen: "R-RiderScreen" },
  { name: "rider-collect", path: "/rider/", screen: "R-RiderScreen" },
  { name: "rider-money-not-collected", path: "/rider/", screen: "R-MoneyNotCollectedSheet" },
  { name: "rider-delivered", path: "/rider/", screen: "R-RiderScreen" },
  { name: "rider-today", path: "/rider/", screen: "R-RiderScreen" },
  { name: "rider-me", path: "/rider/", screen: "R-RiderScreen" },
  { name: "admin-signin", path: "/admin/", screen: "A-AdminGate" },
  { name: "admin-not-admin", path: "/admin/", screen: "A-AdminGate" },
  { name: "admin-home", path: "/admin/", screen: "A-AdminScreen" },
  { name: "admin-city", path: "/admin/", screen: "A-AdminCity" },
  { name: "admin-numbers", path: "/admin/", screen: "A-AdminNumbers" },
  { name: "admin-settings", path: "/admin/", screen: "A-AdminSettings" },
  { name: "admin-rider-rules", path: "/admin/", screen: "A-AdminDecisions" },
  { name: "admin-simulator", path: "/admin/", screen: "A-AdminSim" },
  // Three sheets web's own list has no state for (added 10 Dec 2026 to rebuild them from web's numbers):
  { name: "cancel-sheet", path: "/customer/", screen: "C-CancelSheet" },
  { name: "feedback-sheet", path: "/customer/", screen: "C-FeedbackSheet" },
  { name: "rider-door-code", path: "/rider/", screen: "R-DoorCodeSheet" },
  // Two Bill states the live price brings (added 10 Dec 2026, web's bill-failed.spec and story 1775): no price, and the price on its way.
  { name: "bill-no-price", path: "/customer/", screen: "C-BillScreen" },
  { name: "bill-loading", path: "/customer/", screen: "C-BillScreen" },
  { name: "ops-not-allowed", path: "/ops/", screen: "O-OpsScreen" },
  { name: "ops-ready-order", path: "/ops/", screen: "O-OpsScreen" },
];

// The capture freezes the page's clock at NINE, so every time in the data is told from NINE, not from the machine's clock.
const NOW = NINE.toISOString();
const ago = (min: number) => new Date(NINE.getTime() - min * 60_000).toISOString();
const short = ID.slice(0, 8);
const KITCHEN = { id: "k-1", name: "Tau Ka Dhaba", address: "C-4, Lajpat Nagar II", phone: "9876500000", lat: 28.5677, lng: 77.2432, pin_codes: ["110016"], open: true, active: true, opens_at: "00:00:00", closes_at: "23:59:00" };
const ME = { user_id: SESSION, name: "Amit Kumar", phone: "9810011223", online: true, lat: null, lng: null };
const onTheWay = () => ({ ...order("out_for_delivery", NOW, ago(25)), rider_id: SESSION, customer_name: "Rahul Verma", customer_phone: "9876543210" });
const IDS = [ID, "0a0a0a0a-1111-4222-8333-444444444444", "0b0b0b0b-1111-4222-8333-444444444444"];
const packet = (i: number) => ({ ...order("ready", NOW, ago(30 - i)), id: IDS[i], client_order_key: `p${i}`, rider_id: SESSION, customer_name: `Customer ${i + 1}`, address: `House ${i + 1}, Lajpat Nagar II` });
const still = (page: Page) => page.waitForLoadState("networkidle");
const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" };
const toBill = async (page: Page) => { await page.getByRole("button", { name: "Add Butter Chicken" }).click(); await page.getByRole("button", { name: /View bill/ }).click(); };
const HERE = { lat: 28.5677, lng: 77.2432 };   // at the kitchen
// A working rider's phone gives its place. Without this every rider screen carries the red "location is off" band.
const rider = async (context: BrowserContext, page: Page, orders: object[] = []) => { await phoneAt(context, HERE); const net = await setup(context, page, orders); net.state.kitchens = [KITCHEN]; return net; };

type Step = (context: BrowserContext, page: Page, path: string) => Promise<void>;
const kitchen = async (context: BrowserContext, page: Page, path: string, orders: object[] = []) => { const net = await setup(context, page, orders); net.state.kitchen = "k-1"; return net; };
const admin = async (context: BrowserContext, page: Page, path: string, orders: object[] = []) => { const net = await setup(context, page, orders); net.state.admin = true; await page.goto(path); await still(page); return net; };
const riderDoor = async (context: BrowserContext, page: Page, path: string) => {
  const net = await rider(context, page, [onTheWay()]); await page.goto(path);
  await page.getByRole("button", { name: `Arriving ${short}` }).click();
  await expect(page.getByRole("button", { name: "Collect", exact: true })).toBeVisible();
  return net;
};

export const STAFF_STEPS: Record<string, Step> = {
  // The sign-in pages before Google (web's kitchen-ink S6, admin-ink S1): a guest session, as web's own tests reach them.
  "kitchen-signin": async (context, page, path) => { await setup(context, page, [], { guest: true }); await page.goto(path); await expect(page.getByRole("heading", { name: "Sign in to cook" })).toBeVisible(); await still(page); },
  "rider-signin": async (context, page, path) => { const net = await setup(context, page, [], { guest: true }); net.state.rider = null; await page.goto(path); await expect(page.getByRole("heading", { name: "Sign in to ride" })).toBeVisible(); await still(page); },
  "admin-signin": async (context, page, path) => { await setup(context, page, [], { guest: true }); await page.goto(path); await expect(page.getByRole("heading", { name: "Sign in to run the city" })).toBeVisible(); await still(page); },
  "kitchen-not-staff": async (context, page, path) => { const net = await setup(context, page, [order("placed")]); net.state.anonymous = false; await page.goto(path); await expect(page.getByText("This account is not kitchen staff. Ask the admin to add it")).toBeVisible(); },
  "kitchen-empty": async (context, page, path) => { await kitchen(context, page, path); await page.goto(path); await still(page); },
  "kitchen-new": async (context, page, path) => { await kitchen(context, page, path, [order("placed", NOW, ago(2))]); await page.goto(path); await expect(page.getByRole("button", { name: `Open ticket ${short}` })).toBeVisible(); },
  "kitchen-cooking": async (context, page, path) => { await kitchen(context, page, path, [order("accepted", NOW, ago(6))]); await page.goto(path); await page.getByRole("button", { name: "Cooking", exact: true }).click(); await still(page); },
  "kitchen-today": async (context, page, path) => {
    const net = await kitchen(context, page, path, [{ ...order("delivered", NOW, ago(30)), rider_id: SESSION, kitchen_id: "k-1", delivered_at: NOW }]);
    net.state.riders = [{ ...ME, updated_at: NOW }]; await page.goto(path); await page.getByRole("button", { name: "Today", exact: true }).click(); await still(page); },
  "kitchen-enter-code": async (context, page, path) => {
    const net = await kitchen(context, page, path, [{ ...order("ready", NOW, ago(12)), rider_id: SESSION, kitchen_id: "k-1", customer_name: "Customer 1" }]);
    net.state.rider = { ...ME, phone: null }; net.state.pickupOn = true; await page.goto(path);
    await page.getByRole("button", { name: "Cooking", exact: true }).click(); await page.getByRole("button", { name: /^Enter code/ }).click(); await expect(page.getByRole("dialog")).toBeVisible(); },

  "rider-location-off": async (context, page, path) => { await setup(context, page); await page.goto(path); await still(page); },
  "rider-empty": async (context, page, path) => { await rider(context, page); await page.goto(path); await still(page); },
  "rider-pickup-one": async (context, page, path) => { await rider(context, page, [{ ...order("ready", NOW, ago(10)), rider_id: SESSION }]); await page.goto(path); await expect(page.getByText(short, { exact: true })).toBeVisible(); },
  "rider-pickup-many": async (context, page, path) => { await rider(context, page, [packet(0), packet(1), packet(2)]); await page.goto(path); await still(page); },
  "rider-on-the-way": async (context, page, path) => { await rider(context, page, [onTheWay()]); await page.goto(path); await expect(page.getByRole("button", { name: `Arriving ${short}` })).toBeVisible(); },
  "rider-at-door": async (context, page, path) => { await riderDoor(context, page, path); },
  "rider-collect": async (context, page, path) => { await riderDoor(context, page, path); await page.getByRole("button", { name: "Collect", exact: true }).click(); await expect(page.getByRole("button", { name: /^Took cash/ })).toBeVisible(); },
  "rider-money-not-collected": async (context, page, path) => { await riderDoor(context, page, path); await page.getByRole("button", { name: "Collect", exact: true }).click(); await page.getByRole("button", { name: "Money not collected?" }).click(); await still(page); },
  "rider-delivered": async (context, page, path) => { await riderDoor(context, page, path); await page.getByRole("button", { name: "Collect", exact: true }).click(); await page.getByRole("button", { name: /^Took cash/ }).click(); await expect(page.getByRole("button", { name: "Done", exact: true })).toBeVisible(); },
  // story 1669, board k4door: the customer's code is switched on, so Took cash opens the code sheet (web's rider-door-code.spec DC1)
  "rider-door-code": async (context, page, path) => {
    const net = await rider(context, page, [onTheWay()]); net.state.dropOn = true;
    await context.route("**/rest/v1/rpc/order_code_len_v1*", (route) => route.fulfill({ status: 200, contentType: "application/json", body: "6" }));
    await page.goto(path); await page.getByRole("button", { name: `Arriving ${short}` }).click();
    await page.getByRole("button", { name: "Collect", exact: true }).click(); await page.getByRole("button", { name: /^Took cash/ }).click();
    await expect(page.getByRole("dialog", { name: "Customer's code" })).toBeVisible(); await still(page); },
  "rider-today": async (context, page, path) => { await rider(context, page, [{ ...order("delivered", NOW, ago(40)), rider_id: SESSION, delivered_at: NOW }]); await page.goto(path); await page.getByRole("button", { name: "Today", exact: true }).click(); await still(page); },
  "rider-me": async (context, page, path) => { const net = await rider(context, page, [{ ...order("delivered", NOW, ago(40)), rider_id: SESSION }]); net.state.rider = ME; await page.goto(path); await page.getByRole("button", { name: "Me", exact: true }).click(); await still(page); },

  // story 1766, frame s1766f (web's bill-failed.spec B2-1): the server gives no price. "No price yet", one line over the button, Try again.
  "bill-no-price": async (context, page, path) => {
    await setup(context, page, [], { quote: false });
    await context.route("https://test.supabase.co/functions/v1/quote", (r) => r.request().method() === "OPTIONS" ? r.fulfill({ status: 204, headers: CORS }) : r.fulfill({ status: 502, headers: { ...CORS, "content-type": "application/json" }, body: JSON.stringify({ ok: false, error: "quote_unavailable" }) }));
    await page.goto(path); await toBill(page);
    await expect(page.getByTestId("bill-total")).toHaveText("No price yet"); await still(page);
  },
  // story 1775: the price is on its way (the quote has not answered and no fee was loaded). Grey bars stand in the total's place.
  "bill-loading": async (context, page, path) => {
    await setup(context, page, [], { quote: false });
    await context.route("https://test.supabase.co/rest/v1/rpc/delivery_fee_at_v1**", () => { /* never answers */ });
    await context.route("https://test.supabase.co/functions/v1/quote", (r) => { if (r.request().method() === "OPTIONS") return r.fulfill({ status: 204, headers: CORS }); /* the POST never answers */ });
    await page.goto(path); await toBill(page);
    await expect(page.getByTestId("bill-total")).toHaveAttribute("aria-label", "Price loading");
  },
  // story 1227, board CX1: Cancel order on a placed order asks first (web's cancel-sheet.spec)
  "cancel-sheet": async (context, page, path) => {
    await setup(context, page, [order("placed", "2020-01-01T10:01:00Z")]); await page.goto(path);
    await page.getByRole("button", { name: "Cancel order" }).click(); await expect(page.getByRole("dialog", { name: "Cancel this order?" })).toBeVisible(); await still(page); },
  // story 2004: You → Help us improve, one free box (web's help-improve.spec), over the You page as the account state draws it
  "feedback-sheet": async (context, page, path) => {
    const net = await setup(context, page); net.state.phoneUser = true; await page.goto(path);
    await page.getByRole("button", { name: "Account" }).click(); await expect(page.getByTestId("account")).toBeVisible();
    await page.getByRole("button", { name: /^Help us improve/ }).click(); await expect(page.getByRole("dialog", { name: "Help us improve" })).toBeVisible(); await still(page); },
  "admin-not-admin": async (context, page, path) => { await setup(context, page); await page.goto(path); await still(page); },
  "admin-home": async (context, page, path) => { await admin(context, page, path, [order("placed", NOW, ago(3))]); },
  "admin-city": async (context, page, path) => { await admin(context, page, path); await page.getByRole("button", { name: "City", exact: true }).click(); await still(page); },
  "admin-numbers": async (context, page, path) => { await admin(context, page, path, [order("delivered", NOW, ago(50))]); await page.getByRole("button", { name: "Numbers", exact: true }).click(); await still(page); },
  "admin-settings": async (context, page, path) => { await admin(context, page, path); await page.getByRole("button", { name: "Settings", exact: true }).click(); await still(page); },
  "admin-rider-rules": async (context, page, path) => { await admin(context, page, path); await openSetting(page, "Rider rules"); await still(page); },
  "admin-simulator": async (context, page, path) => { await admin(context, page, path); await openSetting(page, "Simulator"); await still(page); },

  "ops-not-allowed": async (context, page, path) => { await setup(context, page, [order("ready", NOW, ago(8))]); await page.goto(path); await still(page); },
  "ops-ready-order": async (context, page, path) => { const net = await setup(context, page, [order("ready", NOW, ago(8))]); net.state.admin = true; await page.goto(path); await still(page); },
};
