// A5-S26: the tap saver of one star row. Port of web lib/rating.ts rowSaver (d7bd1305), pure, no React, no analytics count.
// One save at a time per row: a tap made while a save is out waits, and only the newest waiting tap is sent, so the last tap
// wins. A failed save puts the last saved stars back. The save itself is passed in (saveMyRating of A5-S12 on the phone).
export type RateRowState = { shown: number | null; saved: number | null; busy: boolean; failed: boolean };

export function rateRowSaver(field: "food" | "rider", saved0: number | null, save: (field: "food" | "rider", score: number) => Promise<boolean>, onState: (s: RateRowState) => void): { tap(score: number): void } {
  let saved = saved0, shown = saved0, busy = false, waiting: number | null = null;
  const tell = (failed = false) => onState({ shown, saved, busy, failed });
  const send = async (score: number): Promise<void> => {
    busy = true;
    tell();
    const ok = await save(field, score).catch(() => false);
    busy = false;
    if (!ok) { waiting = null; shown = saved; tell(true); return; }
    saved = score;
    const next = waiting;
    waiting = null;
    if (next !== null && next !== saved) return send(next);
    tell();
  };
  return {
    tap(score: number) {
      shown = score;
      if (busy) { waiting = score; tell(); return; }
      if (score === saved) { tell(); return; }
      void send(score);
    },
  };
}

/** The word beside "How was it?" (web RateCard.tsx:22, with no tick: the screen draws it). */
export function rateHead(states: readonly (RateRowState | undefined)[], loadFailed: boolean): "Not saved" | "Saved" | "Not loaded" | "" {
  if (states.some((s) => s?.failed)) return "Not saved";
  if (states.some((s) => s && !s.busy && s.saved !== null)) return "Saved";
  return loadFailed ? "Not loaded" : "";
}
