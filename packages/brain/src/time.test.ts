import { test } from "node:test";
import assert from "node:assert/strict";
import { isIsoTime, istDayOf, istHourOf, istWeekdayOf, minutesBetween } from "./time";

test("a UTC evening time is the next India day", () => {
  assert.equal(istDayOf("2026-12-11T19:00:00.000Z"), "2026-12-12");
  assert.equal(istDayOf("2026-12-11T18:29:59.000Z"), "2026-12-11");
});

test("the India hour and weekday of a time", () => {
  assert.equal(istHourOf("2026-12-11T07:30:00.000Z"), 13);
  assert.equal(istWeekdayOf("2026-12-11T07:30:00.000Z"), 5);
  assert.equal(istWeekdayOf("2026-12-12T19:00:00Z"), 0);
});

test("minutes between two times, with a sign", () => {
  assert.equal(minutesBetween("2026-12-11T13:00:00+05:30", "2026-12-11T13:41:30+05:30"), 41.5);
  assert.equal(minutesBetween("2026-12-11T13:41:30+05:30", "2026-12-11T13:00:00+05:30"), -41.5);
});

test("only a full ISO time with a zone is a time", () => {
  assert.equal(isIsoTime("yesterday"), false);
  assert.equal(isIsoTime("2026-12-11"), false);
  assert.equal(isIsoTime(12), false);
  assert.equal(isIsoTime("2026-12-11T13:05:00+05:30"), true);
  assert.equal(isIsoTime("2026-12-11T07:30:00.000Z"), true);
});

