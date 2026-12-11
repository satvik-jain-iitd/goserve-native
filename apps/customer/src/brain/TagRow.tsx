// A5-S16: what went wrong, under a low score (3 stars or fewer, rating_ask@1). QA's pick (12 Dec): full-width rows, one
// per tag, tap to pick many, and skippable: nothing has to be picked. The words come from RATING_TAGS only.
// A tap asks checkTagPick first; a refused pick (a 4th tag) sends nothing. The caller saves with saveMyRatingTags (A5-S27).
import React from "react";
import { Pressable, Text, View, type TextStyle, type ViewStyle } from "react-native";
import { InkIcon, inkType, useInk, type InkTokens } from "@goserve/ui-components";
import { RATING_ASK_PARAMS, checkTagPick, tagsToAsk, type RatingAskParams, type RatingTagCode } from "@goserve/brain";

type Field = "food" | "rider";

/** The picked list after one tap on `code`, or null when the pick is refused (then nothing is sent). */
export function nextTags(picked: readonly string[], code: string, field: Field, score: number | null, params: RatingAskParams): RatingTagCode[] | null {
  const next = picked.includes(code) ? picked.filter((t) => t !== code) : [...picked, code];
  const r = checkTagPick(field, next, score, params);
  return r.ok ? r.tags : null;
}

/** The rows sit inside the rate card: a line above each, 44 high, the words left and a tick right when picked. */
export const tagLayout = ({ color, size }: InkTokens) =>
  ({
    ask: { paddingHorizontal: size.space4, paddingTop: 12, paddingBottom: 4, borderTopWidth: 1, borderTopColor: color.mdOutlineVariant, ...inkType("body", 400, 14, 20.3), color: color.textMuted },
    row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: size.tap, paddingHorizontal: size.space4, borderTopWidth: 1, borderTopColor: color.mdOutlineVariant },
    rowOn: { backgroundColor: color.mdSurfaceVariant },
    word: { flex: 1, ...inkType("body", 400, 16, 23.2), color: color.mdOnSurface },
    wordOn: { ...inkType("body", 600, 16, 23.2) },
  }) as const;

const ASK: Record<Field, string> = { food: "What went wrong with the food?", rider: "What went wrong with the delivery?" };

export function TagRow({ field, score, picked, params = RATING_ASK_PARAMS, onToggle }: {
  field: Field; score: number | null; picked: readonly string[]; params?: RatingAskParams; onToggle(tags: RatingTagCode[]): void;
}) {
  const { tokens } = useInk();
  const tags = tagsToAsk(field, score, params);
  if (tags.length === 0) return null;
  const s = tagLayout(tokens);
  const tap = (code: string) => { const n = nextTags(picked, code, field, score, params); if (n) onToggle(n); };
  return (
    <View testID={`tags-${field}`}>
      <Text style={s.ask as TextStyle}>{ASK[field]}</Text>
      {tags.map((t) => {
        const on = picked.includes(t.code);
        return (
          <Pressable key={t.code} style={[s.row as ViewStyle, on && (s.rowOn as ViewStyle)]} accessibilityRole="checkbox" accessibilityLabel={t.label}
            accessibilityState={{ checked: on, selected: on }} aria-selected={on} onPress={() => tap(t.code)} testID={`tag-${field}-${t.code}`}>
            <Text style={[s.word as TextStyle, on && (s.wordOn as TextStyle)]}>{t.label}</Text>
            {on ? <InkIcon name="tick" size={20} color={tokens.color.mdPrimary} /> : null}
          </Pressable>
        );
      })}
    </View>
  );
}
