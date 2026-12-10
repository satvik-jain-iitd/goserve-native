// 7-S14: the later slot's part of the order call, and its refusal line. Nothing is sent to a server here; wiring it into
// placeLine (liveOrder.ts) is 7-S24, after the server takes the deliver_from column. The words are a draft for the owner.
import type { IsoTime } from "@goserve/brain";

export const LATER_SLOT_LINE = "That time is no longer open. Please pick another.";

/** Spread into the order call: no slot adds nothing, so today's call is unchanged. */
export const laterSlotFields = (slotFrom: IsoTime | null): { deliver_from?: IsoTime } => (slotFrom ? { deliver_from: slotFrom } : {});

export const laterSlotLine = (code: string): string | null => (code === "slot_not_open" ? LATER_SLOT_LINE : null);
