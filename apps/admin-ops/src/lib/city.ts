// The admin's city: kitchens, people, invites and riders, with the rules of web origin/main:app/src/lib/admin.ts and lib/validate.ts (ac13c7ab).
// Live builds (the test server): the city is read from the server, each change shows at once and goes to web's own call;
// then the city is read again, so the server's ids and refusals win (a refusal comes back as the line). Picture builds keep
// it in memory.
import type { DishRow, DishChange } from "../screens/AdminMenu";
import { apiClient, liveAdmin } from "@goserve/api-client";

export type Loc = { lat: number; lng: number; at?: string | null };
export type KitchenRow = { id: string; name: string; city: string | null; address: string | null; phone: string | null; pin_codes: string[]; opens_at: string | null; closes_at: string | null; open: boolean; active: boolean; loc: Loc | null };
export type PersonKind = "kitchen" | "rider" | "admin";
export type Person = { kind: PersonKind; user_id: string; email: string | null; kitchen_id: string | null };
export type Invite = { id: string; email: string; kind: PersonKind; kitchen_id: string | null; created_at: string };
export type RiderListRow = { user_id: string; name: string | null; phone: string | null; online: boolean };
export type OffInfo = { by: string | null; at: string };
export type KitchenForm = { name: string; address: string; city: string; phone: string; pins: string; opensAt: string; closesAt: string };
export type City = { kitchens: KitchenRow[]; people: Person[]; invites: Invite[]; riders: RiderListRow[]; dishes: Record<string, DishRow[]>; off: Record<string, OffInfo> };

export const OWNER_EMAIL = "satvik.jain@iitdalumni.com";
export const isOwner = (p: { email: string | null }): boolean => (p.email ?? "").trim().toLowerCase() === OWNER_EMAIL;

/** Pin codes: six digits each, split by commas or spaces; repeats are dropped; anything else is named back. */
export function parsePins(text: string): { pins: string[]; bad: string[] } {
  const pins: string[] = [];
  const bad: string[] = [];
  for (const part of text.split(/[\s,]+/).filter(Boolean)) {
    if (!/^\d{6}$/.test(part)) bad.push(part);
    else if (!pins.includes(part)) pins.push(part);
  }
  return { pins, bad };
}
const len = (s: string, min: number, max: number) => s.trim().length >= min && s.trim().length <= max;
export function kitchenProblem(f: KitchenForm): string | null {
  if (!len(f.name, 2, 60)) return "The kitchen name must be 2 to 60 characters.";
  if (!len(f.address, 5, 200)) return "The address must be 5 to 200 characters.";
  if (!/^[6-9]\d{9}$/.test(f.phone.trim())) return "The phone must be ten digits and start with 6, 7, 8 or 9.";
  const { pins, bad } = parsePins(f.pins);
  if (bad.length) return `Pin codes are six digits. Check: ${bad.join(", ")}`;
  if (pins.length === 0) return "Give the kitchen at least one pin code.";
  if (pins.length > 20) return "A kitchen can have 20 pin codes at most.";
  if (f.opensAt && f.closesAt && f.opensAt === f.closesAt) return "The opening time and the closing time must be different.";
  return null;
}
export const riderProblem = (name: string, phone: string): string | null =>
  name.trim() === "" ? "Type the rider's name." : name.trim().length > 40 ? "The name can be at most 40 characters." : /^[0-9]{10}$/.test(phone.replace(/ /g, "")) ? null : "Type a 10-digit mobile number.";
export const cityCount = (ks: { city?: string | null }[]): number => new Set(ks.map((k) => k.city?.trim().toLowerCase()).filter(Boolean)).size;
export const kitchenLine = (k: { city?: string | null; pin_codes: string[] }, staff: string[], invited: number): string =>
  [k.city?.trim() || "", ...k.pin_codes, ...staff, ...(invited ? [`${invited} invited`] : [])].filter(Boolean).join(" · ") || "No pin code yet";
/** Open (serving), Closed (the switch is off today), Off (taken out of the system). */
export const stateOf = (k: { active: boolean; open: boolean }): "Off" | "Open" | "Closed" => (!k.active ? "Off" : k.open ? "Open" : "Closed");
/** The link an invited person opens. */
export const inviteLink = (kind: PersonKind): string => `goserve.in/${kind}/`;

const seed = (): City => ({
  kitchens: [
    { id: "kitchen-1", name: "Central Hub #1", city: "Patna", address: "Boring Canal Road, Patna", phone: "9811011223", pin_codes: ["800001"], opens_at: "11:00", closes_at: "23:00", open: true, active: true, loc: { lat: 25.612, lng: 85.1215, at: "2026-11-20T06:30:00Z" } },
    { id: "kitchen-2", name: "Kankarbagh Hub #2", city: "Patna", address: "Main Road, Kankarbagh, Patna", phone: "9811033445", pin_codes: ["800020"], opens_at: "11:00", closes_at: "23:00", open: false, active: true, loc: null },
  ],
  people: [
    { kind: "admin", user_id: "admin-1", email: OWNER_EMAIL, kitchen_id: null },
    { kind: "kitchen", user_id: "cook-1", email: "chef@goserve.in", kitchen_id: "kitchen-1" },
    { kind: "rider", user_id: "rider-1", email: "raju@goserve.in", kitchen_id: null },
    { kind: "rider", user_id: "rider-2", email: "amit@goserve.in", kitchen_id: null },
  ],
  invites: [],
  riders: [
    { user_id: "rider-1", name: "Raju Kumar", phone: "9811099887", online: true },
    { user_id: "rider-2", name: "Amit Sharma", phone: "9811055667", online: false },
  ],
  dishes: {
    "kitchen-1": [
      { id: "d1", name: "Veg Thali", price_paise: 12000, category: "Thali", veg: true, available: true },
      { id: "d2", name: "Dal Tadka", price_paise: 9000, category: "Mains", veg: true, available: true },
      { id: "d3", name: "Butter Roti", price_paise: 1500, category: "Breads", veg: true, available: false },
    ],
  },
  off: {},
});
let state = seed();
let n = 0;
const id = (p: string) => `${p}-new-${++n}`;

export const readCity = (): City => state;
export const resetCity = (): void => { state = seed(); n = 0; };
/** A preview or a test starts from its own city (web's set-up for the state it draws). */
export const loadCity = (c: City): void => { state = c; };

const fromForm = (f: KitchenForm) => ({ name: f.name.trim(), city: f.city.trim() || null, address: f.address.trim(), phone: f.phone.trim(), pin_codes: parsePins(f.pins).pins, opens_at: f.opensAt || null, closes_at: f.closesAt || null });
const nameTaken = (name: string, except?: string) => state.kitchens.some((k) => k.id !== except && k.name.trim().toLowerCase() === name.trim().toLowerCase());

// ---- live (web lib/admin.ts) ----
let heard: { changed: () => void; line: (l: string) => void } | null = null;
/** The City screen listens: `changed` after the server's city is read again, `line` when the server refused a change. */
export function listenCity(changed: () => void, line: (l: string) => void): () => void { heard = { changed, line }; return () => { heard = null; }; }
const toLoc = (k: liveAdmin.KitchenRow): Loc | null => (typeof k.lat === "number" && typeof k.lng === "number" ? { lat: k.lat, lng: k.lng, at: k.location_at ?? null } : null);
/** Read the city from the server. Null when it worked, else the line to show (the old city stays). */
export async function loadCityLive(): Promise<string | null> {
  if (!apiClient.live) return null;
  try {
    const [ks, people, invites, riders] = await Promise.all([liveAdmin.listKitchens(), liveAdmin.listPeople(), liveAdmin.listInvites().catch(() => []), liveAdmin.listRiders().catch(() => state.riders)]);
    const kitchens: KitchenRow[] = ks.map((k) => ({ id: k.id, name: k.name, city: k.city ?? null, address: k.address, phone: k.phone, pin_codes: k.pin_codes, opens_at: k.opens_at?.slice(0, 5) ?? null, closes_at: k.closes_at?.slice(0, 5) ?? null, open: k.open, active: k.active, loc: toLoc(k) }));
    const off: Record<string, OffInfo> = {};
    await Promise.all(kitchens.filter((k) => !k.active).map(async (k) => { const o = await liveAdmin.offInfoOf(k.id); if (o) off[k.id] = o; }));
    state = { ...state, kitchens, people: people.map((p) => ({ kind: p.kind, user_id: p.user_id, email: p.email, kitchen_id: p.kitchen_id })), invites: invites.map((i) => ({ id: i.id, email: i.email, kind: i.kind, kitchen_id: i.kitchen_id, created_at: i.created_at })), riders: riders.map((r) => ({ user_id: r.user_id, name: r.name, phone: r.phone, online: r.online })), off };
    return null;
  } catch {
    return "Could not load. Check your connection and try again.";
  }
}
/** Read one kitchen's dishes from the server (the menu page opens). */
export async function loadDishesLive(kid: string): Promise<void> {
  if (!apiClient.live) return;
  try { putDishes(kid, (await liveAdmin.listDishes(kid)).map((d) => ({ id: d.id, name: d.name, price_paise: d.price_paise, category: d.category, veg: d.veg, available: d.available, image_url: d.image_url } as DishRow))); heard?.changed(); } catch { /* the old list stays */ }
}
/** Send a change (live only), then read the city (and the kitchen's dishes) again; a refusal is told. */
function send(run: () => Promise<string | null>, dishesOfKitchen?: string): void {
  if (!apiClient.live) return;
  void run().catch(() => "No connection. Check the network and try again.").then(async (line) => {
    await loadCityLive();
    if (dishesOfKitchen) await loadDishesLive(dishesOfKitchen);
    heard?.changed();
    if (line) heard?.line(line);
  });
}
const toInput = (f: KitchenForm): liveAdmin.KitchenInput => ({ name: f.name.trim(), address: f.address.trim(), city: f.city, phone: f.phone.trim(), pins: parsePins(f.pins).pins, opensAt: f.opensAt, closesAt: f.closesAt });
const liveLoc = (l: Loc): liveAdmin.Loc => ({ lat: l.lat, lng: l.lng, accuracy: null, at: l.at ?? new Date().toISOString() });

/** Each write gives back a line when it is refused, else null. */
export function addKitchen(f: KitchenForm, loc: Loc | null = null): string | null {
  const problem = kitchenProblem(f);
  if (problem) return problem;
  if (nameTaken(f.name)) return "A kitchen with this name already exists.";
  state = { ...state, kitchens: [...state.kitchens, { id: id("kitchen"), ...fromForm(f), open: false, active: true, loc }] };
  send(() => liveAdmin.addKitchen({ ...toInput(f), loc: loc ? liveLoc(loc) : null }));
  return null;
}
export function setKitchenDetails(kid: string, f: KitchenForm): string | null {
  const problem = kitchenProblem(f);
  if (problem) return problem;
  if (nameTaken(f.name, kid)) return "A kitchen with this name already exists.";
  state = { ...state, kitchens: state.kitchens.map((k) => (k.id === kid ? { ...k, ...fromForm(f) } : k)) };
  send(() => liveAdmin.setKitchenDetails(kid, toInput(f)));
  return null;
}
/** The kitchen's place, from its pin map (web setKitchenLocation). */
export function setKitchenLocation(kid: string, loc: Loc): string | null {
  if (!state.kitchens.some((k) => k.id === kid)) return "That kitchen is gone.";
  state = { ...state, kitchens: state.kitchens.map((k) => (k.id === kid ? { ...k, loc } : k)) };
  send(() => liveAdmin.setKitchenLocation(kid, liveLoc(loc)));
  return null;
}
/** Remove = off, not deleted: customers stop seeing it, its staff and invites are taken off, it stays in the list. */
export function removeKitchen(kid: string, by: string | null, at: string): string | null {
  state = {
    ...state,
    kitchens: state.kitchens.map((k) => (k.id === kid ? { ...k, active: false, open: false } : k)),
    people: state.people.filter((p) => !(p.kind === "kitchen" && p.kitchen_id === kid)),
    invites: state.invites.filter((i) => !(i.kind === "kitchen" && i.kitchen_id === kid)),
    off: { ...state.off, [kid]: { by, at } },
  };
  send(() => liveAdmin.removeKitchen(kid));
  return null;
}
export function turnKitchenOn(kid: string): string | null {
  const { [kid]: _gone, ...off } = state.off;
  state = { ...state, kitchens: state.kitchens.map((k) => (k.id === kid ? { ...k, active: true } : k)), off };
  send(() => liveAdmin.turnKitchenOn(kid));
  return null;
}
/** A new person is always an invite here: nobody has an account in the native mock. */
export function addPerson(email: string, kind: PersonKind, kitchenId: string | null, rider: { name: string; phone: string } | undefined, at: string): { error: string | null; invited: boolean } {
  const e = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return { error: "Type a full email address.", invited: false };
  if (kind === "kitchen" && !kitchenId) return { error: "Pick a role, and a kitchen for kitchen staff.", invited: false };
  if (kind === "rider") { const p = riderProblem(rider?.name ?? "", rider?.phone ?? ""); if (p) return { error: p, invited: false }; }
  if (state.people.some((p) => p.email === e) || state.invites.some((i) => i.email === e)) return { error: "This person is already on the list.", invited: false };
  state = { ...state, invites: [...state.invites, { id: id("invite"), email: e, kind, kitchen_id: kind === "kitchen" ? kitchenId : null, created_at: at }] };
  send(async () => (await liveAdmin.addPerson(e, kind, kitchenId, rider)).error);   // the server adds an account at once, or keeps an invite (story 968)
  return { error: null, invited: true };
}
export function cancelInvite(iid: string): string | null {
  state = { ...state, invites: state.invites.filter((i) => i.id !== iid) };
  send(() => liveAdmin.cancelInvite(iid));
  return null;
}
export function removePerson(p: Person): string | null {
  if (p.kind === "admin" && isOwner(p)) return "The owner account cannot be removed.";
  if (p.kind === "admin" && state.people.filter((x) => x.kind === "admin").length === 1) return "This is the last admin. Add another admin first.";
  state = { ...state, people: state.people.filter((x) => x.user_id !== p.user_id), riders: state.riders.filter((r) => r.user_id !== p.user_id) };
  send(() => liveAdmin.removePerson(p));
  return null;
}
export function setRiderDetails(user: string, name: string, phone: string): string | null {
  const problem = riderProblem(name, phone);
  if (problem) return problem;
  state = { ...state, riders: state.riders.map((r) => (r.user_id === user ? { ...r, name: name.trim(), phone: phone.replace(/ /g, "") } : r)) };
  send(() => liveAdmin.setRiderDetails(user, name, phone));
  return null;
}
export const dishesOf = (kid: string): DishRow[] => state.dishes[kid] ?? [];
const putDishes = (kid: string, ds: DishRow[]) => { state = { ...state, dishes: { ...state.dishes, [kid]: ds } }; };
export const saveDish = (kid: string, did: string, change: DishChange): void => { putDishes(kid, dishesOf(kid).map((d) => (d.id === did ? { ...d, ...change } : d))); send(() => liveAdmin.setDish(did, change as liveAdmin.DishChange), kid); };
export const deleteDish = (kid: string, did: string): void => { putDishes(kid, dishesOf(kid).filter((d) => d.id !== did)); send(() => liveAdmin.deleteDish(did), kid); };
export function addDish(kid: string, d: Omit<DishRow, "id">): string | null {
  if (dishesOf(kid).some((x) => x.name.trim().toLowerCase() === d.name.trim().toLowerCase())) return "This kitchen already has a dish with this name.";
  putDishes(kid, [...dishesOf(kid), { ...d, id: id("dish") }]);
  send(() => liveAdmin.addDish({ kitchenId: kid, name: d.name, paise: d.price_paise, veg: d.veg !== false, category: d.category ?? "", description: (d as { description?: string }).description }), kid);
  return null;
}
