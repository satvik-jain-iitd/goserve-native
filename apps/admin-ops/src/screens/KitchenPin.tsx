// The kitchen's place on the shared pin map (web PinMapScreen in kitchen mode, story #1052, board A12, at 62d2cf4).
// No search and no hint; the kicker names the kitchen; Save location looks the words up once (story 1500), then hands
// the point back. "Inside <pin>" shows when the words fall in one of the kitchen's pin codes. The map is the phone's own (DEC-06).
import React, { useRef, useState } from "react";
import { InkPinMap, type GoMapProps, type InkPinStrip } from "@goserve/ui-components";
import { currentPlace, locLine, locWhy, reverseAddress, type PlaceWords } from "@goserve/shared-utils";

type Point = { lat: number; lng: number };
const LOOKUP_MS = 6000;   // web story 1393: a lookup that never answers ends here
const limit = <T,>(p: Promise<T>): Promise<T | null> => Promise.race([p, new Promise<null>((ok) => setTimeout(() => ok(null), LOOKUP_MS))]);
const metres = (a: Point, b: Point) => {
  const r = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2;
  return 2 * 6_371_000 * Math.asin(Math.min(1, Math.sqrt(h)));
};
/** The card's lines for the kitchen (web: board A12): the name is the first part of the words, the whole words under it. */
export const kitchenCard = (words: PlaceWords | null, pins: string[]): { name: string; addr: string; strips: InkPinStrip[] } => ({
  name: words?.address.split(",")[0]?.trim() || "Pin on the map",
  addr: words?.address ?? "",
  strips: words?.pin && pins.includes(words.pin) ? [{ kind: "ready", text: `Inside ${words.pin}` }] : [],
});

export interface KitchenPinProps {
  start: Point;
  zoom?: number;               // 17 for a set place, 12 for the city
  kicker: string;              // "Location of <kitchen>"
  pins: string[];
  onBack: () => void;
  onPoint: (p: { at: Point; words: PlaceWords | null }) => void;
  locate?: () => Promise<Point>;
  reverse?: (p: Point) => Promise<PlaceWords | null>;
  map?: React.ComponentType<GoMapProps>;
}

export function KitchenPin({ start, zoom, kicker, pins, onBack, onPoint, locate = currentPlace, reverse = reverseAddress, map }: KitchenPinProps) {
  const [point, setPoint] = useState<Point>(start);
  const [goTo, setGoTo] = useState<Point>(start);
  const [moving, setMoving] = useState(false);
  const [finding, setFinding] = useState(false);
  const [words, setWords] = useState<PlaceWords | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const ask = useRef(0);
  const rest = (at: Point) => {
    setMoving(false);
    if (metres(at, point) < 1) return;
    ask.current++;
    setPoint(at); setWords(null); setFinding(false);
  };
  const save = async () => {
    const p = point, mine = ++ask.current;
    setFinding(true);
    const w = await limit(reverse(p).catch(() => null));
    if (mine !== ask.current) return;   // the pin moved while the lookup was out
    setFinding(false); setWords(w);
    onPoint({ at: p, words: w });
  };
  const toPhone = async () => {
    setNote(null);
    try { const p = await locate(); setGoTo({ lat: p.lat, lng: p.lng }); rest(p); } catch (e) { setNote(locLine(locWhy(e), "move the map to your place")); }
  };
  const card = kitchenCard(words, pins);
  return (
    <InkPinMap goTo={goTo} zoom={zoom} map={map} onStart={() => setMoving(true)} onMove={rest} onBack={onBack}
      kicker={kicker} name={card.name} addr={card.addr} quiet={note ? [note] : []} strips={card.strips}
      button={{ label: finding ? "Finding the address…" : "Save location", disabled: moving || finding, onPress: () => void save() }}
      onHere={() => void toPhone()} />
  );
}
