// Preview wrappers for the Bill states (web's set-ups at 62d2cf4, read from its anchors).
//   bill: Hauz Khas Kitchen · 110016, one Butter Chicken at 320, delivery free, no phone yet, Flat 4, Green Park, cash.
//   bill-far: the place far from the phone, the phone given, the point set: Place order.
//   bill-kitchen-changed: Saket Kitchen · 110017; Butter Chicken 320 then 350; Dal Makhani not made here.
//   bill-no-price / bill-loading: the bill set-up with the server's price failed (502) or still on its way, no fee loaded.
import React from "react";
import { BillView, type BillViewProps } from "../../../../../apps/customer/src/screens/BillScreen";

const noop = () => {};
const price = (total: number) => ({ itemTotal: total, deliveryFee: 0, packagingFee: 0, platformFee: 0, gstAmount: 0, tipAmount: 0, discountAmount: 0, grandTotal: total });
const base: BillViewProps = {
  lines: [{ id: "d1", name: "Butter Chicken", quantity: 1, price: 320 }], pricing: price(320), kitchenName: "Hauz Khas Kitchen", pin: "110016",
  address: "Flat 4, Green Park", confirmed: true, onChangePlace: noop, onConfirmPlace: noop, note: "", onNote: noop, phone: "", savedPhone: null, onPhone: noop,
  codeError: null, onApply: noop, onRemove: noop, door: "cash", onDoor: noop, sending: false, error: null, onBack: noop, onPlace: noop,
};

export const BillPreview: React.FC = () => <BillView {...base} />;
export const BillFarPreview: React.FC = () => <BillView {...base} far phone="9876543210" address="Z-900, Sample Garden Colony, Sample Road, Sampletown" />;
export const BillKitchenPreview: React.FC = () => (
  <BillView {...base} phone="9876543210" kitchenName="Saket Kitchen" pin="110017" pricing={price(350)} address="Flat 4, Saket, New Delhi, Delhi" under="The kitchen changed. Prices are new."
    lines={[{ id: "d1", name: "Butter Chicken", quantity: 1, price: 350, was: 320 }, { id: "d2", name: "Dal Makhani", quantity: 1, price: 220, gone: true }]}
    soldOut={{ name: "Dal Makhani", line: "Dal Makhani is not made by this kitchen.", onRemove: noop }} />
);
export const BillNoPricePreview: React.FC = () => <BillView {...base} quoted={false} failure="server" onRetry={noop} />;
export const BillLoadingPreview: React.FC = () => <BillView {...base} quoted={false} loading />;
