// The app's saved values (foundation F4, guide TEC-07: react-native-mmkv). Web keeps the same values in localStorage under
// the same keys (gs-theme, gs_alerts_asked, ...), so each native key is web's own name.
// On a phone this is MMKV (synchronous, one file per app). Where MMKV cannot start (unit tests in Node, a build without
// the native part) the values live in memory for this visit only, as web does when localStorage throws.
import type { ThemeStore } from "./InkTheme";

export interface InkStore extends ThemeStore {
  /** Where the values live: "mmkv" on a phone, "memory" when they last for this visit only. */
  readonly kind: "mmkv" | "memory";
}

/** A store that keeps values in memory only. */
export const memoryStore = (): InkStore => {
  const values = new Map<string, string>();
  return {
    kind: "memory",
    getItem: (k) => values.get(k) ?? null,
    setItem: (k, v) => { values.set(k, v); },
    removeItem: (k) => { values.delete(k); },
  };
};

let shared: InkStore | null = null;

/** The app's one store. Created on first use. */
export const appStore = (): InkStore => {
  if (shared) return shared;
  try {
    // Lazy, so a test or a build without the native part never loads it.
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { createMMKV } = require("react-native-mmkv") as typeof import("react-native-mmkv");
    const mmkv = createMMKV({ id: "goserve" });
    shared = {
      kind: "mmkv",
      getItem: (k) => mmkv.getString(k) ?? null,
      setItem: (k, v) => mmkv.set(k, v),
      removeItem: (k) => { mmkv.remove(k); },
    };
  } catch {
    shared = memoryStore();
  }
  return shared;
};
