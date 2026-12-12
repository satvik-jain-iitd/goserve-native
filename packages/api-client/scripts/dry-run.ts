// The dry run (CI, by hand only): the four test accounts walk real orders on the test server through the apps' own calls.
// It prints counts and yes/no only: never an email, a name, a phone, an address, a place, an order id or a token.
// It refuses any server but the test one, and any key but the public (anon) one.
//   EXPO_PUBLIC_SUPABASE_URL=... EXPO_PUBLIC_SUPABASE_ANON_KEY=... E2E_*=... npx tsx packages/api-client/scripts/dry-run.ts
import { getClient, keepSessionIn, useServer, type KeyValue } from "../src/live";

const TEST_REF = /^tmxyiz/;   // the test project; production must never be used here (owner's rule, check-settings.sh)

/** Null when the address is the test server and the key is its public key; else the one plain line why not. */
export function refuse(url: string, key: string): string | null {
  if (!url || !key) return "refused: the server's address or key is not set";
  let ref = "";
  try { ref = new URL(url).hostname.split(".")[0]; } catch { return "refused: the server's address is not an address"; }
  if (!TEST_REF.test(ref)) return "refused: this is not the test server";
  try {
    const part = key.split(".")[1] ?? "";
    const claims = JSON.parse(Buffer.from(part, "base64url").toString("utf8")) as { ref?: string; role?: string };
    if (claims.role !== "anon") return "refused: the key is not the public (anon) key";
    if (claims.ref !== ref) return "refused: the key is not for this server";
  } catch { return "refused: the key cannot be read"; }
  return null;
}

/** One count line. Only the number of rows is read, never what is in them. */
export const tally = (label: string, rows: readonly unknown[], of: number): string => `${label}: ${rows.length} of ${of}`;
/** The plain line of a failed step: the step, and only a code word of the error (never its message, which may carry data). */
export function failLine(step: string, e: unknown): string {
  const code = (e as { code?: unknown } | null)?.code;
  const word = typeof code === "string" && /^[a-z_]{1,40}$/.test(code) ? code : e instanceof Stop ? e.why : e instanceof Error ? e.constructor.name : "error";
  return `stopped at "${step}": ${word}`;
}
/** A failed step with our own plain words. */
export class Stop extends Error { constructor(public why: string) { super(why); } }

export type Role = "customer" | "kitchen" | "rider" | "admin";
const ROLES: Role[] = ["customer", "kitchen", "rider", "admin"];

// Each role keeps its sign-in in its own store; switching role points the apps' one client at that store (keepSessionIn).
const stores = new Map<Role, KeyValue>();
const storeOf = (): KeyValue => { const m = new Map<string, string>(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }; };
const ids = new Map<Role, string>();
/** The apps' calls now run as this role. */
export function actAs(role: Role): void {
  const s = stores.get(role);
  if (!s) throw new Stop(`${role} is not signed in`);
  keepSessionIn(s);
}

let current = "start";
const step = async <T>(name: string, run: () => Promise<T>): Promise<T> => { current = name; return run(); };

async function signIn(role: Role): Promise<boolean> {
  const name = role.toUpperCase();
  const email = process.env[`E2E_${name}_EMAIL`] ?? "", password = process.env[`E2E_${name}_PASSWORD`] ?? "";
  if (!email || !password) return false;
  stores.set(role, storeOf());
  actAs(role);
  const { data, error } = await getClient().auth.signInWithPassword({ email, password });
  if (error || !data.user) { stores.delete(role); return false; }
  ids.set(role, data.user.id);
  return true;
}

async function main(): Promise<void> {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? "", key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? "";
  const no = refuse(url, key);
  if (no) { console.log(`dry run: ${no}`); process.exit(1); }
  useServer(url, key);

  await step("sign in", async () => {
    for (const role of ROLES) {
      const ok = await signIn(role);
      console.log(`${role} signed in: ${ok ? "yes" : "no"}`);
      if (!ok) throw new Stop(`the ${role} account could not sign in`);
    }
  });
}

async function signOutAll(): Promise<void> {
  for (const role of stores.keys()) { actAs(role); await getClient().auth.signOut({ scope: "local" }).catch(() => undefined); }
}

if (process.argv[1]?.endsWith("dry-run.ts")) {
  main().then(
    async () => { await signOutAll(); console.log("dry run: done"); process.exit(0); },
    async (e) => { console.log(failLine(current, e)); await signOutAll(); process.exit(1); },
  );
}
