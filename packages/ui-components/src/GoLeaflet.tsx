// The tile map for the web build: the Leaflet page in a frame. The phone build uses GoLeaflet.native.tsx (a WebView).
import React, { useEffect, useMemo, useRef } from "react";
import { leafletHtml, readSays, type LeafletMapProps } from "./leafletHtml";

export function GoLeaflet({ center, zoom = 17, onStart, onMove }: LeafletMapProps) {
  const frame = useRef<HTMLIFrameElement | null>(null);
  const html = useMemo(() => leafletHtml(center.lat, center.lng, zoom), []);   // the page loads once; later centres go as messages
  const live = useRef({ onStart, onMove });
  live.current = { onStart, onMove };
  useEffect(() => {
    const hear = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow) return;
      const m = readSays(e.data);
      if (m?.t === "start") live.current.onStart?.();
      else if (m) live.current.onMove({ lat: m.lat, lng: m.lng });
    };
    window.addEventListener("message", hear);
    return () => window.removeEventListener("message", hear);
  }, []);
  useEffect(() => { frame.current?.contentWindow?.postMessage(JSON.stringify({ t: "go", lat: center.lat, lng: center.lng }), "*"); }, [center.lat, center.lng]);
  return React.createElement("iframe", { ref: frame, srcDoc: html, title: "Map", style: { border: 0, width: "100%", height: "100%" } });
}
