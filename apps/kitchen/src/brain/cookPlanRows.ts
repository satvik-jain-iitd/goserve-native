// 5-S18: the cook plan as plain rows a cook reads at a glance. Words only, no screen: drafts for the owner.
// These are kitchen clock times for the cook, never a time shown to a customer.
import type { CookPlanChose, IsoTime } from "@goserve/brain";

export type CookPlanRow = { kind: "dish" | "clash" | "empty" | "no_card"; title: string; line?: string };

const IST_OFFSET_MIN = 330;

/** "11:10": the India clock, 330 minutes after UTC. */
export function istClock(at: IsoTime): string {
  return new Date(Date.parse(at) + IST_OFFSET_MIN * 60_000).toISOString().slice(11, 16);
}

export function cookPlanRowsOf(plan: CookPlanChose | null): CookPlanRow[] {
  if (!plan || plan.basis === "none") return [{ kind: "empty", title: "No plan today. Cook as you do." }];
  const rows: CookPlanRow[] = [...plan.lines]
    .sort((a, b) => Date.parse(a.startBy) - Date.parse(b.startBy))
    .map((l) => ({
      kind: "dish",
      title: l.dishName,
      line: `Cook ${l.portions} · ${l.batches.length} ${l.batches.length === 1 ? "batch" : "batches"} · start by ${istClock(l.startBy)}`,
    }));
  for (const c of plan.clashes) rows.push({ kind: "clash", title: `${istClock(c.from)} to ${istClock(c.to)}: ${c.needs} pots, you have ${c.limit}.` });
  if (plan.noCard.length) rows.push({ kind: "no_card", title: `No cook card yet: ${plan.noCard.join(", ")}.` });
  return rows;
}
