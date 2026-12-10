// S17f-4, web App.tsx 107-113 (d7bd1305, story 321): a 30 s clock, so the menu closes at closing time with no reload.
import { useEffect, useState } from "react";
import { apiClient } from "@goserve/api-client";

type Words = { main: string; sub: string } | null;
const same = (a: Words, b: Words) => a?.main === b?.main && a?.sub === b?.sub;

/** Read the closed words now, then every 30 s; `got` hears only a change. Returns the stop function. */
export function followClosed(read: () => Words, got: (w: Words) => void, everyMs = 30_000): () => void {
  let last = read();
  const t = setInterval(() => { const w = read(); if (!same(w, last)) { last = w; got(w); } }, everyMs);
  return () => clearInterval(t);
}

/** The client's closed words as they stand now; the screen renders again when they change. */
export function useClosedWords(): Words {
  const [words, setWords] = useState<Words>(() => apiClient.closedWords());
  useEffect(() => followClosed(() => apiClient.closedWords(), setWords), []);
  return words;
}
