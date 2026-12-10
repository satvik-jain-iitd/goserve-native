// FND-0170 (S10a): the alerts ask shows once, ever (web App.tsx 360-363, d7bd1305). The mark is "1" under web's key, in the
// app's saved values. A store that cannot be read is "not asked"; one that cannot be written asks again next start, as web.
import { appStore, type InkStore } from "@goserve/ui-components";

const KEY = "gs_alerts_asked";

export const loadAsked = (store: InkStore = appStore()): boolean => {
  try { return store.getItem(KEY) === "1"; } catch { return false; }
};
export const markAsked = (store: InkStore = appStore()): void => {
  try { store.setItem(KEY, "1"); } catch { /* asked again next start */ }
};
