// Parity mode, part 2 (foundation F5): in a parity build only (EXPO_PUBLIC_PARITY=1, made by the Android picture rig), the app
// takes orders from a link, so a Maestro flow can photograph a state that a tap cannot reach in the same way every time.
//   <scheme>://parity?theme=night     pin Night (theme=day pins Day, theme=auto removes the pin)
//   <scheme>://parity?screen=home     open a screen past sign-in (each app says which screens it knows)
// A shipped build ignores every such link.
import React, { useEffect } from "react";
import { Linking } from "react-native";
import { useInk } from "./InkTheme";
import { PARITY_STILL } from "./InkMotion";

export type ParityOrder = { theme?: "day" | "night" | null; screen?: string };
/** What a parity link asks for; null when it is not one. */
export const parityOrder = (url: string | null | undefined): ParityOrder | null => {
  if (!url) return null;
  const m = /^[a-z][a-z0-9+.-]*:\/\/parity\/?\?(.*)$/i.exec(url.trim());
  if (!m) return null;
  const q = new Map(m[1].split("&").map((kv) => kv.split("=").map(decodeURIComponent) as [string, string]));
  const t = q.get("theme");
  const o: ParityOrder = t === "day" || t === "night" ? { theme: t } : t === "auto" ? { theme: null } : {};
  const screen = q.get("screen");
  if (screen && /^[a-z-]+$/.test(screen)) o.screen = screen;
  return o;
};

/** Calls `take` with every parity link in a parity build (the one that opened the app, then each new one). */
export function useParityLinks(take: (o: ParityOrder) => void, enabled = PARITY_STILL): void {
  const ref = React.useRef(take);
  ref.current = take;
  useEffect(() => {
    if (!enabled) return;
    const got = (url: string | null | undefined) => { const o = parityOrder(url); if (o) ref.current(o); };
    Linking.getInitialURL().then(got).catch(() => {});
    const sub = Linking.addEventListener("url", (e) => got(e.url));
    return () => sub.remove();
  }, [enabled]);
}

/** Listens for parity links in a parity build; renders nothing. Put it inside InkThemeProvider. */
export const InkParityLinks: React.FC<{ enabled?: boolean }> = ({ enabled = PARITY_STILL }) => {
  const { pinTheme } = useInk();
  useParityLinks((o) => { if ("theme" in o) pinTheme(o.theme ?? null); }, enabled);
  return null;
};

/** A staff app's states for the picture rig: in a parity build, a link with screen=<name> draws `screens[name]` in place of
 *  the app (its sign-in gate and all); each new link starts that state afresh. Off in a shipped build. */
export const InkParityScreens: React.FC<{ screens: Record<string, () => React.ReactElement>; children: React.ReactNode; enabled?: boolean }> = ({ screens, children, enabled = PARITY_STILL }) => {
  const [name, setName] = React.useState<string | null>(null);
  useParityLinks((o) => { if (o.screen && screens[o.screen]) setName(o.screen); }, enabled);
  return name ? <React.Fragment key={name}>{screens[name]()}</React.Fragment> : <>{children}</>;
};
