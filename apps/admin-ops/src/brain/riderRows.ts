// 4-S25: the four rider rows, as words, for the Ops screen. Null numbers give no rows.
import type { RiderNumbers } from "@goserve/brain";

export type RiderRow = { label: string; value: string; testID: string };

export function riderRows(n: RiderNumbers | null): RiderRow[] {
  if (!n) return [];
  return [
    { label: "Rider choices today", value: String(n.choices), testID: "metric-rider-choices" },
    { label: "No rider was free", value: String(n.noRider), testID: "metric-rider-none" },
    { label: "A real choice", value: `${n.realChoice} of ${n.choices}`, testID: "metric-rider-real" },
    { label: "Second answer agreed", value: n.realChoice ? `${n.agreed} of ${n.realChoice}` : "No real choice yet.", testID: "metric-rider-agreed" },
  ];
}
