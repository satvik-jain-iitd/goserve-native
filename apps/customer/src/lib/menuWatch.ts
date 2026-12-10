// S17f-2, web App.tsx 476-489 (d7bd1305, story 619): the kitchen's switch, its hours and its dishes follow live. Any change reads
// the kitchen and the menu again, quietly (no loading screen), 300 ms after the last change: one change often writes two rows.
type Watch = (kitchenId: string, onChange: () => void) => () => void;

/** Watch the kitchen; after each burst of changes, read once and hand the answer on. A failed read changes nothing (the old menu
 *  stays); an answer after stop is dropped. Returns stop. */
export function followMenu<M>(kitchenId: string, watch: Watch, reread: () => Promise<M>, got: (m: M) => void, waitMs = 300): () => void {
  let alive = true;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const unwatch = watch(kitchenId, () => {
    if (!alive) return;
    clearTimeout(timer);
    timer = setTimeout(() => { reread().then((m) => { if (alive) got(m); }, () => undefined); }, waitMs);
  });
  return () => { alive = false; clearTimeout(timer); unwatch(); };
}
