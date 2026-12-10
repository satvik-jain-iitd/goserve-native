// How the native map's events become the pin screen's two calls, kept apart from the map so it can be tested.
// start: the person put a finger on the map (or the map moved after one). rest: the map has been still for a while,
// with the place it stopped at. A move the screen asked for (Current Location, a search, the first draw) says nothing,
// because the screen already knows that place; only a move after the person's touch counts.
export interface MapPoint { lat: number; lng: number }
export interface GestureCalls { onStart?: () => void; onMove: (at: MapPoint) => void }
export interface Clock { set: (fn: () => void, ms: number) => unknown; clear: (t: unknown) => void }

/** Which map the phone draws. iPhone: Apple Maps from iOS 17 (the library draws nothing on iOS 16).
 *  Android: Google Maps only when the build has a maps key. Everything else keeps the tile map. */
export function nativeMapFor(os: string, version: string | number, androidKey: boolean): boolean {
  if (os === "ios") return parseInt(String(version), 10) >= 17;
  if (os === "android") return androidKey;
  return false;
}

export const REST_MS = 250;
/** Apple Maps on iOS 17 tells the place only when the map stops, so after the finger lifts it waits longer for that word. */
export const LIFT_WAIT_MS = { ios: 700, other: REST_MS };

export function mapGesture(calls: () => GestureCalls, clock: Clock, liftWaitMs: number) {
  let touching = false, moving = false, byPerson = false;
  let last: MapPoint | null = null;
  let timer: unknown = null;
  const arm = (ms: number) => {
    if (timer !== null) clock.clear(timer);
    timer = clock.set(() => {
      timer = null;
      if (touching || !moving) return;
      moving = false;
      if (last) calls().onMove(last);
    }, ms);
  };
  const begin = () => { if (!moving) { moving = true; calls().onStart?.(); } };
  return {
    touchStart() { touching = true; byPerson = true; if (timer !== null) { clock.clear(timer); timer = null; } begin(); },
    touchEnd() { touching = false; if (moving) arm(liftWaitMs); },
    camera(at: MapPoint) {
      if (!byPerson) return;          // the first draw, or a move the screen asked for
      last = at;
      begin();
      if (!touching) arm(REST_MS);
    },
    /** The screen moved the map itself: what follows is not the person's doing. */
    screenMoved(at: MapPoint) { byPerson = false; last = at; },
    stop() { if (timer !== null) clock.clear(timer); timer = null; },
  };
}
