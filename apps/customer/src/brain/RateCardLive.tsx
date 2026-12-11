// A5-S27: the live "How was it?" card. Web RateCard.tsx:11-35 (origin/main d7bd1305): read the saved stars first and draw
// nothing until then, so a filled row never shows empty for a moment. A failed read starts empty, takes the rows from the
// order's own hadRider, and says "Not loaded". Each star tap saves through rateRowSaver (A5-S26); each tag tap saves the
// whole list (saveMyRatingTags, A5-S13) and puts the old list back when the save fails.
import React, { useEffect, useRef, useState } from "react";
import { liveBrain } from "@goserve/api-client";
import { RateCard } from "./RateCard";
import { TagRow } from "./TagRow";
import { DishThumbs, sendThumb, type Dish } from "./DishThumbs";
import { rateRowSaver, type RateRowState } from "./rateRow";

type Field = "food" | "rider";
type Read = (orderId: string) => Promise<liveBrain.MyRatingTags | null>;
type SaveStars = (orderId: string, field: Field, score: number) => Promise<boolean>;
type SaveTags = (orderId: string, field: Field, tags: readonly string[]) => Promise<true | null | { refused: string }>;
export type RateStart = { food: number | null; rider: number | null; hasRider: boolean; foodTags: string[]; riderTags: string[]; loadFailed: boolean };
/** What the order page passes: the api-client functions by default; a test or a preview passes fakes or a start. */
export type RateDeps = { read?: Read; saveStars?: SaveStars; saveTags?: SaveTags; start?: RateStart; dishes?: Dish[]; saveThumbs?: typeof liveBrain.saveDishThumbs };

/** The read, never a rejection: null or a throw is a failed read. */
export async function loadRate(orderId: string, hadRider: boolean, read: Read = liveBrain.readMyRatingTags): Promise<RateStart> {
  const r = await read(orderId).catch(() => null);
  return r ? { ...r, loadFailed: false } : { food: null, rider: null, hasRider: hadRider, foodTags: [], riderTags: [], loadFailed: true };
}

/** One tag save: true keeps the new list; anything else puts the old one back and says so. */
export async function saveTagPick(orderId: string, field: Field, old: string[], next: string[], save: SaveTags = liveBrain.saveMyRatingTags): Promise<{ tags: string[]; failed: boolean }> {
  const r = await save(orderId, field, next).catch(() => null);
  return r === true ? { tags: next, failed: false } : { tags: old, failed: true };
}

export function RateCardLive({ orderId, hadRider, read, start, ...saves }: { orderId: string; hadRider: boolean } & RateDeps) {
  const [got, setGot] = useState<RateStart | null>(start ?? null);
  useEffect(() => {
    if (start) return;
    let on = true;
    void loadRate(orderId, hadRider, read).then((s) => on && setGot(s));
    return () => { on = false; };
  }, [orderId]);
  if (!got) return null;
  return <RateCardFrom orderId={orderId} start={got} {...saves} />;
}

/** 11-S17: `dishes` adds a thumbs row per dish after the stars; left out (or empty), no dish rows. */
export function RateCardFrom({ orderId, start, saveStars = liveBrain.saveMyRating, saveTags, dishes = [], saveThumbs }: { orderId: string; start: RateStart } & Omit<RateDeps, "read" | "start">) {
  // Saved stars show from the start; `saved: null` keeps the head empty until a tap, as web (its rows fill only on a tap).
  const [rows, setRows] = useState<Partial<Record<Field, RateRowState>>>(() => ({
    food: { shown: start.food, saved: null, busy: false, failed: false },
    rider: { shown: start.rider, saved: null, busy: false, failed: false },
  }));
  const [tags, setTags] = useState<Record<Field, string[]>>({ food: start.foodTags, rider: start.riderTags });
  const [tagFailed, setTagFailed] = useState(false);
  const [thumbs, setThumbs] = useState<Record<string, boolean>>({});
  const pickThumb = (dishId: string, liked: boolean | null) => {
    setThumbs((t) => { const n = { ...t }; if (liked === null) delete n[dishId]; else n[dishId] = liked; return n; });
    void sendThumb(orderId, dishId, liked, saveThumbs);
  };
  const savers = useRef<Partial<Record<Field, ReturnType<typeof rateRowSaver>>>>({});
  const saverOf = (f: Field) => (savers.current[f] ??= rateRowSaver(f, start[f], (x, n) => saveStars(orderId, x, n), (s) => setRows((r) => ({ ...r, [f]: s }))));
  const toggle = (f: Field) => (next: string[]) => {
    const old = tags[f];
    setTags((t) => ({ ...t, [f]: next }));
    void saveTagPick(orderId, f, old, next, saveTags).then((r) => { setTags((t) => ({ ...t, [f]: r.tags })); setTagFailed(r.failed); });
  };
  const fields: Field[] = start.hasRider ? ["food", "rider"] : ["food"];
  return (
    <RateCard hasRider={start.hasRider} rows={rows} loadFailed={start.loadFailed} tagFailed={tagFailed} onTap={(f, n) => saverOf(f).tap(n)}>
      <DishThumbs dishes={dishes} picks={thumbs} onPick={pickThumb} />
      {fields.map((f) => <TagRow key={f} field={f} score={rows[f]?.shown ?? null} picked={tags[f]} onToggle={toggle(f)} />)}
    </RateCard>
  );
}
