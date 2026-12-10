// 4-S24: every number of the rider maths, in one versioned object (architecture.md 2.5).
// Web origin/main d7bd1305: per_order_rules near_band_m 500, fresh_ping_s 90, pick fewest_trips (app/supabase/migrations/0035_sim_riders_serve_all.sql:36-39);
// eta_rules v2 speed 333.33 m a minute, detour 1.3 (supabase/migrations/20261119150000_one_rider_speed.sql:11-12);
// 10 riders at most (supabase/migrations/20261108200000_decide_rules.sql:18).
import type { Params } from "./params";

export type RiderRuleParams = Params & Readonly<{
  mode: "fewest_trips" | "nearest_band"; bandM: number; freshPingS: number; maxRiders: number; speedMPerMin: number; detour: number; realChoiceFloor: number;
}>;

export const RIDER_RULE_PARAMS: RiderRuleParams = Object.freeze({
  version: "rider_fewest_trips@1",
  mode: "fewest_trips",
  bandM: 500,           // riders inside this band of the nearest count as near
  freshPingS: 90,       // an older ping is not trusted
  maxRiders: 10,        // the rule looks at 10 riders at most
  speedMPerMin: 333.33, // web eta_rules v2
  detour: 1.3,          // web eta_rules v2: road is 1.3 times the straight line
  realChoiceFloor: 200, // a verdict needs this many real choices
});

export type NearestFreshParams = Params & Readonly<{ freshPingS: number }>;

export const NEAREST_FRESH_PARAMS: NearestFreshParams = Object.freeze({
  version: "nearest_fresh@1",
  freshPingS: 90,
});
