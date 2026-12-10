// The tile map on a phone: the Leaflet page in a WebView. The web build uses GoLeaflet.tsx (a frame).
import React, { useEffect, useMemo, useRef } from "react";
import { WebView } from "react-native-webview";
import { leafletHtml, readSays, type LeafletMapProps } from "./leafletHtml";

// The library's types do not fit this React Native version (its props read as never), so the box is used untyped.
const Web = WebView as unknown as React.ComponentType<Record<string, unknown>>;

export function GoLeaflet({ center, zoom = 17, onStart, onMove }: LeafletMapProps) {
  const view = useRef<{ injectJavaScript: (js: string) => void } | null>(null);
  const html = useMemo(() => leafletHtml(center.lat, center.lng, zoom), []);   // the page loads once; later centres go as script calls
  useEffect(() => { view.current?.injectJavaScript(`window.goTo&&window.goTo(${center.lat},${center.lng});true;`); }, [center.lat, center.lng]);
  return (
    <Web
      ref={view} source={{ html }} originWhitelist={["*"]} style={{ flex: 1, backgroundColor: "#E4E6D9" }} scrollEnabled={false}
      onMessage={(e: { nativeEvent: { data: string } }) => {
        const m = readSays(e.nativeEvent.data);
        if (m?.t === "start") onStart?.();
        else if (m) onMove({ lat: m.lat, lng: m.lng });
      }}
    />
  );
}
