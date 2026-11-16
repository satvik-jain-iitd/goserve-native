import { OrderItem, OrderStatus } from "./order";

export interface KDSTicketItem extends OrderItem {
  isPrepared: boolean;
  station: "curry" | "tandoor_breads" | "assembly" | "beverages";
}

export interface KDSTicket {
  orderId: string;
  displayId: string;
  receivedAt: string;
  targetReadyAt: string;
  status: OrderStatus;
  items: KDSTicketItem[];
  customerNotes?: string;
  specialInstructions?: string;
  isUrgent?: boolean;
  elapsedSeconds?: number;
}

export interface KitchenAvailability {
  isOpen: boolean;
  activeStationCount: number;
  maxConcurrentOrders: number;
  currentActiveOrders: number;
  averagePrepTimeMinutes: number;
  autoAcceptEnabled: boolean;
}

export interface KitchenStationMetric {
  station: string;
  pendingItems: number;
  averagePrepTimeMinutes: number;
}
