// 11-S16: the words of one menu check row, the same on every row look. A suggestion is words for the owner, never a price set.
// MenuRowView is written here on purpose, so admin-ops needs no @goserve/brain link for this story.
import { formatRupees } from "@goserve/shared-utils";

export type MenuRowView = { kind: "star" | "workhorse" | "puzzle" | "weak" | "too_few" | "no_cost"; plates: number; score: number | null; keptPerPlate: number | null; say: string; tryPricePaise?: number };

const KIND_WORDS: Record<MenuRowView["kind"], string> = { star: "Star", workhorse: "Workhorse", puzzle: "Puzzle", weak: "Weak", too_few: "", no_cost: "" };
const SAY_WORDS: Record<string, string> = { keep: "Keep", show_it_more: "Show it more", think_of_dropping: "Think of dropping", fix_the_food: "Fix the food", wait: "Wait" };

/** One short line. No score reads "No rating"; a part with no number is left out, never made up. */
export function menuRowText(row: MenuRowView, windowDays: number): string {
  if (row.kind === "too_few") return `Only ${row.plates} plates in ${windowDays} days`;
  if (row.kind === "no_cost") return "Cost not set";
  const say = row.say === "try_price" ? (row.tryPricePaise ? `Try ${formatRupees(row.tryPricePaise)}` : "") : SAY_WORDS[row.say] ?? "";
  return [
    KIND_WORDS[row.kind],
    row.score === null ? "No rating" : row.score.toFixed(1),
    row.keptPerPlate === null ? "" : `${formatRupees(row.keptPerPlate)} kept`,
    say,
  ].filter(Boolean).join(" · ");
}
