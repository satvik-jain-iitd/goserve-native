// F4-S22: the turn-on and turn-off sheet. QA's pick (owner delegated, 12 Dec): the gate's reasons in full ink (rule 28),
// the owner's yes note when the gate passed, then Turn off and Turn on side by side, half width each, Turn on (main) on the
// right (rule 29); Turn off is red, on the left (card, rule 31). A missing button leaves its half empty, so the other never
// moves. All the rules come from seatSheet.ts (F4-S25); this file draws and calls onSave. The file is not named
// SeatSheet.tsx: on a Mac's disk "./SeatSheet" would find seatSheet.ts first.
import React, { useState } from "react";
import { Text, View, type TextStyle, type ViewStyle } from "react-native";
import { InkButton, InkSheet, InkSheetField, InkSheetHead, sheetLayout, useInk } from "@goserve/ui-components";
import type { Seat, SeatGate } from "@goserve/brain";
import type { liveBrain } from "@goserve/api-client";
import { seatSavedMessage, seatSheetOf, seatTurnOff, seatTurnOn } from "./seatSheet";
import { seatRowsOf } from "./seatWords";

export type SeatSave = Parameters<typeof liveBrain.saveSeat>[0];
type OnSave = (s: SeatSave) => Promise<{ ok: boolean } | null>;

/** One tap: the words to show after it (null: saved). A blank note or a failed gate sends nothing; a throw is a failed save. */
export async function seatPress(which: "on" | "off", seat: Seat, gate: SeatGate, note: string, onSave: OnSave): Promise<string | null> {
  const change = which === "on" ? seatTurnOn(gate, note) : seatTurnOff(seat);
  if (!change) return null;
  if ("message" in change) return change.message;
  const result = await onSave({ kitchenId: seat.kitchenId, kind: seat.kind, adviser: seat.adviser, dailyCap: seat.dailyCap, ...change }).catch(() => null);
  return seatSavedMessage(result);
}

/** W17B: the sheet's props from a seat gate read (liveBrain.readSeatGate). No read: no sheet. */
export const seatSheetPropsOf = (read: { seat: Seat; gate: SeatGate } | null, onSave: OnSave, onClose: () => void): SeatSheetProps | undefined =>
  read ? { seat: read.seat, gate: read.gate, onSave, onClose } : undefined;

export interface SeatSheetProps {
  seat: Seat;
  gate: SeatGate;
  onSave: OnSave;
  onClose?: () => void;
  /** Tests and previews: the note and the words it opens with. */
  start?: { note?: string; said?: string };
  testID?: string;
}

export const SeatSheet: React.FC<SeatSheetProps> = ({ seat, gate, onSave, onClose, start, testID = "seat-sheet" }) => {
  const { tokens } = useInk();
  const s = sheetLayout(tokens);
  const [note, setNote] = useState(start?.note ?? "");
  const [said, setSaid] = useState<string | null>(start?.said ?? null);
  const show = seatSheetOf(gate, seat);
  const label = seatRowsOf([], seat.kitchenId)?.find((r) => r.kind === seat.kind)?.label ?? seat.kind;
  const press = (which: "on" | "off") => { void seatPress(which, seat, gate, note, onSave).then(setSaid); };
  const close = onClose ?? (() => {});
  const half = { flex: 1, paddingHorizontal: 12 } as ViewStyle;
  return (
    <InkSheet label={label} onClose={onClose} testID={testID}>
      <InkSheetHead title={label} onClose={close} />
      {show.reasons.map((r) => <Text key={r} style={s.lead as TextStyle}>{r}</Text>)}
      {show.showTurnOn ? <InkSheetField label="The owner's yes" value={note} onChangeText={(t) => { setNote(t); setSaid(null); }} testID="seat-yes-note" /> : null}
      <View style={{ flexDirection: "row", gap: 8, marginTop: 12 } as ViewStyle}>
        {show.showTurnOff ? <InkButton variant="danger" label="Turn off" onPress={() => press("off")} style={half} testID="seat-turn-off" /> : <View style={half} />}
        {show.showTurnOn ? <InkButton label="Turn on" onPress={() => press("on")} style={half} testID="seat-turn-on" /> : <View style={half} />}
      </View>
      <Text style={[s.note as TextStyle, { color: tokens.color.mdOnSurface }]} accessibilityLiveRegion="polite">{said ?? ""}</Text>
    </InkSheet>
  );
};
