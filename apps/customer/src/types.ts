import { MenuItem, Order, OrderItem } from "@goserve/domain-models";

export type CustomerScreen = "home" | "cart" | "tracking" | "history" | "account";

export interface CartItem extends OrderItem {
  customizerNotes?: string;
}
