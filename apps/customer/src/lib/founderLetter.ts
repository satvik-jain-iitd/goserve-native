// CR-0093: the words of the co-founder's letter, in one place. The screen and the shared text are both made from this list,
// so they cannot drift apart. Same as web app/src/lib/founderLetter.ts at b91fcdf and the drawings v3-012 and v3-012b.
// There is always a promise: with an offer it names the amount; with no offer the promise is the message itself.
export const SITE = "https://justgoserve.com/";
export const KICKER = "A letter from co-founder Satvik Jain";
export const TITLE = ["You found us early.", "Thank you."];
export const RULE = "At GoServe we have one rule.";
export const MOTTO = ["Pahle banda, phir dhanda.", "People first, business after."];
export const SIGN = "Satvik";

/** The paragraphs before the rule. `off` is the bold part of the promise. The rupee sign is typed here, as web does. */
export function letterParas(place: string, offerPaise: number | null) {
  const off = offerPaise ? `₹${Math.round(offerPaise / 100)} off` : "we will message you first";
  return {
    off,
    paras: [
      `We don't reach ${place} yet. I am sorry you came all this way for nothing today.`,
      "We are a small, new kitchen, and we are growing fast. You trusted us first. That means a lot to me.",
      `So here is my promise: the day we open in ${place}, ${offerPaise ? `your first order is ${off}. We will message you.` : `${off}.`}`,
    ],
  };
}

/** The letter as text for a share sheet. One blank line between parts, the site last. WhatsApp bold (stars) on the title and the motto's first line only. */
export function letterText(place: string, offerPaise: number | null) {
  return [KICKER, `*${TITLE.join(" ")}*`, ...letterParas(place, offerPaise).paras, RULE, `*${MOTTO[0]}*\n${MOTTO[1]}`, SIGN, SITE].join("\n\n");
}

// "H-12", "4/3" and "Flat 9" are houses. "Sector 14" is a place.
const HOUSE = /^(flat|house|h\.? ?no|plot|shop|floor)\b|^[a-z]{0,3}[-/ ]?\d+[a-z]?([-/]\d+[a-z]?)*$/i;

/** The place the letter names: the first part of the address that is not a house number. With none (a map pin only): the postal code. */
export const letterPlace = (address: string, pin: string | null): string =>
  address.split(",").map((x) => x.trim()).find((x) => x && !HOUSE.test(x)) ?? (pin || "your area");
