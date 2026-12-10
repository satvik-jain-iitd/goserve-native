// A consent line: one yes or no of one person to one purpose, at one time (F6).
// Lines are only added, never changed. The state at any time is worked out from them.
import { PURPOSES_V1, purposeOf, type PurposeId, type Purposes } from "./purposes";

export type ConsentLine = {
  userId: string;
  role: "customer" | "rider";
  purpose: PurposeId;
  noticeVersion: string;
  given: boolean;
  at: string;
};

export type ConsentState = "given" | "withdrawn" | "never" | "needed";

export function consentState(
  lines: readonly ConsentLine[], userId: string, purpose: PurposeId, at: string, purposes: Purposes = PURPOSES_V1,
): ConsentState {
  if (purposeOf(purpose, purposes)?.needed) return "needed";
  const when = Date.parse(at);
  let last: ConsentLine | null = null;
  for (const l of lines) {
    if (l.userId !== userId || l.purpose !== purpose || !(Date.parse(l.at) <= when)) continue;
    if (!last || Date.parse(l.at) > Date.parse(last.at)) last = l;
  }
  if (!last) return "never";
  return last.given ? "given" : "withdrawn";
}
