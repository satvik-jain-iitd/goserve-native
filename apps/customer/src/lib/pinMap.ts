// The pin map's zoom rule (CR-0069). Web b91fcdf: app/src/screens/PinMapScreen.tsx (CLOSE_ENOUGH, strips, hint).
// The card's other words and strips are in ./addresses.
import type { Strip } from "./addresses";

const CLOSE_ENOUGH = 16;   // the lowest zoom at which one building can be told from the next

/** null: the map is close enough. Nothing changes.
 *  Else nobody can point at a building from this far, and Confirm sleeps. `strip` stands alone: no other strip,
 *  no Try again, no invite. `hint` shows, even after the person moved the map.
 *  `zoom` counts as on the web map and Google Maps. The phone's map has fractions, and they count.
 *  Ask when the map rests, not while it moves. The rule is for the customer's pin only (web: `!kitchen`). */
export const zoomRule = (zoom: number): { strip: Strip; hint: string } | null =>
  zoom < CLOSE_ENOUGH ? { strip: { kind: "warn", text: "Zoom in to set the pin on your building" }, hint: "Zoom in to set the pin" } : null;
