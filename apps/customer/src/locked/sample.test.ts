// The sample data must be the web gate's own words and counts. The expected values are copied from web b91fcdf, app/tests/e2e.
import test from "node:test";
import assert from "node:assert/strict";
import { DISHES, FAR_PLACE, GEO, LONG_ADDRESS, NINE, PAGE12, SAMPLE_EMAIL, SAMPLE_PHONE, SAVED_BY_STEP } from "./sample";

test("12 dishes: name, one line, price in rupees", () => {
  assert.equal(DISHES.length, 12);
  assert.deepEqual(DISHES.map((d) => [d.name, d.description, d.price]), [
    ["Veg thali", "Dal, sabzi, rice, 3 rotis, salad", 125],
    ["Rajma chawal", "Slow-cooked rajma, steamed rice, onion and lemon", 110],
    ["Chhole chawal", "Spiced chhole, steamed rice, green chutney", 110],
    ["Kadhi chawal", "Besan kadhi, rice, aloo bhujiya", 100],
    ["Khichdi", "Dal khichdi with papad and ghee", 90],
    ["Aloo paratha", "Two parathas, curd, pickle", 80],
    ["Methi paratha", "Two parathas with tamatar chutney", 80],
    ["Besan cheela", "Two cheelas with hari chutney", 70],
    ["Uttapam", "With sambar and nariyal chutney", 90],
    ["Litti chokha", "Roasted litti, chokha, ghee", 90],
    ["Poha", "Poha and jalebi, with chai", 60],
    ["Luchi aloo", "Luchi, aloo dum, a rasgulla", 80],
  ]);
});

test("12 dishes: section, veg, id, picture, in stock", () => {
  assert.deepEqual(DISHES.map((d) => d.category), ["Thali", ...Array(4).fill("Mains"), ...Array(4).fill("Breakfast"), ...Array(3).fill("Bihar specials")]);
  assert.deepEqual(DISHES.map((d) => [d.id, d.imageUrl]), Array.from({ length: 12 }, (_, i) => [`d${i}`, `https://img.test/${String(i).padStart(2, "0")}.webp`]));
  assert.ok(DISHES.every((d) => d.isVeg && d.stockStatus === "in_stock"));
});

test("the kitchen page", () => {
  assert.equal(PAGE12.today_photo, "0a1b2c3d-0000-4000-8000-0123456789aa/0a1b2c3d-0000-4000-8000-0123456789ab.webp");
  assert.deepEqual(PAGE12.banner, [{ object: "app:tadka", line: "", under: "" }, { object: "app:roti", line: "", under: "" }]);
  assert.equal(DISHES.find((d) => d.id === PAGE12.top_dish)?.name, "Rajma chawal");
  assert.deepEqual(PAGE12.food, { name: "Hauz Khas Kitchen", address: "12 Sample Road, Hauz Khas", fssai: "10000000000000", allergens: ["milk", "wheat", "peanuts", "nuts", "mustard", "sesame", "soy"] });
});

test("the places: the sample address, the far place, the long address", () => {
  assert.deepEqual(GEO, { address: "Sample Garden Colony, Sample Road, Sampletown, Sample State 900001", pin: "900001", locality: "Sample Garden Colony", town: "Sampletown" });
  assert.deepEqual(FAR_PLACE, { pin: "110099", address: "Sector 62, Noida, Uttar Pradesh 201301" });
  assert.equal(LONG_ADDRESS, "Flat 1203, Tower B, Shri Radha Krishna Residency Phase 2, Near Old Hanuman Mandir, Kankarbagh Main Road, Patna, Bihar 800020");
});

test("the sample number, email and time", () => {
  assert.equal(SAMPLE_PHONE, "9876543210");
  assert.equal(SAMPLE_EMAIL, "asha@example.com");
  assert.deepEqual([NINE.getFullYear(), NINE.getMonth(), NINE.getDate(), NINE.getHours(), NINE.getMinutes()], [2026, 9, 27, 9, 0]);
});

test("saved addresses of each step: counts and words", () => {
  const five = [
    "Home: Z-900, In front of the Sample Park gate, Sample Garden Colony, Sampletown, Sample State 900001",
    "Office: 2nd floor, Sample Road, near the bus stand, Sampletown 900001",
    "Parents: Flat 00, Sample Nagar, Block K, Example Nagar Phase 2, Samplepur 900002",
    "Work: 000/0, Sample House Block Zero, Gali Number 0, Test Enclave, Testnagar 900003",
    "Friend: Room no. 000, beside Sample Tower, Example Nagar, Testpura, Examplecity 900004",
  ];
  const words = (s: keyof typeof SAVED_BY_STEP) => SAVED_BY_STEP[s].saved.map((a) => `${a.label}: ${a.address}`);
  assert.deepEqual(words("deliver-recents"), five.slice(0, 2));
  assert.deepEqual(words("deliver-all"), five);
  assert.deepEqual(words("deliver-empty"), []);
  assert.deepEqual(words("location-off"), five);
  assert.deepEqual(SAVED_BY_STEP["location-off"].saved.map((a) => [a.id, a.pin, a.lat, a.lng, a.last_used_at]), [
    ["h1", "110016", 28.5677, 77.2432, "2026-11-08T10:00:00Z"],
    ["o1", "110016", 28.5947, 77.2432, "2026-11-07T10:00:00Z"],
    ["b1", "110016", 26.0677, 77.2432, "2026-11-06T10:00:00Z"],
    ["w1", "110016", 28.5677, 72.2432, "2026-11-05T10:00:00Z"],
    ["s1", "110016", 21.0677, 77.2432, "2026-11-04T10:00:00Z"],
  ]);
  assert.deepEqual(SAVED_BY_STEP["deliver-recents"].recents, [
    { id: "r1", name: "Sample Nagar", address: "Flat 2, near the park gate, Sample Nagar", pin: "110016", lat: 28.5711, lng: 77.246 },
    { id: "r2", name: "Example Market", address: "Shop 9, Example Market, Sampletown", pin: "110016", lat: 28.5615, lng: 77.2389 },
  ]);
  for (const s of ["deliver-all", "deliver-empty", "location-off"] as const) assert.deepEqual(SAVED_BY_STEP[s].recents, []);
});
