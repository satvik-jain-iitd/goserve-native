// The map box on a phone (DEC-06: a native map). iPhone: Apple Maps from iOS 17 (no key). Android: Google Maps when the
// build has a maps key (app.config.js sets extra.nativeMapAndroid from GOOGLE_MAPS_ANDROID_KEY). Anything else, an iPhone on
// iOS 16 or an Android build without the key, keeps the tile map in a WebView, so no phone is left with a blank map.
// The pin stays the screen's own (web's pin, drawn over the middle of the map box). goMapGesture.ts turns the map's
// touches and camera words into the screen's two calls, start and rest, as the tile map gives them. When the phone's place
// is known (the person allowed location before), the map shows the phone's own dot (web draws a brown dot there).
import React, { useEffect, useMemo, useRef } from "react";
import { Platform, View } from "react-native";
import Constants from "expo-constants";
import { AppleMaps, GoogleMaps } from "expo-maps";
import { GoLeaflet } from "./GoLeaflet";
import type { LeafletMapProps } from "./leafletHtml";
import { LIFT_WAIT_MS, mapGesture, nativeMapFor } from "./goMapGesture";

/** `padding`: dp kept clear at the top and the foot, the same both ends so the middle stays put; Google's logo then
 *  sits above the pin card. Apple Maps in expo-maps takes no padding (its logo stays at the foot; FND-0014). */
export type GoMapProps = LeafletMapProps & { here?: { lat: number; lng: number } | null; padding?: number };
const ZOOM = 17;   // web's pin map opens at 17 for a known place (12 for a city with no place yet)

export const nativeMapShown = (): boolean =>
  nativeMapFor(Platform.OS, Platform.Version, (Constants.expoConfig?.extra as { nativeMapAndroid?: boolean } | undefined)?.nativeMapAndroid === true);

type Camera = { coordinates: { latitude: number; longitude: number }; zoom?: number };
type CameraMove = { coordinates: { latitude?: number; longitude?: number } };

export function GoMap(props: GoMapProps) {
  if (!nativeMapShown()) return <GoLeaflet center={props.center} zoom={props.zoom} onStart={props.onStart} onMove={props.onMove} />;
  return <NativeMap {...props} />;
}

function NativeMap({ center, zoom = ZOOM, here, padding = 0, onStart, onMove }: GoMapProps) {
  const map = useRef<{ setCameraPosition: (c: Camera) => Promise<void> } | null>(null);
  const live = useRef({ onStart, onMove });
  live.current = { onStart, onMove };
  const said = useRef(center);   // the last place the map told the screen, so the screen's echo is not sent back as a move
  const gesture = useMemo(() => mapGesture(() => ({
    onStart: () => live.current.onStart?.(),
    onMove: (at) => { said.current = at; live.current.onMove(at); },
  }), { set: (fn, ms) => setTimeout(fn, ms), clear: (t) => clearTimeout(t as ReturnType<typeof setTimeout>) },
  Platform.OS === "ios" ? LIFT_WAIT_MS.ios : LIFT_WAIT_MS.other), []);
  useMemo(() => gesture.screenMoved(center), [gesture]);   // a tap before any move ends the lift at the first place
  useEffect(() => () => gesture.stop(), [gesture]);

  useEffect(() => {
    if (Math.abs(said.current.lat - center.lat) < 1e-7 && Math.abs(said.current.lng - center.lng) < 1e-7) return;
    said.current = center;
    gesture.screenMoved(center);
    void map.current?.setCameraPosition({ coordinates: { latitude: center.lat, longitude: center.lng }, zoom: ZOOM }).catch(() => undefined);
  }, [center.lat, center.lng, gesture]);

  const onCameraMove = (e: CameraMove) => {
    const lat = e.coordinates.latitude, lng = e.coordinates.longitude;
    if (typeof lat === "number" && typeof lng === "number") gesture.camera({ lat, lng });
  };
  const first: Camera = useMemo(() => ({ coordinates: { latitude: center.lat, longitude: center.lng }, zoom }), []);
  return (
    <View style={{ flex: 1 }} onTouchStart={() => gesture.touchStart()} onTouchEnd={() => gesture.touchEnd()} onTouchCancel={() => gesture.touchEnd()}>
      {Platform.OS === "ios" ? (
        <AppleMaps.View ref={map as never} style={{ flex: 1 }} cameraPosition={first} onCameraMove={onCameraMove} properties={{ isMyLocationEnabled: !!here }}
          uiSettings={{ compassEnabled: false, myLocationButtonEnabled: false, scaleBarEnabled: false, togglePitchEnabled: false }} />
      ) : (
        <GoogleMaps.View ref={map as never} style={{ flex: 1 }} cameraPosition={first} onCameraMove={onCameraMove} properties={{ isMyLocationEnabled: !!here }}
          contentPadding={{ top: padding, bottom: padding }}
          uiSettings={{ compassEnabled: false, myLocationButtonEnabled: false, zoomControlsEnabled: false, mapToolbarEnabled: false, tiltGesturesEnabled: false, rotationGesturesEnabled: false }} />
      )}
    </View>
  );
}
