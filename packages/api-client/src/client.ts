import {
  MenuItem,
  Order,
  OrderStatus,
  KDSTicket,
  RiderProfile,
  RiderDutyStatus,
  BroadcastOffer,
  HubMetrics,
  StockStatus,
  DeliveryAddress,
  OrderItem,
  PaymentMethod,
  PricingBreakdown,
  webStatus,
} from "@goserve/domain-models";
import { isPincodeServiceable, calculateCartPricing } from "@goserve/validation";
import { generateShortId, generateUUID } from "@goserve/shared-utils";
import {
  MOCK_MENU_ITEMS,
  MOCK_DELIVERY_ADDRESS,
  MOCK_USER,
  MOCK_ACTIVE_RIDER,
  MOCK_HUB_METRICS,
} from "./mockData";
import { realtimeBus } from "./realtimeBus";
import { closedWordsOf, openTextOf, fetchQuote, placeOrder, renewSession, saveProfile, type PlacedOrder, type Quote } from "./liveOrder";
import { ensureCustomerSession, watchSignOut, whoIsSignedIn, type Who } from "./liveAuth";
import { cancelMyOrder, fetchOrders, fetchRiderCard, readEta, rereadEvery, rowToOrder, watchOrders, type Eta, type OrderRow, type RiderCard, type Scope } from "./liveOrders";
import { listTodayOrders, adminCancelOrder, dayNumbers as readDayNumbers } from "./liveAdmin";
import { changeStatus, declineOrder, riderMoneyNotCollected, riderRefused, sayArriving, setDishAvailable, setRiderOnline } from "./liveStaff";
import { chooseKitchen, ensureSession, fetchDoorMethods, fetchKitchens, readFee, readSupportPhone, type LoadedFee, fetchMenuRows, keepSessionIn, liveOn, loadMenu, MENU_KEY, kitchenNameOf, menuKitchenId, shownArea, copyOf, kitchenNamesOf, type MenuCopy, type Area, type Dish, type KeyValue } from "./live";

/** The server's bill (POST /quote) as the apps' PricingBreakdown, in rupees. What the server took off is the one discount row. */
export const quoteToPricing = (q: Quote): PricingBreakdown => {
  const itemTotal = q.item_total_paise / 100, deliveryFee = q.fees.delivery_paise / 100, packagingFee = q.fees.packaging_paise / 100;
  const gstAmount = q.tax_mode === "exclusive" ? q.tax_paise / 100 : 0, grandTotal = q.to_pay_paise / 100;
  const discountAmount = Math.max(0, Math.round((itemTotal + deliveryFee + packagingFee + gstAmount - grandTotal) * 100) / 100);
  return { itemTotal, deliveryFee, packagingFee, platformFee: 0, gstAmount, tipAmount: 0, discountAmount, appliedCoupon: q.coupon?.code, grandTotal };
};
/** The bill as the server priced it, or why there is none ("offline": no internet; "server": reached, no price). */
export type LiveQuote = { ok: true; pricing: PricingBreakdown; paise: number } | { ok: false; failure: "offline" | "server"; error: string; message?: string };   // message: the quote's own words (S26a)

/** The server's placed order as the apps' Order: the bill the server keeps, the lines the customer had. */
export const placedToOrder = (o: PlacedOrder, p: { items: OrderItem[]; address: DeliveryAddress; phone: string; name: string; note: string; paymentMethod: PaymentMethod; pricing: PricingBreakdown }): Order => ({
  id: o.id, displayId: o.id.slice(0, 8), customerId: "", customerName: p.name, customerPhone: p.phone, address: { ...p.address, contactPhone: p.phone, deliveryInstructions: p.note },
  items: p.items, pricing: { ...p.pricing, grandTotal: o.total_paise / 100 }, status: "confirmed", paymentMethod: p.paymentMethod, paymentStatus: "pending",
  createdAt: o.updated_at, estimatedDeliveryTime: "",
});

/** A dish of the server (menu_items) as the apps' MenuItem. The server keeps paise; a sold-out dish stays, marked (story 619). */
export const dishToMenuItem = (d: Dish): MenuItem => ({
  id: d.id, name: d.name, category: d.category ?? "Dishes", price: d.price_paise / 100, description: d.description ?? "", portionDetails: "",
  isVeg: d.veg === true, imageUrl: d.image_url ?? "", rating: 0, ratingCount: 0, stockStatus: d.available === false ? "sold_out" : "in_stock", prepTimeMinutes: 0,
});

export class GoServeApiClient {
  private menu: MenuItem[] = [...MOCK_MENU_ITEMS];
  // Live data (the test server) when the build carries it and it is not a picture build; else the sample data below.
  readonly live: boolean = liveOn();
  private store: KeyValue | null = null;
  private place: { pin: string; from?: { lat: number; lng: number } } | null = null;
  private area: Area | null = null;
  private fee: LoadedFee | null = null;
  // Live: the customer's orders as last read or heard, the people listening to one order, and the one watch on the session.
  private mine = new Map<string, Order>();
  private hear = new Map<string, Set<(o: Order) => void>>();
  private stopWatch: (() => void) | null = null;
  // Live staff: whose orders this phone works on (the kitchen's, or the rider's own), and the watch that tells the screens.
  private staff: Scope | null = null;
  private stopStaff: (() => void) | null = null;
  private heard(r: OrderRow): Order {
    const o = rowToOrder(r, this.mine.get(r.id));
    this.mine.set(r.id, o);
    this.hear.get(r.id)?.forEach((f) => f(o));
    return o;
  }
  private async readMine(): Promise<Order[]> {
    const uid = await ensureSession();
    return (await fetchOrders({ column: "session_id", value: uid })).map((r) => this.heard(r));
  }
  /** Web lib/live.ts: one watch on the session's orders, with a read when it (re)joins and every 30 s under it. */
  private async watchMine(): Promise<void> {
    if (this.stopWatch) return;
    this.stopWatch = () => {};
    const uid = await ensureSession();
    const reload = async () => { await this.readMine(); };
    const stopChannel = watchOrders({ column: "session_id", value: uid }, (r) => { this.heard(r); }, { onReady: () => void reload().catch(() => {}), onDown: () => void reload().catch(() => {}) });
    const stopTimer = rereadEvery(reload);
    this.stopWatch = () => { stopChannel(); stopTimer(); };
  }

  /** The app's saved values: the sign-in and the menu's saved copy live there. Call once at start. */
  useStore(store: KeyValue): void {
    this.store = store;
    if (!this.live) return;
    keepSessionIn(store);
    void ensureSession().catch(() => {});   // web App.tsx: the app opens with a login (a guest's when nobody signed in), so every call says who asks
  }
  // Story 1586: the customer's sign-in ended. The app shows the wall; the bag and the draft stay.
  private ended = new Set<() => void>();
  /** Live: who holds the phone. With the sample data: the onboarding decides, so null. */
  async signedIn(): Promise<Who | null> { return this.live ? whoIsSignedIn().catch(() => ({ signedIn: false, phone: null, name: null, email: null })) : null; }
  /** Hear the sign-in end (a refused order, or a sign out on another device). */
  onSessionEnded(f: () => void): () => void {
    this.ended.add(f);
    const stop = this.live ? watchSignOut(f) : () => {};
    return () => { this.ended.delete(f); stop(); };
  }
  /** A screen found the sign-in ended (web sessionEnded): the wall shows, a guest login is made behind it. */
  sessionEnded(): void { this.ended.forEach((f) => f()); if (this.live) void ensureSession().catch(() => {}); }

  /** The place the food goes to: it decides the kitchen, and so the menu (web resolveArea). */
  setPlace(pin: string, from?: { lat: number; lng: number }): void {
    if (this.place?.pin === pin && this.place.from?.lat === from?.lat && this.place.from?.lng === from?.lng) return;
    this.place = { pin, from }; this.area = null;
  }
  /** Which kitchen serves the place now: live, from the server's kitchens; else the sample kitchen when the pin is served. */
  async getArea(): Promise<Area> {
    if (!this.place) return { kind: "none" };
    if (!this.live) return isPincodeServiceable(this.place.pin) ? { kind: "ok", kitchen: { id: "k1", name: "GoServe Central Patna", pin_codes: [this.place.pin], lat: null, lng: null, open: true, active: true } } : { kind: "none" };
    this.area = chooseKitchen(await fetchKitchens(), this.place.pin, this.place.from);
    return this.area;
  }
  private orders: Map<string, Order> = new Map();
  private rider: RiderProfile = { ...MOCK_ACTIVE_RIDER };
  private hubMetrics: HubMetrics = { ...MOCK_HUB_METRICS };

  constructor() {
    this.seedInitialOrders();

    // Cross-app state synchronization across tabs & runtimes
    realtimeBus.subscribe<Order>("ops:refresh", (order) => {
      if (order && order.id) {
        this.orders.set(order.id, order);
      }
    });
  }

  private seedInitialOrders() {
    // Seed one completed order for history
    const pastOrder: Order = {
      id: "ord-seed-1",
      displayId: "GS-8921",
      customerId: MOCK_USER.id,
      customerName: MOCK_USER.name,
      customerPhone: MOCK_USER.phone,
      address: MOCK_DELIVERY_ADDRESS,
      items: [
        {
          id: "item-1",
          menuItemId: "item-1",
          name: "Classic Rajma Chawal Bowl",
          price: 139,
          quantity: 2,
          isVeg: true,
          totalItemPrice: 278,
        },
        {
          id: "item-6",
          menuItemId: "item-6",
          name: "Hot Gulab Jamun (2 pcs)",
          price: 49,
          quantity: 1,
          isVeg: true,
          totalItemPrice: 49,
        },
      ],
      pricing: calculateCartPricing([
        {
          id: "item-1",
          menuItemId: "item-1",
          name: "Classic Rajma Chawal Bowl",
          price: 139,
          quantity: 2,
          isVeg: true,
          totalItemPrice: 278,
        },
        {
          id: "item-6",
          menuItemId: "item-6",
          name: "Hot Gulab Jamun (2 pcs)",
          price: 49,
          quantity: 1,
          isVeg: true,
          totalItemPrice: 49,
        },
      ]),
      status: "delivered",
      paymentMethod: "upi_intent",
      paymentStatus: "success",
      paymentTxnId: "TXN_UPI_98234",
      createdAt: new Date(Date.now() - 3600 * 1000 * 24).toISOString(),
      estimatedDeliveryTime: "14 mins",
      actualDeliveryTime: "12 mins",
      riderId: MOCK_ACTIVE_RIDER.id,
      riderName: MOCK_ACTIVE_RIDER.name,
      riderPhone: MOCK_ACTIVE_RIDER.phone,
      rating: 5,
    };
    this.orders.set(pastOrder.id, pastOrder);
  }

  // --- Customer APIs ---

  async checkServiceability(pincode: string): Promise<{ isServiceable: boolean; estimatedMinutes: number }> {
    const isServiceable = isPincodeServiceable(pincode);
    return {
      isServiceable,
      estimatedMinutes: isServiceable ? 14 : 0,
    };
  }

  /** The door methods Admin has on (web payment_methods_on), cash first. The sample data has both on. */
  async getDoorMethods(): Promise<("cash" | "upi_door")[]> {
    return this.live ? fetchDoorMethods() : ["cash", "upi_door"];
  }
  /** The serving kitchen's phone (live), for Call the kitchen. */
  kitchenPhone(): string | null { return this.live && this.area?.kind === "ok" ? this.area.kitchen.phone ?? null : null; }
  /** The support number (live; read only by a signed-in phone, web supportPhone). */
  async supportPhone(): Promise<string | null> { return this.live ? readSupportPhone().catch(() => null) : null; }
  /** The order's minutes from the server (live, web readEta; FND-0178). With the sample data: none, so null. */
  async eta(orderId: string): Promise<Eta | null> { return this.live ? readEta(orderId).catch(() => null) : null; }
  /** The rider on this order, name and phone (live, web fetchRiderCard; FND-0178). With the sample data: none, so null. */
  async riderCard(orderId: string): Promise<RiderCard | null> { return this.live ? fetchRiderCard(orderId).catch(() => null) : null; }
  /** The name of the place's kitchen, open or closed, once known (live, web App.tsx 1002); null keeps the screen's own. */
  kitchenName(): string | null {
    return this.live ? kitchenNameOf(this.area) : null;
  }
  /** S29c: each kitchen's name by id, for the orders list (live only; null when not live or the read failed). */
  kitchenNames(): Promise<Record<string, string> | null> { return this.live ? kitchenNamesOf() : Promise.resolve(null); }
  /** S25b: the menu's "Open till" words for the place's kitchen; none when not live. */
  openText(now: Date = new Date()): string { return this.live ? openTextOf(this.area, now) : ""; }
  /** The closed kitchen's words for the menu (live, web closedCopy); null while it is open or unknown (S17c). */
  closedWords(now: Date = new Date()): { main: string; sub: string } | null {
    return this.live ? closedWordsOf(shownArea(this.area, now)) : null;   // S17f-3: closing time closes the menu with no new read
  }

  /** Live staff: the kitchen this phone works in (web scopeFor), or the rider's own jobs (riderScope). */
  useStaffScope(scope: Scope | null): void {
    if (this.staff?.column === scope?.column && this.staff?.value === scope?.value) return;
    this.stopStaff?.(); this.stopStaff = null;
    this.staff = scope;
  }
  private async staffOrders(): Promise<Order[]> {
    if (!this.staff) return [];
    const rows = await fetchOrders(this.staff);
    if (!this.stopStaff) {   // web lib/live.ts: one watch, a read when it joins, a read every 30 s; each change tells the screens (the bus the stand-in uses)
      const tell = () => realtimeBus.publish("ops:refresh", null);
      const stopChannel = watchOrders(this.staff, (r) => { this.mine.set(r.id, rowToOrder(r, this.mine.get(r.id))); tell(); }, { onReady: tell, onDown: tell, onGone: tell });
      const stopTimer = rereadEvery(async () => tell());
      this.stopStaff = () => { stopChannel(); stopTimer(); };
    }
    return rows.map((r) => { const o = rowToOrder(r, this.mine.get(r.id)); this.mine.set(r.id, o); return o; });
  }

  private stopAdmin: (() => void) | null = null;
  /** Live admin (web listTodayOrders): today's orders and every live order of an older day, across kitchens, read again every 30 s. */
  async getAdminOrders(): Promise<Order[]> {
    if (!this.live) return this.getKitchenOrders();
    const rows = await listTodayOrders();
    if (!this.stopAdmin) this.stopAdmin = rereadEvery(async () => realtimeBus.publish("ops:refresh", null));
    return rows.map((r) => rowToOrder({ ...r, session_id: "", items: r.items.map((i) => ({ menu_item_id: i.name, name: i.name, qty: i.qty, price_paise: i.price_paise ?? 0, extras_paise: i.extras_paise })) } as OrderRow, this.mine.get(r.id)));
  }
  /** The admin cancels with a reason (rpc cancel_order). Throws the line. */
  async adminCancel(orderId: string, reason: string): Promise<void> {
    if (!this.live) return this.cancelOrder(orderId, reason);
    const line = await adminCancelOrder(orderId, reason);
    if (line) throw new Error(line);
  }
  /** Live: the day's numbers per kitchen, rupees. Null with the sample data (the screen counts its own). */
  async getDayNumbers(): Promise<{ kitchen_id: string; kitchen_name: string; orders: number; delivered: number; cancelled: number; cash: number }[] | null> {
    if (!this.live) return null;
    return (await readDayNumbers()).map((r) => ({ kitchen_id: r.kitchen_id, kitchen_name: r.kitchen_name, orders: r.orders, delivered: r.delivered, cancelled: r.cancelled, cash: Number(r.cash_paise) / 100 }));
  }

  /** Story 1775: the delivery fee as the app loaded it (rupees), shown until the price comes; null with the sample data or no answer. */
  async loadFee(): Promise<number | null> {
    if (!this.live) return null;
    this.fee = await readFee();
    return this.fee ? this.fee.amount_paise / 100 : null;
  }
  /** Story 588: the server's bill for these dishes at this place (live only). Story 995: with no code, the question is "no coupon". */
  async quote(items: OrderItem[], code?: string): Promise<LiveQuote> {
    const area = this.area ?? (await this.getArea());
    if (area.kind !== "ok" || !this.place) return { ok: false, failure: "server", error: "not_served" };
    const r = await fetchQuote({ kitchenId: area.kitchen.id, pin: this.place.pin, items: items.map((i) => ({ menu_item_id: i.menuItemId, qty: i.quantity })), code: code ?? null, none: !code, feeAsOf: this.fee?.as_of ?? null });
    return r.ok ? { ok: true, pricing: quoteToPricing(r.quote), paise: r.quote.to_pay_paise } : { ok: false, failure: r.error === "network" ? "offline" : "server", error: r.error, message: r.message };
  }
  /** Place the order on the server (web App.tsx place): a real sign-in, the profile the kitchen and the rider read, then
   *  POST /orders with the price the customer saw and one key per bag. Throws PlaceError, PriceChanged or SessionEnded. */
  async placeLive(p: { items: OrderItem[]; address: DeliveryAddress; phone: string; name: string; note: string; expectedPaise: number; key: string; code?: string; paymentMethod: PaymentMethod; pricing: PricingBreakdown }): Promise<Order> {
    const area = this.area ?? (await this.getArea());
    const pin = this.place?.pin ?? p.address.pincode;
    const text = [p.address.houseNumber, p.address.streetName].filter(Boolean).join(", ");
    const profile = { name: p.name, phone: p.phone, address: text, pin };
    const uid = await ensureCustomerSession();
    if (!(await saveProfile(uid, profile))) throw new Error("Could not save your details. Try again.");
    if (area.kind !== "ok") throw new Error("Choose where the food goes first.");
    const { order } = await placeOrder({
      kitchenId: area.kitchen.id, pin, items: p.items.map((i) => ({ menu_item_id: i.menuItemId, qty: i.quantity })), address: text, key: p.key, expectedPaise: p.expectedPaise,
      feeAsOf: this.fee?.as_of ?? null, code: p.code ?? null, none: !p.code, drop: { lat: p.address.location.latitude, lng: p.address.location.longitude }, instructions: p.note,
    }, { renew: async () => { const r = await renewSession(true); return r === "same" || (r === "guest" && await saveProfile(await ensureCustomerSession(), profile)); } });
    const placed = placedToOrder(order, p);
    this.mine.set(placed.id, placed);
    return placed;
  }

  /** S17f-2: the kitchen whose menu is open, to watch live (web areaKitchenId). None when not live or no kitchen yet. */
  watchedKitchen(): string | null { return this.live ? menuKitchenId(this.area) : null; }
  /** W9: the open kitchen's id and hours, for the nudge watch. None when not live or no kitchen serves the place. */
  kitchenHours(): { id: string; hours: { open: boolean; active: boolean; opensAt: string | null; closesAt: string | null } } | null {
    const a = this.live ? this.area : null;
    return a?.kind === "ok" ? { id: a.kitchen.id, hours: { open: a.kitchen.open, active: a.kitchen.active, opensAt: a.kitchen.opens_at ?? null, closesAt: a.kitchen.closes_at ?? null } } : null;
  }
  /** S17f-2 (web App.tsx 484-488): the kitchen changed: read the area and its menu again. A failed area read throws and keeps the
   *  last area, so the screen keeps its menu. */
  async rereadMenu(): Promise<MenuItem[]> { await this.getArea(); return this.getMenu(); }

  /** S25a: the last live menu read was the saved copy (web's banner, MenuScreen.tsx 126). */
  private copy: MenuCopy = { fromCache: false, slow: false };
  menuCopy(): MenuCopy { return this.live ? this.copy : { fromCache: false, slow: false }; }
  /** onLater: web loadMenu's second read landed after the first answer (story 930); the screen takes the new menu. */
  async getMenu(onLater?: (items: MenuItem[]) => void): Promise<MenuItem[]> {
    if (!this.live) return [...this.menu];
    if (this.staff?.column === "kitchen_id") return (await fetchMenuRows(this.staff.value)).map(dishToMenuItem);   // the kitchen's own dishes (web KitchenTools)
    // Live: the menu of the kitchen that serves the place, with web's saved copy per kitchen (story 48, 930). A closed kitchen's
    // menu loads too (web App.tsx 1012; the menu shows it in grey with no Add, story 1160).
    const id = menuKitchenId(this.area ?? (await this.getArea()));
    if (!id) return [];
    const store = this.store ?? { getItem: () => null, setItem: () => {}, removeItem: () => {} };
    const got = await loadMenu(() => fetchMenuRows(id), store, `${MENU_KEY}.${id}`, { onLater: (m) => { this.copy = copyOf(m); onLater?.(m.dishes.map(dishToMenuItem)); } });
    this.copy = copyOf(got);
    return got.dishes.map(dishToMenuItem);
  }

  async createOrder(payload: {
    items: OrderItem[];
    address: DeliveryAddress;
    paymentMethod: PaymentMethod;
    tipAmount?: number;
    couponCode?: string;
  }): Promise<Order> {
    const pricing = calculateCartPricing(payload.items, payload.tipAmount, payload.couponCode);
    const orderId = generateUUID();
    const displayId = generateShortId();

    const newOrder: Order = {
      id: orderId,
      displayId,
      customerId: MOCK_USER.id,
      customerName: payload.address.contactName || MOCK_USER.name,
      customerPhone: payload.address.contactPhone,
      address: payload.address,
      items: payload.items,
      pricing,
      status: "confirmed",
      paymentMethod: payload.paymentMethod,
      paymentStatus: "success",
      paymentTxnId: `TXN_${Date.now()}`,
      createdAt: new Date().toISOString(),
      estimatedDeliveryTime: "14 mins",
    };

    this.orders.set(orderId, newOrder);

    // Broadcast event across monorepo apps
    realtimeBus.publish(`order:${orderId}`, newOrder);
    realtimeBus.publish("kitchen:new_order", newOrder);
    realtimeBus.publish("ops:refresh", newOrder);

    // Track Kitchen auto-progression in Mock Mode if not cancelled by active apps
    // An order moves only when the kitchen and the rider move it, as on web. The self-moving demo is opt-in (?demo=1 on a web build).
    if (this.demoAutopilot) this.scheduleMockProgression(orderId);

    return newOrder;
  }

  async getOrderById(orderId: string): Promise<Order | undefined> {
    return this.orders.get(orderId);
  }

  async getCustomerOrders(): Promise<Order[]> {
    if (this.live) return this.readMine();
    return Array.from(this.orders.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  subscribeToOrder(orderId: string, callback: (order: Order) => void): () => void {
    if (!this.live) return realtimeBus.subscribe<Order>(`order:${orderId}`, callback);
    const set = this.hear.get(orderId) ?? new Set();
    set.add(callback);
    this.hear.set(orderId, set);
    void this.watchMine().catch(() => {});
    return () => {
      set.delete(callback);
      if (set.size === 0) this.hear.delete(orderId);
      if (this.hear.size === 0 && this.stopWatch) { this.stopWatch(); this.stopWatch = null; }
    };
  }

  // --- Kitchen APIs ---

  /** Every order of the kitchen, in any status (the kitchen screen needs Ready, Delivered and Cancelled too). */
  // ponytail: the mock has one kitchen, so this is every order; filter by kitchen id when there is a second one.
  async getKitchenOrders(): Promise<Order[]> {
    if (this.live) return this.staffOrders();
    return Array.from(this.orders.values());
  }

  async getKitchenTickets(): Promise<KDSTicket[]> {
    const active = Array.from(this.orders.values()).filter(
      (o) => o.status === "confirmed" || o.status === "kitchen_accepted" || o.status === "preparing"
    );

    return active.map((o) => ({
      orderId: o.id,
      displayId: o.displayId,
      receivedAt: o.createdAt,
      targetReadyAt: new Date(new Date(o.createdAt).getTime() + 8 * 60 * 1000).toISOString(),
      status: o.status,
      items: o.items.map((i) => ({
        ...i,
        isPrepared: o.status === "ready_for_pickup",
        station: "curry",
      })),
    }));
  }

  async updateTicketStatus(orderId: string, status: OrderStatus): Promise<void> {
    if (this.live) {   // web changeStatus: POST /order-actions with the staff's own login; the watch brings the new row
      const to = webStatus(status);
      if (!to) throw new Error("Something went wrong. Please try again.");
      await changeStatus(orderId, to);
      return;
    }
    this.cancelMockProgression(orderId);
    const order = this.orders.get(orderId);
    if (!order) return;

    order.status = status;
    if (status === "ready_for_pickup") {
      order.riderId = this.rider.id;
      order.riderName = this.rider.name;
      order.riderPhone = this.rider.phone;
    }

    this.orders.set(orderId, order);
    realtimeBus.publish(`order:${orderId}`, order);
    realtimeBus.publish("kitchen:queue_changed", null);
    realtimeBus.publish("ops:refresh", order);

    if (status === "ready_for_pickup") {
      // Trigger rider broadcast
      realtimeBus.publish("rider:broadcast", {
        tripId: `trip-${orderId}`,
        orderId: order.id,
        displayId: order.displayId,
        hubName: "GoServe Central Patna",
        hubAddress: "Plot 12, Main Vikas Marg",
        hubLocation: { latitude: 28.6304, longitude: 77.2777 },
        customerName: order.customerName,
        customerAddress: order.address.streetName,
        customerLocation: order.address.location,
        pickupDistanceKm: 0.8,
        deliveryDistanceKm: 1.4,
        estimatedEarnings: 45,
        itemCount: order.items.length,
        expiresInSeconds: 15,
      });
    }
  }

  async cancelOrder(orderId: string, reason?: string): Promise<void> {
    if (this.live && this.staff?.column === "kitchen_id" && reason !== undefined) { await declineOrder(orderId, reason); return; }   // story 934: the kitchen declines with a reason
    if (this.live && this.staff?.column === "rider_id") { if (!(await riderRefused(orderId))) throw new Error("Could not save. Try again."); return; }   // the rider: refused or not there
    if (this.live) {   // the customer's cancel (web App.tsx cancelOrder); a refusal throws CancelError with our line
      const row = await cancelMyOrder(orderId);
      if (row) this.heard(row);
      return;
    }
    this.cancelMockProgression(orderId);
    const order = this.orders.get(orderId);
    if (!order) return;

    order.status = "cancelled";
    order.cancellationReason = reason;
    this.orders.set(orderId, order);
    realtimeBus.publish(`order:${orderId}`, order);
    realtimeBus.publish("kitchen:queue_changed", null);
    realtimeBus.publish("ops:refresh", order);
  }

  async setDishStock(dishId: string, stockStatus: StockStatus): Promise<void> {
    if (this.live) { const failed = await setDishAvailable(dishId, stockStatus !== "sold_out"); if (failed) throw new Error(failed); return; }
    const item = this.menu.find((m) => m.id === dishId);
    if (item) {
      item.stockStatus = stockStatus;
      realtimeBus.publish("menu:updated", this.menu);
    }
  }

  // --- Rider APIs ---

  async getRiderProfile(): Promise<RiderProfile> {
    return { ...this.rider };
  }

  /** Story 1319 (live): the food was handed over, the money did not come; the order is delivered with the money-due mark. */
  async moneyNotCollected(orderId: string, reason: string, note: string | null): Promise<void> {
    if (!this.live) return this.updateTripStatus(orderId, "delivered");
    const failed = await riderMoneyNotCollected(orderId, reason, note);
    if (failed) throw new Error(failed);
  }

  async setRiderDuty(status: RiderDutyStatus): Promise<RiderProfile> {
    if (this.live) {   // web setOnline: the rider's own row
      const uid = this.staff?.column === "rider_id" ? this.staff.value : null;
      if (!uid || !(await setRiderOnline(uid, status === "online"))) throw new Error("Could not change your status. Try again.");
      return { ...this.rider, dutyStatus: status };
    }
    this.rider.dutyStatus = status;
    return { ...this.rider };
  }

  /** The rider's jobs: orders ready for pick up or with the rider, plus those delivered today. */
  // ponytail: the mock has one rider, so this is every such order; filter by rider id when there is a second one.
  async getRiderJobs(): Promise<Order[]> {
    if (this.live) return this.staffOrders();   // web lib/live.ts for a rider: today, the admin's past days, every live job and every cash not yet handed over
    const live: OrderStatus[] = ["ready_for_pickup", "rider_assigned", "out_for_delivery", "arriving"];
    const today = new Date().toDateString();
    const day = (o: Order) => {
      const at = new Date(o.actualDeliveryTime ?? "");   // an old row may hold words ("12 mins"), not a time
      return (isNaN(at.getTime()) ? new Date(o.createdAt) : at).toDateString();
    };
    return Array.from(this.orders.values()).filter((o) => live.includes(o.status) || (o.status === "delivered" && day(o) === today));
  }

  async updateTripStatus(orderId: string, status: OrderStatus, method?: string): Promise<void> {
    if (this.live) {   // web: arriving is its own event; every other step is changeStatus (delivered carries how the customer paid, story 1262)
      if (status === "arriving") { await sayArriving(orderId); return; }
      const to = webStatus(status);
      if (!to) throw new Error("Something went wrong. Please try again.");
      await changeStatus(orderId, to, status === "delivered" ? method : undefined);
      return;
    }
    this.cancelMockProgression(orderId);
    const order = this.orders.get(orderId);
    if (!order) return;

    order.status = status;
    if (status === "delivered") {
      order.actualDeliveryTime = new Date().toISOString();   // a time, as the kitchen and rider screens read it (was the words "13 mins")
      this.rider.completedTripsToday += 1;
      this.rider.totalEarningsToday += 45;
    }

    this.orders.set(orderId, order);
    realtimeBus.publish(`order:${orderId}`, order);
    realtimeBus.publish("ops:refresh", order);
  }

  // --- Admin APIs ---

  async getHubMetrics(): Promise<HubMetrics> {
    return {
      ...this.hubMetrics,
      totalOrdersToday: this.orders.size + 83,
    };
  }

  /** Off: the kitchen and rider apps move an order. On: one app alone shows the whole trip by itself (a demo, like web's DemoBar). */
  demoAutopilot: boolean = typeof window !== "undefined" && !!(window as any).location?.search && new URLSearchParams((window as any).location.search).get("demo") === "1";
  private pendingMockTimers: Map<string, any[]> = new Map();

  private cancelMockProgression(orderId: string) {
    const timers = this.pendingMockTimers.get(orderId);
    if (timers) {
      timers.forEach((t) => clearTimeout(t));
      this.pendingMockTimers.delete(orderId);
    }
  }

  // --- Simulated progression helper ---
  private scheduleMockProgression(orderId: string) {
    this.cancelMockProgression(orderId);
    const timers: any[] = [];

    // 4 seconds: Kitchen preparing
    timers.push(
      setTimeout(() => {
        const order = this.orders.get(orderId);
        if (order && order.status === "confirmed") {
          order.status = "preparing";
          this.orders.set(orderId, order);
          realtimeBus.publish(`order:${orderId}`, order);
          realtimeBus.publish("kitchen:queue_changed", null);
          realtimeBus.publish("ops:refresh", order);
        }
      }, 4000)
    );

    // 9 seconds: Rider assigned & out for delivery
    timers.push(
      setTimeout(() => {
        const order = this.orders.get(orderId);
        if (order && order.status === "preparing") {
          order.status = "out_for_delivery";
          order.riderId = this.rider.id;
          order.riderName = this.rider.name;
          order.riderPhone = this.rider.phone;
          this.orders.set(orderId, order);
          realtimeBus.publish(`order:${orderId}`, order);
          realtimeBus.publish("ops:refresh", order);
        }
      }, 9000)
    );

    // 16 seconds: Arriving
    timers.push(
      setTimeout(() => {
        const order = this.orders.get(orderId);
        if (order && order.status === "out_for_delivery") {
          order.status = "arriving";
          this.orders.set(orderId, order);
          realtimeBus.publish(`order:${orderId}`, order);
          realtimeBus.publish("ops:refresh", order);
        }
      }, 16000)
    );

    this.pendingMockTimers.set(orderId, timers);
  }
}

export const apiClient = new GoServeApiClient();
