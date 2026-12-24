// The sample data of the drawings: the same values the web gate uses, in the app's own types. All of it is invented sample data.
// From web b91fcdf, app/tests/e2e: locked/menu12.ts, locked/addresses.spec.ts, locked/place.spec.ts, screensSteps.ts,
// helpers.ts, signin-steps.ts and locked/way-in.spec.ts. A value changes here only when it changes there.
import { dishToMenuItem } from "@goserve/api-client";
import type { MenuItem } from "@goserve/domain-models";
import type { Looked, Recent, SavedAddress, Spot } from "../lib/addresses";
import type { StoredPlace } from "../lib/place";

const NAMES = ["Veg thali", "Rajma chawal", "Chhole chawal", "Kadhi chawal", "Khichdi", "Aloo paratha", "Methi paratha", "Besan cheela", "Uttapam", "Litti chokha", "Poha", "Luchi aloo"];
const WORDS = ["Dal, sabzi, rice, 3 rotis, salad", "Slow-cooked rajma, steamed rice, onion and lemon", "Spiced chhole, steamed rice, green chutney", "Besan kadhi, rice, aloo bhujiya", "Dal khichdi with papad and ghee", "Two parathas, curd, pickle",
  "Two parathas with tamatar chutney", "Two cheelas with hari chutney", "With sambar and nariyal chutney", "Roasted litti, chokha, ghee", "Poha and jalebi, with chai", "Luchi, aloo dum, a rasgulla"];
const RUPEES = [125, 110, 110, 100, 90, 80, 80, 70, 90, 90, 60, 80];

/** The 12 dishes (web MENU12), turned into MenuItem by the same code that reads the server's rows. */
export const DISHES: MenuItem[] = NAMES.map((name, i) => dishToMenuItem({
  id: `d${i}`, name, price_paise: RUPEES[i] * 100, image_url: `https://img.test/${String(i).padStart(2, "0")}.webp`, image_credit: null,
  veg: true, category: i === 0 ? "Thali" : i < 5 ? "Mains" : i < 9 ? "Breakfast" : "Bihar specials", available: true, description: WORDS[i],
}));

/** The kitchen page (web PAGE12). The app has no type for it yet, so it keeps the server's shape. */
export const PAGE12 = {
  today_photo: "0a1b2c3d-0000-4000-8000-0123456789aa/0a1b2c3d-0000-4000-8000-0123456789ab.webp",
  banner: [{ object: "app:tadka", line: "", under: "" }, { object: "app:roti", line: "", under: "" }],
  top_dish: "d1",
  food: { name: "Hauz Khas Kitchen", address: "12 Sample Road, Hauz Khas", fssai: "10000000000000", allergens: ["milk", "wheat", "peanuts", "nuts", "mustard", "sesame", "soy"] },
};

/** The sample address the map reads (web GEO). */
export const GEO: Looked & { locality: string; town: string } = { address: "Sample Garden Colony, Sample Road, Sampletown, Sample State 900001", pin: "900001", locality: "Sample Garden Colony", town: "Sampletown" };
/** A place that no kitchen reaches. */
export const FAR_PLACE: Looked = { pin: "110099", address: "Sector 62, Noida, Uttar Pradesh 201301" };
/** The offer of the co-founder's letter, in paise: with an offer (v3-012) and without (v3-012b). */
export const LETTER_OFFER = { on: 10000, off: 0 };
/** The place on the menu (web PLACE_WORDS and placeAt). */
export const MENU_PLACE: StoredPlace = { address: "Flat 4, Green Park", pin: "110016", lat: 28.59, lng: 77.26, house: "", landmark: "", confirmed: true, id: null };
export const LONG_ADDRESS = "Flat 1203, Tower B, Shri Radha Krishna Residency Phase 2, Near Old Hanuman Mandir, Kankarbagh Main Road, Patna, Bihar 800020";

export const SAMPLE_PHONE = "9876543210";
export const SAMPLE_EMAIL = "asha@example.com";
/** The clock of the drawings: the greeting depends on it. */
export const NINE = new Date(2026, 9, 27, 9, 0, 0);

// Web BOARD_ROWS and RECENT_ROWS. Web's pin_code is `pin` here.
const BOARD: SavedAddress[] = [
  { id: "h1", label: "Home", address: "Z-900, In front of the Sample Park gate, Sample Garden Colony, Sampletown, Sample State 900001", pin: "110016", lat: 28.5677, lng: 77.2432, last_used_at: "2026-11-08T10:00:00Z" },
  { id: "o1", label: "Office", address: "2nd floor, Sample Road, near the bus stand, Sampletown 900001", pin: "110016", lat: 28.5947, lng: 77.2432, last_used_at: "2026-11-07T10:00:00Z" },
  { id: "b1", label: "Parents", address: "Flat 00, Sample Nagar, Block K, Example Nagar Phase 2, Samplepur 900002", pin: "110016", lat: 26.0677, lng: 77.2432, last_used_at: "2026-11-06T10:00:00Z" },
  { id: "w1", label: "Work", address: "000/0, Sample House Block Zero, Gali Number 0, Test Enclave, Testnagar 900003", pin: "110016", lat: 28.5677, lng: 72.2432, last_used_at: "2026-11-05T10:00:00Z" },
  { id: "s1", label: "Friend", address: "Room no. 000, beside Sample Tower, Example Nagar, Testpura, Examplecity 900004", pin: "110016", lat: 21.0677, lng: 77.2432, last_used_at: "2026-11-04T10:00:00Z" },
];
// The app's Recent has no house, landmark or used_at, so web's three are left out.
const RECENTS: Recent[] = [
  { id: "r1", name: "Sample Nagar", address: "Flat 2, near the park gate, Sample Nagar", pin: "110016", lat: 28.5711, lng: 77.246 },
  { id: "r2", name: "Example Market", address: "Shop 9, Example Market, Sampletown", pin: "110016", lat: 28.5615, lng: 77.2389 },
];

// The phone's point on the deliver steps (web setGeolocation).
const HERE: Spot = { lat: 28.5677, lng: 77.2432 };

/** The saved addresses and recent places of each step of the web gate, by the step's name. `here`: the phone's point
 *  (none when its location is off). `place`: the stored place, set when the last address was deleted. */
export const SAVED_BY_STEP: Record<"deliver-recents" | "deliver-all" | "deliver-empty" | "location-off", { saved: SavedAddress[]; recents: Recent[]; here: Spot | null; place: StoredPlace | null }> = {
  "deliver-recents": { saved: BOARD.slice(0, 2), recents: RECENTS, here: HERE, place: null },
  "deliver-all": { saved: BOARD, recents: [], here: HERE, place: null },
  "deliver-empty": { saved: [], recents: [], here: HERE, place: { address: "Where you are now", pin: "110016", lat: 28.5677, lng: 77.2432, house: "", landmark: "", confirmed: false, id: null } },
  "location-off": { saved: BOARD, recents: [], here: null, place: null },
};
