// F2-S22: the words a diary key may not hold. Only F6 changes this list, as a new version.
import type { Params } from "./params";

export type DiaryGuardParams = Params & Readonly<{ refusedWords: readonly string[] }>;

export const DIARY_GUARD_PARAMS: DiaryGuardParams = Object.freeze({
  version: "diary_guard@1",
  refusedWords: Object.freeze(["name", "phone", "email", "address", "house", "landmark", "lat", "lng"]),
});
