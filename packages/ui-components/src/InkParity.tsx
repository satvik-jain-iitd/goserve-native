// Parity mode, part 2 (foundation F5): in a parity build only (EXPO_PUBLIC_PARITY=1, made by the Android picture rig), the app
// takes orders from a link, so a Maestro flow can photograph a state that a tap cannot reach in the same way every time.
//   <scheme>://parity?theme=night     pin Night (theme=day pins Day, theme=auto removes the pin)
// A shipped build ignores every such link.
import React, { useEffect } from "react";
import { Linking } from "react-native";
import { useInk } from "./InkTheme";
import { PARITY_STILL } from "./InkMotion";

/** What a parity link asks for; null when it is not one. */
export const parityOrder = (url: string | null | undefined): { theme?: "day" | "night" | null } | null => {
  if (!url) return null;
  const m = /^[a-z][a-z0-9+.-]*:\/\/parity\/?\?(.*)$/i.exec(url.trim());
  if (!m) return null;
  const q = new Map(m[1].split("&").map((kv) => kv.split("=").map(decodeURIComponent) as [string, string]));
  const t = q.get("theme");
  return t === "day" || t === "night" ? { theme: t } : t === "auto" ? { theme: null } : {};
};

/** Listens for parity links in a parity build; renders nothing. Put it inside InkThemeProvider. */
export const InkParityLinks: React.FC<{ enabled?: boolean }> = ({ enabled = PARITY_STILL }) => {
  const { pinTheme } = useInk();
  useEffect(() => {
    if (!enabled) return;
    const take = (url: string | null | undefined) => { const o = parityOrder(url); if (o && "theme" in o) pinTheme(o.theme ?? null); };
    Linking.getInitialURL().then(take).catch(() => {});
    const sub = Linking.addEventListener("url", (e) => take(e.url));
    return () => sub.remove();
  }, [enabled, pinTheme]);
  return null;
};
