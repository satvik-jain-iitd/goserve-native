// The map box (DEC-06, 10 Dec 2026: "native map"). The web build and the browser preview keep the tile map in a frame.
// The phone build is GoMap.native.tsx: Apple Maps on iPhone, Google Maps on Android when the app was built with a maps key,
// and the tile map until then, so a build without the key never shows a blank map.
import React from "react";
import { GoLeaflet } from "./GoLeaflet";
import type { LeafletMapProps } from "./leafletHtml";

/** `here`: the phone's place when it is already known; the native map shows its own dot there. The tile map draws none. */
export type GoMapProps = LeafletMapProps & { here?: { lat: number; lng: number } | null; padding?: number };
export const GoMap: React.FC<GoMapProps> = ({ center, zoom, onStart, onMove }) => <GoLeaflet center={center} zoom={zoom} onStart={onStart} onMove={onMove} />;
/** The tile map's own credit line is shown only where the tile map is drawn. */
export const nativeMapShown = (): boolean => false;
