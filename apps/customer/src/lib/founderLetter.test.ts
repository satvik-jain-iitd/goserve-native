// CR-0093: the co-founder's letter as data. The words are those of the drawings v3-012 (offer on) and v3-012b (offer off).
// The sample places are web's, from its tests at b91fcdf.
import test from "node:test";
import assert from "node:assert/strict";
import { RULE, SITE, TITLE, letterParas, letterPlace, letterText } from "./founderLetter";

const WITH_OFFER = "So here is my promise: the day we open in Sector 62, your first order is ₹100 off. We will message you.";
const WITHOUT_OFFER = "So here is my promise: the day we open in Sector 62, we will message you first.";

test("founderLetter: the whole shared text with an offer, one blank line between the parts", () => {
  assert.equal(
    letterText("Sector 62", 10000),
    "A letter from co-founder Satvik Jain\n\n" +
      "*You found us early. Thank you.*\n\n" +
      "We don't reach Sector 62 yet. I am sorry you came all this way for nothing today.\n\n" +
      "We are a small, new kitchen, and we are growing fast. You trusted us first. That means a lot to me.\n\n" +
      "So here is my promise: the day we open in Sector 62, your first order is ₹100 off. We will message you.\n\n" +
      "At GoServe we have one rule.\n\n" +
      "*Pahle banda, phir dhanda.*\nPeople first, business after.\n\n" +
      "Satvik\n\n" +
      "https://justgoserve.com/",
  );
});

test("founderLetter: the two promise lines, word for word, each with its bold part", () => {
  const on = letterParas("Sector 62", 10000);
  const off = letterParas("Sector 62", null);
  assert.equal(on.paras[2], WITH_OFFER);
  assert.equal(off.paras[2], WITHOUT_OFFER);
  assert.deepEqual([on.off, off.off], ["₹100 off", "we will message you first"]);
  assert.equal(letterParas("Sector 62", 5000).off, "₹50 off", "the amount comes from the offer");
});

test("founderLetter: with no offer there is still a promise before the rule, and no amount", () => {
  for (const offer of [null, 0]) {
    const text = letterText("Sector 62", offer);
    assert.ok(text.includes(`${WITHOUT_OFFER}\n\n${RULE}`));
    assert.doesNotMatch(text, /₹|Rs\b|off\b/);
    assert.equal(text.split("\n\n").length, 9);
  }
});

test("founderLetter: the old address is gone, the new one is the last line", () => {
  assert.equal(SITE, "https://justgoserve.com/");
  for (const offer of [10000, null]) {
    const text = letterText("Sector 62", offer);
    assert.doesNotMatch(text, /letsdwelo/i);
    assert.ok(text.endsWith("\n\nhttps://justgoserve.com/"));
  }
});

test("founderLetter: the place is a name, never a house number; with no name the postal code, then 'your area'", () => {
  assert.deepEqual(
    [
      letterPlace("Kalkaji Extension, New Delhi, Delhi", "110019"),
      letterPlace("H-12, Kalkaji Extension, New Delhi", "110019"),
      letterPlace("Sector 14, Gurugram", "122001"),
      letterPlace("Flat 9, Rampur", null),
      letterPlace("", "110099"),
      letterPlace("", null),
    ],
    ["Kalkaji Extension", "Kalkaji Extension", "Sector 14", "Rampur", "110099", "your area"],
  );
});

test("founderLetter: each house word, and a number with a slash, is skipped for the place after it", () => {
  for (const house of ["Flat 9", "House 4", "H No 12", "Plot 7", "Shop 3", "Floor 2", "4/3"]) assert.equal(letterPlace(`${house}, Rampur`, "110099"), "Rampur", house);
});

test("founderLetter: the title is two lines, as drawing v3-012-d", () => {
  assert.deepEqual(TITLE, ["You found us early.", "Thank you."]);
});
