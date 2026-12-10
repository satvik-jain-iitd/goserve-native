// F2-S05: a line never keeps a personal key. Keys are walked; values are never read.
// ponytail: whole words only, so "latitude" passes in version 1. F6 adds it as version 2 if it wants.
import type { DecisionLine } from "./diary";
import { DIARY_GUARD_PARAMS, type DiaryGuardParams } from "./diaryGuard.params";

const wordsOf = (key: string) => key.replace(/([a-z0-9])([A-Z])/g, "$1_$2").toLowerCase().split(/[^a-z0-9]+/);

function walk(x: unknown, path: string, refused: readonly string[], out: string[]): void {
  if (Array.isArray(x)) return x.forEach((v, i) => walk(v, `${path}.${i}`, refused, out));
  if (typeof x !== "object" || x === null) return;
  for (const [k, v] of Object.entries(x)) {
    if (wordsOf(k).some((w) => refused.includes(w))) out.push(`personal_key:${path}.${k}`);
    walk(v, `${path}.${k}`, refused, out);
  }
}

/** Each problem is "personal_key:<path>". An empty list means the line is clean. */
export function diaryGuard(line: DecisionLine, params: DiaryGuardParams = DIARY_GUARD_PARAMS): string[] {
  const out: string[] = [];
  walk(line.seen, "seen", params.refusedWords, out);
  walk(line.chose, "chose", params.refusedWords, out);
  walk(line.outcome, "outcome", params.refusedWords, out);
  walk(line.shadow?.chose, "shadow.chose", params.refusedWords, out);
  return out;
}
