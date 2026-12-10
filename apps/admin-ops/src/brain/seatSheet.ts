// F4-S25: what the turn-on and turn-off sheet may do. No React here; the sheet's look waits for the owner's pick (F4-S22).
import type { Seat, SeatGate } from "@goserve/brain";

export const SEAT_NOT_SAVED = "Not saved. The seat did not change.";
const SEAT_WRITE_YES = "Write the owner's yes first.";

export type SeatSheet = { reasons: string[]; showTurnOn: boolean; showTurnOff: boolean };

/** The gate's reasons are shown in full. Turn-off shows for any seat that is not off. */
export function seatSheetOf(gate: SeatGate, seat: Seat): SeatSheet {
  return { reasons: [...gate.why], showTurnOn: gate.pass && seat.mode !== "decide", showTurnOff: seat.mode !== "off" };
}

/** Decide needs a passed gate and the owner's yes written down. */
export function seatTurnOn(gate: SeatGate, note: string): { mode: "decide"; yesNote: string } | { message: string } {
  if (!gate.pass) return { message: gate.why[0] ?? SEAT_WRITE_YES };
  const yesNote = note.trim();
  return yesNote ? { mode: "decide", yesNote } : { message: SEAT_WRITE_YES };
}

/** No check and no question. */
export const seatTurnOff = (seat: Seat): { mode: "off" } | null => (seat.mode === "off" ? null : { mode: "off" });

export const seatSavedMessage = (result: { ok: boolean } | null): string | null => (result?.ok ? null : SEAT_NOT_SAVED);
