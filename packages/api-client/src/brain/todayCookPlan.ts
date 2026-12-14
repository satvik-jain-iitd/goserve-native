// 5-S17: make today's cook plan once, and keep it, so every phone in the kitchen shows the same plan all day.
// If the diary cannot be read, nothing is written: two phones can never write two plans. Never throws.
import {
  COOK_PLAN_PARAMS, cookDemandOf, cookPlan, cookPlanLinesOf, cookPlanOfLines, istDayOf,
  type CookPlanChose, type CookPlanDish, type DecisionLine, type IsoTime, type IstDay, type SlotForecast,
} from "@goserve/brain";
import { fetchMenuRows } from "../live";
import { readCookSetup, type CookSetup } from "./cookSetup";
import { readDecisionLines, saveDecisionLine } from "./decisionLines";
import { readDishForecast } from "./forecastOrders";

export type TodayCookPlanDeps = {
  readLines(day: IstDay): Promise<DecisionLine[] | null>;
  readSetup(kitchenId: string): Promise<CookSetup>;
  readForecast(kitchenId: string, day: IstDay): Promise<SlotForecast[] | null>;
  readDishNames(kitchenId: string): Promise<Record<string, string> | null>;
  saveLine(line: DecisionLine): Promise<unknown>;
};
export type TodayCookPlan = { plan: CookPlanChose | null; wrote: number; reason: "saved" | "made" | "no_forecast" | "no_cook_cards" | "no_answer" };

const TODAY_COOK_PLAN_DEPS: TodayCookPlanDeps = {
  readLines: (day) => readDecisionLines(day),
  readSetup: (kitchenId) => readCookSetup(kitchenId),
  readForecast: (kitchenId, day) => readDishForecast(kitchenId, day),
  readDishNames: async (kitchenId) => {
    try {
      return Object.fromEntries((await fetchMenuRows(kitchenId)).map((d) => [d.id, d.name]));
    } catch {
      return null;
    }
  },
  saveLine: (line) => saveDecisionLine(line),
};

const none = (reason: TodayCookPlan["reason"]): TodayCookPlan => ({ plan: null, wrote: 0, reason });

export async function todayCookPlan(kitchenId: string, now: IsoTime, deps: Partial<TodayCookPlanDeps> = {}): Promise<TodayCookPlan> {
  const d = { ...TODAY_COOK_PLAN_DEPS, ...deps };
  try {
    const day = istDayOf(now);
    const lines = await d.readLines(day);
    if (lines === null) return none("no_answer");
    const saved = cookPlanOfLines(lines, kitchenId, day);
    if (saved) return { plan: saved, wrote: 0, reason: "saved" };
    const setup = await d.readSetup(kitchenId);
    if (setup.cards === null) return none("no_cook_cards");
    const forecast = await d.readForecast(kitchenId, day);
    if (forecast === null) return none("no_forecast");
    const names = await d.readDishNames(kitchenId);
    const demand = cookDemandOf(forecast, kitchenId);
    const cards = new Map(setup.cards.map((c) => [c.dishId, c]));
    const ids = [...new Set([...Object.keys(demand), ...cards.keys()])].sort();
    const dishes: CookPlanDish[] = ids.map((id) => {
      const card = cards.get(id) ?? null;
      return { dishId: id, dishName: names?.[id] || card?.dishName || id, card, demand: demand[id] ?? [] };
    });
    const seen = { now, kitchenId, day, potLimit: setup.limit?.batchesAtOnce ?? null, dishes };
    const decision = cookPlan(seen, COOK_PLAN_PARAMS);
    const made = cookPlanLinesOf(seen, decision).lines;
    for (const line of made) await d.saveLine(line);
    return { plan: decision.chose, wrote: made.length, reason: "made" };
  } catch {
    return none("no_answer");
  }
}
