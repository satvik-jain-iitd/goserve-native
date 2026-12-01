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

export class GoServeApiClient {
  private menu: MenuItem[] = [...MOCK_MENU_ITEMS];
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

  async getMenu(): Promise<MenuItem[]> {
    return [...this.menu];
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
    return Array.from(this.orders.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  subscribeToOrder(orderId: string, callback: (order: Order) => void): () => void {
    return realtimeBus.subscribe<Order>(`order:${orderId}`, callback);
  }

  // --- Kitchen APIs ---

  /** Every order of the kitchen, in any status (the kitchen screen needs Ready, Delivered and Cancelled too). */
  // ponytail: the mock has one kitchen, so this is every order; filter by kitchen id when there is a second one.
  async getKitchenOrders(): Promise<Order[]> {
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

  async setRiderDuty(status: RiderDutyStatus): Promise<RiderProfile> {
    this.rider.dutyStatus = status;
    return { ...this.rider };
  }

  /** The rider's jobs: orders ready for pick up or with the rider, plus those delivered today. */
  // ponytail: the mock has one rider, so this is every such order; filter by rider id when there is a second one.
  async getRiderJobs(): Promise<Order[]> {
    const live: OrderStatus[] = ["ready_for_pickup", "rider_assigned", "out_for_delivery", "arriving"];
    const today = new Date().toDateString();
    const day = (o: Order) => {
      const at = new Date(o.actualDeliveryTime ?? "");   // an old row may hold words ("12 mins"), not a time
      return (isNaN(at.getTime()) ? new Date(o.createdAt) : at).toDateString();
    };
    return Array.from(this.orders.values()).filter((o) => live.includes(o.status) || (o.status === "delivered" && day(o) === today));
  }

  async updateTripStatus(orderId: string, status: OrderStatus): Promise<void> {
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
