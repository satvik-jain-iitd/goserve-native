// Card CR-0024 (design review G-02, owner 10 Dec 2026): one shared scroll cue for every app. Port of web app/src/lib/scrollEdges.ts (8028c403).
// The rules are web's, word for word: a box that hides 48 dp or more shows a 12 dp shadow on its visible end while anything is below, and a 36 dp
// "See below" strip docked on what it meets when the screen opens; the strip goes after the first scroll. Under 48 dp: nothing.
// Native has no DOM to walk: the box tells its own sizes (onLayout, onContentSizeChange, onScroll), kept in a CueModel; ScrollCue.tsx draws it.

export function edgeState(scrollTop: number, clientHeight: number, scrollHeight: number): { scrolled: boolean; more: boolean } {
  return { scrolled: scrollTop > 1, more: scrollTop + clientHeight < scrollHeight - 1 };
}

export const CUE_MIN = 48;   // dp a box must hide before it gets any cue (label 7)
export const CUE_H = 36;     // the strip
export const SHADOW_H = 12;  // the shadow

/** What the cue of one box shows. overflow: all the box can scroll; hidden: dp below the visible end now; scrolled: scrolled since it opened. */
export function cueState(overflow: number, hidden: number, scrolled: boolean): { shadow: boolean; strip: boolean } {
  if (overflow < CUE_MIN) return { shadow: false, strip: false };
  return { shadow: hidden > 1, strip: !scrolled && hidden >= CUE_MIN };
}

/** Kitchen New and Cooking: the strip comes back when the list has more orders than before and the newest one starts below the edge. */
export function orderArrived(before: number, now: number, newestTop: number, edge: number): boolean {
  return now > before && newestTop >= edge - 1;
}

export type Span = { top: number; bottom: number };
/** Where a tap on "See below" scrolls the box: the named target into view, else the first item that starts under the strip, else one screen down.
 *  All positions are on the screen; the answer is the new scroll offset, kept inside what the box can scroll. */
export function tapScroll(scrollTop: number, maxScroll: number, viewTop: number, edge: number, target: Span | null, items: Span[]): number {
  const room = edge - viewTop;
  const into = (s: Span) => scrollTop + (s.bottom - s.top > room - 16 ? s.top - viewTop - 8 : s.bottom - edge + 16);
  const first = items.find((s) => s.bottom > edge - CUE_H + 1);
  const to = target ? into(target) : first ? into(first) : scrollTop + Math.round(room * 0.85);
  return Math.max(0, Math.min(maxScroll, Math.round(to)));
}

/** One box: its visible height, its content height, the offset now, the offset it opened at (or a new order came), and whether it was scrolled. */
export type CueModel = { view: number; content: number; y: number; start: number; scrolled: boolean };
export const cueStart: CueModel = { view: 0, content: 0, y: 0, start: 0, scrolled: false };
export const cueLaid = (m: CueModel, view: number, content: number): CueModel => ({ ...m, view, content });
export const cueScroll = (m: CueModel, y: number): CueModel => ({ ...m, y, scrolled: m.scrolled || Math.abs(y - m.start) > 2 });
/** The kitchen's new order below the edge: See below comes back (web orderArrived). */
export const cueAgain = (m: CueModel): CueModel => ({ ...m, scrolled: false, start: m.y });
/** off: an open sheet or a full-screen panel (the pin map) is over the box. A box under 60 dp (web) or not laid out yet gets nothing. */
export function cueShow(m: CueModel, off: boolean): { shadow: boolean; strip: boolean } {
  if (off || m.view < 60) return { shadow: false, strip: false };
  const overflow = m.content - m.view;
  return cueState(overflow, Math.max(0, Math.round(overflow - m.y)), m.scrolled);
}
/** The offset a tap scrolls to. target and items are in the list's own place (a child's onLayout y); the box's top is 0 and its end the edge. */
export function cueTap(m: CueModel, target?: Span | null, items: Span[] = []): number {
  const on = (s: Span): Span => ({ top: s.top - m.y, bottom: s.bottom - m.y });
  return tapScroll(m.y, Math.max(0, m.content - m.view), 0, m.view, target ? on(target) : null, items.map(on));
}
