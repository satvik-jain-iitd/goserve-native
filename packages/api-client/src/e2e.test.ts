import assert from "node:assert";
import test from "node:test";
import { apiClient } from "./client";
import { realtimeBus } from "./realtimeBus";
import { MOCK_DELIVERY_ADDRESS } from "./mockData";
import { Order, BroadcastOffer, MenuItem } from "@goserve/domain-models";

test("e2e: complete cross-app multi-role journey simulation (Customer -> Kitchen -> Rider -> Admin-Ops)", async () => {
  let kitchenNotified = false;
  let opsTelemetryReceived = false;
  let riderOfferReceived: BroadcastOffer | null = null;
  let customerOrderDelivered = false;
  let customerOrderInTransit = false;

  // 1. Kitchen listens for incoming customer orders
  const unsubKitchen = realtimeBus.subscribe<Order>("kitchen:new_order", (order) => {
    kitchenNotified = true;
  });

  // 2. Rider listens for broadcast offers from packed kitchen orders
  const unsubRider = realtimeBus.subscribe<BroadcastOffer>("rider:broadcast", (offer) => {
    riderOfferReceived = offer;
  });

  // 3. Admin-Ops Control Tower listens for live order telemetry updates
  const unsubOps = realtimeBus.subscribe<Order>("ops:refresh", (order) => {
    opsTelemetryReceived = true;
  });

  // Step 1: Customer creates and places order
  const newOrder = await apiClient.createOrder({
    items: [
      {
        id: "item-patna-1",
        menuItemId: "item-1",
        name: "Ghar Ki Veg Thali",
        price: 119,
        quantity: 1,
        isVeg: true,
        totalItemPrice: 119,
      },
    ],
    address: MOCK_DELIVERY_ADDRESS,
    paymentMethod: "cod",
  });

  assert.strictEqual(kitchenNotified, true, "Kitchen KDS should receive live new order event");
  assert.strictEqual(opsTelemetryReceived, true, "Admin Control Tower should receive live ops telemetry");
  assert.strictEqual(newOrder.status, "confirmed");

  // Step 2: Customer subscribes to live order tracking updates
  const unsubOrder = apiClient.subscribeToOrder(newOrder.id, (order) => {
    if (order.status === "out_for_delivery") {
      customerOrderInTransit = true;
    }
    if (order.status === "delivered") {
      customerOrderDelivered = true;
    }
  });

  // Step 3: Kitchen KDS cook accepts ticket and begins cooking
  await apiClient.updateTicketStatus(newOrder.id, "preparing");
  const cookingOrder = await apiClient.getOrderById(newOrder.id);
  assert.strictEqual(cookingOrder?.status, "preparing", "Order status should update to preparing");

  // Step 4: Kitchen KDS completes packaging -> marks ready for pickup -> broadcasts to rider
  await apiClient.updateTicketStatus(newOrder.id, "ready_for_pickup");
  assert.ok(riderOfferReceived, "Rider app should receive live broadcast offer modal");
  assert.strictEqual((riderOfferReceived as unknown as BroadcastOffer).orderId, newOrder.id);
  assert.ok((await apiClient.getOrderById(newOrder.id))?.riderId, "A ready order carries its rider id, so the kitchen can ask for the code");

  // Step 5: Rider accepts delivery order and picks up at kitchen -> out for delivery
  await apiClient.updateTripStatus(newOrder.id, "rider_assigned");
  let tripOrder = await apiClient.getOrderById(newOrder.id);
  assert.strictEqual(tripOrder?.status, "rider_assigned");

  await apiClient.updateTripStatus(newOrder.id, "out_for_delivery");
  tripOrder = await apiClient.getOrderById(newOrder.id);
  assert.strictEqual(tripOrder?.status, "out_for_delivery");
  assert.strictEqual(customerOrderInTransit, true, "Customer screen should see rider out for delivery");

  // Step 6: Rider slides to confirm delivery at customer doorstep
  await apiClient.updateTripStatus(newOrder.id, "delivered");
  const deliveredOrder = await apiClient.getOrderById(newOrder.id);
  assert.strictEqual(deliveredOrder?.status, "delivered");
  assert.strictEqual(customerOrderDelivered, true, "Customer tracking screen should update to delivered");

  // Step 7: Verify Admin-Ops metrics reflection
  const metrics = await apiClient.getHubMetrics();
  assert.ok(metrics.totalOrdersToday >= 84, "Total orders today should reflect placed orders");

  // Clean up subscriptions
  unsubKitchen();
  unsubRider();
  unsubOps();
  unsubOrder();
});

test("e2e: Kitchen 86 inventory toggle synchronizes with Customer menu in real time", async () => {
  let menuUpdateReceived = false;
  const unsubMenu = realtimeBus.subscribe<MenuItem[]>("menu:updated", () => {
    menuUpdateReceived = true;
  });

  const menuBefore = await apiClient.getMenu();
  const testDish = menuBefore[0];
  assert.strictEqual(testDish.stockStatus, "in_stock");

  // Kitchen marks dish as 86'd / sold out
  await apiClient.setDishStock(testDish.id, "sold_out");
  assert.strictEqual(menuUpdateReceived, true, "Customer app should receive menu:updated event");

  const menuAfter = await apiClient.getMenu();
  const updatedDish = menuAfter.find((d) => d.id === testDish.id);
  assert.strictEqual(updatedDish?.stockStatus, "sold_out", "Dish stock status should now be sold_out");

  // Restore back to in_stock
  await apiClient.setDishStock(testDish.id, "in_stock");
  const restoredMenu = await apiClient.getMenu();
  assert.strictEqual(restoredMenu.find((d) => d.id === testDish.id)?.stockStatus, "in_stock");

  unsubMenu();
});

test("e2e: Rider duty toggle updates dutyStatus across active dispatch engine", async () => {
  const profileInitial = await apiClient.getRiderProfile();
  assert.strictEqual(profileInitial.dutyStatus, "online");

  // Rider goes off duty
  const profileOffline = await apiClient.setRiderDuty("offline");
  assert.strictEqual(profileOffline.dutyStatus, "offline");

  // Rider goes back on duty
  const profileOnline = await apiClient.setRiderDuty("online");
  assert.strictEqual(profileOnline.dutyStatus, "online");
});

test("e2e: getKitchenOrders keeps an order the kitchen made ready, declined or that was delivered", async () => {
  const mk = () =>
    apiClient.createOrder({
      items: [{ id: "k-1", menuItemId: "item-1", name: "Classic Rajma Chawal Bowl", price: 139, quantity: 1, isVeg: true, totalItemPrice: 139 }],
      address: MOCK_DELIVERY_ADDRESS,
      paymentMethod: "cod",
    });
  const ready = await mk();
  const declined = await mk();
  await apiClient.updateTicketStatus(ready.id, "ready_for_pickup");
  await apiClient.cancelOrder(declined.id, "We are out of an ingredient tonight.");

  const all = await apiClient.getKitchenOrders();
  const status = (id: string) => all.find((o) => o.id === id)?.status;
  assert.strictEqual(status(ready.id), "ready_for_pickup");
  assert.strictEqual(status(declined.id), "cancelled");
  assert.ok(all.some((o) => o.status === "delivered"), "the seeded delivered order is in the kitchen's list");
  // getKitchenTickets drops all three, which is why the screen cannot use it.
  const tickets = await apiClient.getKitchenTickets();
  assert.ok(!tickets.some((t) => t.orderId === ready.id || t.orderId === declined.id));
});

test("e2e: getRiderJobs holds ready, with-the-rider and delivered-today orders, and nothing else", async () => {
  const mk = () =>
    apiClient.createOrder({
      items: [{ id: "r-1", menuItemId: "item-1", name: "Classic Rajma Chawal Bowl", price: 139, quantity: 1, isVeg: true, totalItemPrice: 139 }],
      address: MOCK_DELIVERY_ADDRESS,
      paymentMethod: "cod",
    });
  const [fresh, ready, out, arriving, done, refused] = [await mk(), await mk(), await mk(), await mk(), await mk(), await mk()];
  await apiClient.updateTicketStatus(fresh.id, "preparing");   // still the kitchen's
  await apiClient.updateTicketStatus(ready.id, "ready_for_pickup");
  await apiClient.updateTripStatus(out.id, "out_for_delivery");
  await apiClient.updateTripStatus(arriving.id, "arriving");
  await apiClient.updateTripStatus(done.id, "delivered");
  await apiClient.cancelOrder(refused.id, "refused_at_door");

  const jobs = await apiClient.getRiderJobs();
  const status = (id: string) => jobs.find((o) => o.id === id)?.status;
  assert.strictEqual(status(ready.id), "ready_for_pickup");
  assert.strictEqual(status(out.id), "out_for_delivery");
  assert.strictEqual(status(arriving.id), "arriving");
  assert.strictEqual(status(done.id), "delivered");
  assert.strictEqual(status(fresh.id), undefined, "an order still cooking is not the rider's");
  assert.strictEqual(status(refused.id), undefined, "a cancelled order is not a job");
  assert.ok(!jobs.some((o) => o.id === "ord-seed-1"), "an order delivered yesterday is not in today's list");
  const saved = jobs.find((o) => o.id === done.id)!;
  assert.ok(!isNaN(Date.parse(saved.actualDeliveryTime ?? "")), "the delivery time is a real time");
});
