// The live check (CI): the apps' read calls against the test server, with the build's public key. It prints counts and
// yes/no only, never a value of the server's, a phone number or a key. It refuses any server but the test one.
//   EXPO_PUBLIC_SUPABASE_URL=... EXPO_PUBLIC_SUPABASE_ANON_KEY=... npx tsx packages/api-client/scripts/live-check.ts
import { appendFileSync } from "node:fs";
import { chooseKitchen, ensureSession, fetchDoorMethods, fetchKitchens, fetchMenuRows, getClient, isOpenNow, readFee, readSupportPhone, useServer } from "../src/live";

const TEST_HOST = /^tmxyiz/;   // the test project; production must never be used here (owner's rule)
const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? "";
const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? "";

type Line = { call: string; ok: boolean; says: string };
const lines: Line[] = [];
const step = async (call: string, run: () => Promise<string>) => {
  try { lines.push({ call, ok: true, says: await run() }); } catch (e) { lines.push({ call, ok: false, says: (e as { message?: string; code?: string }).code ?? (e as Error).message?.slice(0, 80) ?? "error" }); }
};

async function main() {
  if (!url || !key) { console.log("live check: the server's address or key is not set; nothing checked"); return; }
  const host = new URL(url).hostname;
  if (!TEST_HOST.test(host)) { console.log("live check: refused, this is not the test server"); process.exit(1); }
  useServer(url, key);
  let kitchens: Awaited<ReturnType<typeof fetchKitchens>> = [];
  await step("kitchens (no sign-in)", async () => { kitchens = await fetchKitchens(); return `${kitchens.length} kitchens, ${kitchens.filter((k) => isOpenNow(k, new Date())).length} open now`; });
  if (!lines[0].ok) {
    await step("guest sign-in", async () => { await ensureSession(); return "a guest session"; });
    await step("kitchens (as a guest)", async () => { kitchens = await fetchKitchens(); return `${kitchens.length} kitchens, ${kitchens.filter((k) => isOpenNow(k, new Date())).length} open now`; });
  }
  const real = kitchens.filter((k) => !k.synthetic);
  const first = real[0] ?? kitchens[0];
  if (first) {
    const pin = first.pin_codes[0] ?? "";
    await step("which kitchen serves its own pin code", async () => chooseKitchen(kitchens, pin).kind);
    await step("menu of one kitchen", async () => { const d = await fetchMenuRows(first.id); return `${d.length} dishes, ${d.filter((x) => x.available === false).length} sold out`; });
  }
  await step("ways to pay at the door", async () => { const m = await fetchDoorMethods(); return m.length ? m.join(", ") : "none on"; });
  await step("support number", async () => ((await readSupportPhone()) ? "set" : "not set"));
  await step("delivery fee", async () => ((await readFee()) ? "read, with the server's time" : "no answer"));
  await getClient().auth.signOut({ scope: "local" }).catch(() => undefined);

  const table = ["| Call | Answered | What it says |", "|---|---|---|", ...lines.map((l) => `| ${l.call} | ${l.ok ? "yes" : "no"} | ${l.says} |`)].join("\n");
  console.log(table);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## Live check (test server)\n\n${table}\n`);
  if (lines.some((l) => !l.ok)) process.exit(1);
}
void main();
