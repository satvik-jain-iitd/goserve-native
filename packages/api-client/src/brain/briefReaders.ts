// F5-S20: the real readers of the morning brief (F5-S12 readBriefInputs), and the one call that reads a day with them.
// No reader asks a personal column (name, phone, address, a map point), and none reads rider_pings.
import { addDays, type BriefInputs, type IstDay } from "@goserve/brain";
import { kitchenNamesOf } from "../live";
import { readBriefInputs, type BriefClient, type BriefReaders } from "./briefInputs";
import { checkHealthDayLive } from "./dataHealthLive";
import { readHealthRun } from "./dataHealth";
import { readDiaryDays } from "./diaryDays";
import { readNotebook } from "./notebook";
import { readSeats } from "./readSeats";

export const BRIEF_READERS: BriefReaders = {
  notebook: (day, c) => readNotebook({ from: `${day}T00:00:00+05:30`, to: `${addDays(day, 1)}T00:00:00+05:30` }, c),
  healthRun: (day, c) => readHealthRun(day, c),
  healthLive: (day, c) => checkHealthDayLive(day, c),
  diary: (days, c) => readDiaryDays(days, c),
  kitchenNames: (c) => kitchenNamesOf(c),
  seats: (kitchenId, c) => readSeats(kitchenId, c),
  // ponytail: no extra line until A1-S10 and A4-S08 have readers; wiring each is one line later.
  extraCameIn: async () => [],
};

export const readBriefDay = (day: IstDay, c?: BriefClient): Promise<BriefInputs> => readBriefInputs(day, BRIEF_READERS, c);
