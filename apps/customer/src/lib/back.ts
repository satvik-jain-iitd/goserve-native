// The phone's Back: what one press does on every screen and sheet. Port of web app/src/lib/back.ts at b91fcdf (stories 1396, 1415).
// Order, as web: the sheet on top closes first, then the screen under shows, and on the menu with nothing open Back leaves the app.
// Web keeps the screens in the browser's history. A phone app has none, so the caller keeps the list (the trail) and uses these two.
import type { CustomerScreen } from "../types";

/** A screen Back can return to: web's menu is "home", bill "cart", tracker or slip "tracking", orders "history", plus Deliver to. */
export type BackScreen = CustomerScreen | "deliver";

/** Every sheet, and every page that lies over a screen. The sign-in steps go back by themselves (SignInSteps.tsx). */
export type BackSheet =
  | "pin-map" // the map and its address details
  | "map-search" // "Serving at" opened from the map's search bar
  | "address-menu" // Edit or Remove for one saved row
  | "filter" | "dish" | "about-food" | "location-off" | "feedback" | "cancel-order" | "sign-out" | "delete-account"
  | "sign-in" // the code sheet from You (builds with no server)
  | "where-to-deliver"; // it must be answered: web gives it no Back step

export type BackDoes = { close: BackSheet } | { show: BackScreen; trail: BackScreen[] } | "leave";

/** `open`: the sheets up now, the last opened last. `trail`: the screens on top of the menu, the one on show last. */
export function back(open: readonly BackSheet[], trail: readonly BackScreen[]): BackDoes {
  const top = open.filter((sheet) => sheet !== "where-to-deliver").pop();
  if (top) return { close: top };
  if (!trail.length) return "leave";
  const under = trail.slice(0, -1);
  return { show: under[under.length - 1] ?? "home", trail: under };
}

/** The app shows `screen` now: the new trail. A screen is in it once, so a screen closed by its own button leaves no old step. */
export function screenStep(trail: readonly BackScreen[], screen: BackScreen): BackScreen[] {
  if (screen === "home") return [];   // the menu: every step goes
  const at = trail.indexOf(screen);
  if (at >= 0) return trail.slice(0, at + 1);
  // A placed order: the tracker takes the bill's place, so Back never shows the bill again.
  return [...(screen === "tracking" && trail[trail.length - 1] === "cart" ? trail.slice(0, -1) : trail), screen];
}
