// F4-S24: the words of each seat row on the admin Decisions screen. Null when the seats could not be read, so the screen keeps its one Rules row.
import { seatOf, type DecisionKind, type SeatMode, type SeatRow } from "@goserve/brain";

export type SeatWordsRow = { kind: DecisionKind; label: string; words: string };

const SEAT_LABELS: readonly [DecisionKind, string][] = [
  ["rider_choice", "Rider choice"], ["promise", "Delivery promise"], ["ready_time", "Ready time"], ["kitchen_pick", "Kitchen pick"],
  ["forecast", "Forecast"], ["cook_plan", "Cook plan"], ["nudge", "Nudge"], ["roster", "Roster"], ["risk", "Risk"],
];

const SEAT_WORDS: Record<SeatMode, string> = {
  off: "The rule decides.",
  shadow: "The rule decides. A model watches.",
  decide: "A model decides. The rule is the backup.",
};

export function seatRowsOf(rows: SeatRow[] | null, kitchenId: string): SeatWordsRow[] | null {
  if (rows === null) return null;
  return SEAT_LABELS.map(([kind, label]) => ({ kind, label, words: SEAT_WORDS[seatOf(rows, kind, kitchenId).mode] }));
}
