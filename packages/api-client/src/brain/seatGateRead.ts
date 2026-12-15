// W17B: one seat, its scorecard and its gate, for the admin's turn-on and turn-off sheet (F4-S22).
// The card and gate come from brain seatCardOf, the same as the brief's models part (F5-S16); the lines are the brief's
// model days (readDiaryDays). Null when the seats or the diary cannot be read, or the kind has no scorer. Never throws.
import { BRIEF_PARAMS, addDays, seatCardOf, seatOf, type DecisionKind, type IstDay, type Scorecard, type Seat, type SeatGate, type SeatRow, type DecisionLine } from "@goserve/brain";
import { readDiaryDays } from "./diaryDays";
import { readSeats } from "./readSeats";

export type SeatGateReads = { seats: (kitchenId: string) => Promise<SeatRow[] | null>; lines: (days: IstDay[]) => Promise<DecisionLine[] | null> };
const READS: SeatGateReads = { seats: (k) => readSeats(k), lines: (days) => readDiaryDays(days) };

export async function readSeatGate(kitchenId: string, kind: DecisionKind, day: IstDay, reads: SeatGateReads = READS): Promise<{ seat: Seat; card: Scorecard; gate: SeatGate } | null> {
  if (!BRIEF_PARAMS.scoreFields[kind]) return null;
  try {
    const days = Array.from({ length: BRIEF_PARAMS.modelDays }, (_, i) => addDays(day, i + 1 - BRIEF_PARAMS.modelDays));
    const [rows, lines] = await Promise.all([reads.seats(kitchenId), reads.lines(days)]);
    if (!rows || !lines) return null;
    const got = seatCardOf(lines, kind, kitchenId, day, BRIEF_PARAMS);
    return got ? { seat: seatOf(rows, kind, kitchenId), ...got } : null;
  } catch {
    return null;
  }
}
