// FND-0178 (S16b-2): the rider on "Your order", as web App.tsx 879-887 (d7bd1305, story D2): the card is read once a rider has the
// order (ready, on the way), again on each status change; a late answer is dropped. The React effect itself is not run here
// (no effect runner is installed); its parts are: which order is read, the read, and how the card fills the order.
import "../../../../test-setup";
import { test } from "node:test";
import assert from "node:assert/strict";
import type { Order } from "@goserve/domain-models";
import type { liveOrders } from "@goserve/api-client";
import { cardRiderPhone, followRider, keepRider, riderId, withRider } from "./riderCard";

const RAVI: liveOrders.RiderCard = { name: "Ravi Kumar", phone: "9811012345" };
const settle = () => new Promise((r) => setImmediate(r));
const o = (status: Order["status"], over: Partial<Order> = {}) => ({ id: "o-1", status, ...over }) as Order;

test("the card is read only once a rider has the order (ready, on the way), in a live build", () => {
  assert.equal(riderId(o("ready_for_pickup"), true), "o-1");
  assert.equal(riderId(o("rider_assigned"), true), "o-1");
  assert.equal(riderId(o("out_for_delivery"), true), "o-1");
  assert.equal(riderId(o("arriving"), true), "o-1");
  assert.equal(riderId(o("preparing"), true), null);
  assert.equal(riderId(o("delivered"), true), null);
  assert.equal(riderId(o("cancelled"), true), null);
  assert.equal(riderId(o("out_for_delivery"), false), null);
  assert.equal(riderId(null, true), null);
});

test("this order's own card fills the rider's name and phone; otherwise nothing changes", () => {
  const order = o("out_for_delivery");
  assert.deepEqual(withRider(order, { id: "o-1", card: RAVI }), { ...order, riderName: "Ravi Kumar", riderPhone: "9811012345" });
  const sample = o("out_for_delivery", { riderName: "Sample Rider", riderPhone: "9000000000" });
  assert.equal(withRider(sample, { id: "o-2", card: RAVI }), sample, "another order's card");
  assert.equal(withRider(sample, { id: "o-1", card: null }), sample, "no card from the server");
  assert.equal(withRider(sample, null), sample, "nothing read");
  assert.equal(withRider(null, { id: "o-1", card: RAVI }), null);
});

test("the read gives this order's answer, a null one too; an answer after stop is dropped; a failed read gives nothing", async () => {
  const got: (liveOrders.RiderCard | null)[] = [];
  const asked: string[] = [];
  followRider("o-1", async (id) => { asked.push(id); return RAVI; }, (c) => got.push(c));
  followRider("o-1", async () => null, (c) => got.push(c));
  followRider("o-1", async () => { throw new Error("down"); }, (c) => got.push(c));
  await settle();
  assert.deepEqual(asked, ["o-1"]);
  assert.deepEqual(got, [RAVI, null]);
  let answer: (c: liveOrders.RiderCard) => void = () => {};
  const late: (liveOrders.RiderCard | null)[] = [];
  const stop = followRider("o-1", () => new Promise((r) => { answer = r; }), (c) => late.push(c));
  stop();
  answer(RAVI);
  await settle();
  assert.deepEqual(late, []);
});

// S16b-3: a live push is built from the server row, which never has the rider (client.ts heard). "Your order" shows the pushed
// copy, so without this the rider line and "Call the rider" would go on the first push, and the ready status itself comes as one.
test("a pushed order with no rider keeps the rider of the given order of the same id; a pushed order's own rider wins", () => {
  const given = o("ready_for_pickup", { riderName: "Ravi Kumar", riderPhone: "9811012345" });
  const pushed = o("out_for_delivery");
  assert.deepEqual(keepRider(pushed, given), { ...pushed, riderName: "Ravi Kumar", riderPhone: "9811012345" });
  const own = o("out_for_delivery", { riderName: "Amit Singh", riderPhone: "9822233344" });
  assert.deepEqual(keepRider(own, given), own, "the pushed order's own rider wins");
  const other = { ...pushed, id: "o-2" } as Order;
  assert.equal(keepRider(other, given), other, "another order keeps nothing");
  assert.equal(keepRider(pushed, null), pushed, "nothing given");
});

// S16b-4: the order card on the shade calls the rider with the same card "Your order" reads; only this order's own card counts.
test("cardRiderPhone: this order's card gives the rider's phone; else the order's own phone, else null", () => {
  const order = o("out_for_delivery");
  assert.equal(cardRiderPhone(order, { id: "o-1", card: RAVI }), "9811012345");
  assert.equal(cardRiderPhone(order, { id: "o-2", card: RAVI }), null, "another order's card");
  assert.equal(cardRiderPhone(o("out_for_delivery", { riderPhone: "9000000000" }), null), "9000000000");
  assert.equal(cardRiderPhone(order, { id: "o-1", card: null }), null);
  assert.equal(cardRiderPhone(null, { id: "o-1", card: RAVI }), null);
});
