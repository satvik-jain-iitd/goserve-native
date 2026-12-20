// The customer's sign-in on the test server. Port of web at 62d2cf4: lib/otp.ts (the phone code, the email and password
// way, moving a guest's orders) and lib/deviceOwner.ts with lib/supabase.ts ensureCustomerSession (story 1586: a real
// user's lost sign-in shows the wall, never a guest). Web keeps its marks in localStorage; the app keeps them in its
// saved values. The words of a refusal are the server's; only a lost network or an answer that is not JSON gets ours.
import { isAuthRetryableFetchError, type SupabaseClient } from "@supabase/supabase-js";
import { ensureSession, getClient, savedValues, server, serverFetch, type KeyValue } from "./live";
export { useFetch } from "./live";

type Session = { access_token: string; refresh_token: string };
export type OtpResult = { ok: true; phone?: string; session?: Session } | { ok: false; error: string; message: string };
export type OtpFail = OtpResult & { ok: false };
export type EmailState = "new" | "password" | "google";

const NETWORK: OtpFail = { ok: false, error: "network", message: "Could not reach GoServe. Try again." };
const FAULTS: Record<string, string> = { otp_unavailable: "Codes are down for a moment. Try again in a minute." };
const FAULT = "Something went wrong on our side. Try again in a minute.";
const WRONG_PASSWORD: OtpFail = { ok: false, error: "wrong_password", message: "Wrong password. Forgot it? Change email or use another way." };
const NOT_MOVED: OtpFail = { ok: false, error: "claim_failed", message: "You are signed in. Your orders from before did not move to this account. Sign in again to try once more." };
export const toPhone = (digits: string) => `+91${digits}`;

// ---- who holds the phone (web lib/deviceOwner.ts) ----
export const OWNER_KEY = "gs-device-user";
export const GUEST_KEY = "gs-device-guest";   // "1" when the account that holds the phone is a guest
const PERSONAL = ["gs-place", "gs-pin", "gs-kitchen", "gs-draft", "gs_alerts_asked", "gs-joined-session"];
const marks = (): KeyValue | null => savedValues();

/** Story 1586: the holder of the phone was a real user. A guest login that shows up later must not take the phone from them. */
export const wasSignedIn = (s: KeyValue | null = marks()): boolean => { try { return !!s && !!s.getItem(OWNER_KEY) && s.getItem(GUEST_KEY) !== "1"; } catch { return false; } };

/** The signed-in user takes the phone; another account's personal keys go (story 1115). Answers true when it cleared them. */
export function claimDevice(who: { id: string; guest: boolean } | null, s: KeyValue | null = marks(), live = false): boolean {
  try {
    if (!who || !s) return false;
    const owner = s.getItem(OWNER_KEY);
    if (who.guest && wasSignedIn(s)) return false;   // a guest over a real owner is a lost login, not a new person
    const other = !!owner && owner !== who.id && !(live && s.getItem(GUEST_KEY) === "1");   // a guest finishing their own sign-in keeps the area and draft
    if (other) for (const k of PERSONAL) s.removeItem(k);
    if (owner !== who.id) s.setItem(OWNER_KEY, who.id);
    if (who.guest) s.setItem(GUEST_KEY, "1"); else s.removeItem(GUEST_KEY);
    return other;
  } catch { return false; }
}
/** Story 1996: a Sign out on purpose ends this person's hold: their area, draft and alerts ask go. The owner mark stays. */
export function leaveDevice(s: KeyValue | null = marks()): void { try { if (s) for (const k of PERSONAL) s.removeItem(k); } catch { /* nothing to clear */ } }
const markGuest = () => { try { marks()?.setItem(GUEST_KEY, "1"); } catch { /* blocked */ } };
async function who(c: SupabaseClient): Promise<{ id: string; guest: boolean } | null> {
  const u = (await c.auth.getSession().catch(() => null))?.data.session?.user;
  return u ? { id: u.id, guest: u.is_anonymous === true } : null;
}

// ---- the customer's session (web lib/supabase.ts) ----
export class SessionEnded extends Error { constructor() { super("The sign-in ended."); } }
/** A real user, or SessionEnded when the phone's real owner lost the login. A phone that never had a real user gets a first (guest) login. */
export async function ensureCustomerSession(c: SupabaseClient = getClient()): Promise<string> {
  const u = (await c.auth.getSession()).data.session?.user;
  if (u && !u.is_anonymous) return u.id;
  if (wasSignedIn()) throw new SessionEnded();
  return u ? u.id : ensureSession(c);
}

// ---- the otp function (verify_jwt is on: every call carries a bearer token) ----

async function otpFetch(route: string, body: object, token?: string): Promise<Response> {
  const { url, key } = server();
  const t = token || (await getClient().auth.getSession().catch(() => null))?.data.session?.access_token || key;
  return serverFetch(`${url}/functions/v1/otp/${route}`, { method: "POST", headers: { "content-type": "application/json", apikey: key, authorization: `Bearer ${t}` }, body: JSON.stringify(body) });
}
async function call(route: "send" | "verify" | "claim" | "email-signup", body: object, token?: string): Promise<OtpResult> {
  try {
    const res = await otpFetch(route, body, token);
    const a = await res.json().catch(() => null);
    if (res.ok && a?.ok) return { ok: true, phone: typeof a.phone === "string" ? a.phone : undefined, session: a.signed_in && a.session?.access_token ? a.session : undefined };
    if (a?.ok === false && typeof a.error === "string") return { ok: false, error: a.error, message: typeof a.message === "string" ? a.message : FAULTS[a.error] ?? FAULT };
    return NETWORK;
  } catch {
    return NETWORK;
  }
}
const guestToken = async () => (await getClient().auth.getSession().catch(() => null))?.data.session?.access_token ?? "";
async function becomeOwner(s: Session, guest: string, phone?: string): Promise<OtpResult> {
  markGuest();   // story 1139: a guest becoming the old account keeps the phone's area and draft
  const { error } = await getClient().auth.setSession(s);
  if (error) return NETWORK;
  const moved = guest ? await call("claim", { guest_token: guest }, s.access_token) : { ok: true as const };
  if (moved.ok) claimDevice(await who(getClient()), marks(), true);
  return moved.ok ? { ok: true, phone } : NOT_MOVED;
}

/** The phone code (story 551): sent as the phone's own login (the app makes a guest login when it opens, web App.tsx). */
export const sendCode = (phone: string): Promise<OtpResult> => call("send", { phone });
/** Story 1586/1959: the code links the number to the guest, or signs the guest in as the number's owner and moves the guest's orders. */
export async function verifyCode(phone: string, code: string): Promise<OtpResult> {
  const guest = await guestToken();
  const r = await call("verify", { phone, code }, guest);
  if (!r.ok) return r;
  if (r.session) return await becomeOwner(r.session, guest, phone);
  try { await getClient().auth.refreshSession(); claimDevice(await who(getClient()), marks(), true); } catch { /* the next open reads it */ }
  return r;
}
/** Epic 1953: what the email step shows next. */
export async function emailState(email: string): Promise<{ ok: true; state: EmailState } | OtpFail> {
  try {
    const res = await otpFetch("email", { email });
    const a = await res.json().catch(() => null);
    if (res.ok && a?.ok && ["new", "password", "google"].includes(a.state)) return { ok: true, state: a.state };
    if (a?.ok === false && typeof a.error === "string") return { ok: false, error: a.error, message: typeof a.message === "string" ? a.message : FAULTS[a.error] ?? FAULT };
    return NETWORK;
  } catch {
    return NETWORK;
  }
}
export async function emailSignUp(email: string, password: string): Promise<OtpResult> {
  const guest = await guestToken();
  const r = await call("email-signup", { email, password }, guest);
  if (!r.ok) return r;
  return r.session ? await becomeOwner(r.session, guest) : NETWORK;
}
export async function emailSignIn(email: string, password: string): Promise<OtpResult> {
  const guest = await guestToken();
  markGuest();
  const c = getClient();
  const { data, error } = await c.auth.signInWithPassword({ email, password }).catch(() => ({ data: { session: null }, error: { status: 0 } as { status?: number } }));
  if (error) return error.status === 400 ? WRONG_PASSWORD : error.status === 429 ? { ok: false, error: "too_many_tries", message: "Too many tries. Wait a few minutes, or use another way." } : NETWORK;
  if (!data.session) return NETWORK;
  const moved = guest ? await call("claim", { guest_token: guest }, data.session.access_token) : { ok: true as const };
  if (moved.ok) claimDevice(await who(c), marks(), true);
  return moved.ok ? { ok: true } : NOT_MOVED;
}
/** Story 1959: can a code reach a number at all? null when it could not be asked (then the mobile way is not shown). */
export async function readMobileReady(): Promise<boolean | null> {
  try {
    const res = await otpFetch("ready", {});
    const a = await res.json().catch(() => null);
    return typeof a?.ready === "boolean" ? a.ready : null;
  } catch {
    return null;
  }
}

// ---- which sign-in ways show (web lib/otpSwitch.ts, lib/otpGate.ts) ----
// Story 829 / 1961: two rows in `settings` the admin flips, read at start, again when they change (the event only says
// "something changed"), by a poll, and when the app comes back to the front. The last read is kept for offline (story 1106).
export type SwitchName = "otp_login_on" | "email_login_on";
export const OTP_LAST_KEY = "gs-otp-last";
export const EMAIL_LAST_KEY = "gs-email-last";

/** true or false when the row says so, null when it is missing, not a boolean, or could not be read. */
export async function readSwitch(name: SwitchName, c: Pick<SupabaseClient, "from"> = getClient()): Promise<boolean | null> {
  try {
    const { data, error } = await c.from("settings").select("value").eq("name", name).maybeSingle();
    return !error && typeof data?.value === "boolean" ? data.value : null;
  } catch {
    return null;
  }
}
/** Watch one switch. `front` says whether the app is in front (a backgrounded phone does not ask every few seconds); `onFront` gives a way to hear it come back. */
export function watchSwitch(name: SwitchName, onChange: (on: boolean | null) => void, o: { pollMs?: number; front?: () => boolean; onFront?: (f: () => void) => () => void; c?: Pick<SupabaseClient, "from" | "channel" | "removeChannel"> } = {}): () => void {
  const c = o.c ?? getClient();
  let alive = true;
  const read = () => { void readSwitch(name, c).then((v) => { if (!alive) return; if (typeof v === "boolean") { try { marks()?.setItem(name === "otp_login_on" ? OTP_LAST_KEY : EMAIL_LAST_KEY, v ? "1" : "0"); } catch { /* no memory */ } } onChange(v); }); };
  read();
  const channel = c.channel(`login-switch-${name}`).on("postgres_changes" as never, { event: "*", schema: "public", table: "settings", filter: `name=eq.${name}` } as never, read).subscribe();
  const pollMs = o.pollMs ?? 8000;
  const timer = pollMs > 0 ? setInterval(() => { if (!o.front || o.front()) read(); }, pollMs) : undefined;
  const stopFront = o.onFront?.(read);
  return () => { alive = false; if (timer) clearInterval(timer); stopFront?.(); void c.removeChannel(channel); };
}
/** The phone code way: the setting, else the last one this phone read, else off (native has no build value or phone override). */
export const otpWayOn = (setting: boolean | null, s: KeyValue | null = marks()): boolean => {
  if (setting !== null) return setting;
  try { const last = s?.getItem(OTP_LAST_KEY); return last === "1"; } catch { return false; }
};
/** The email way: the setting, else the last one this phone read; a phone that never read the row shows no email way. */
export const emailWayOn = (setting: boolean | null, s: KeyValue | null = marks()): boolean => {
  if (setting !== null) return setting;
  try { return s?.getItem(EMAIL_LAST_KEY) === "1"; } catch { return false; }
};

// ---- who is signed in (web App.tsx 1088-1104) ----
/** offline (CR-0002): the server could not be reached and the phone holds a real user's sign-in; it is kept. */
export type Who = { signedIn: boolean; phone: string | null; name: string | null; email: string | null; offline?: boolean };
/** Web 4142eb3b supabase.ts unreachable (CR-0002): no network or a dropped request; not an answer about the login. */
export const unreachable = (e: unknown): boolean =>
  isAuthRetryableFetchError(e) || (typeof e === "object" && e !== null && (e as { unreachable?: unknown }).unreachable === true);
/** The answer when who is signed in could not be read: offline when the server was not reached and the phone held a real
 *  user (web holdsSignIn; native reads the owner mark, wasSignedIn), else signed out as before. */
export const offlineWho = (e: unknown, s: KeyValue | null = marks()): Who =>
  ({ signedIn: false, phone: null, name: null, email: null, ...(unreachable(e) && wasSignedIn(s) ? { offline: true } : {}) });
/** The phone's login (a guest's is made when there is none). signedIn: a real user, not a guest. */
export async function whoIsSignedIn(c: SupabaseClient = getClient()): Promise<Who> {
  await ensureSession(c);
  const { data, error } = await c.auth.getUser();
  if (!data.user && error) throw error;   // read by the caller: offlineWho
  const u = data.user && !data.user.is_anonymous ? data.user : null;
  const meta = (u?.user_metadata ?? {}) as { full_name?: string; name?: string };
  return { signedIn: !!u, phone: u?.phone ? u.phone.replace(/^91/, "") : null, name: meta.full_name ?? meta.name ?? null, email: u?.email ?? null };
}
/** Story 1586: the phone's real owner lost the login (signed out elsewhere, or refused). Returns a stop function. */
export function watchSignOut(onEnded: () => void, c: SupabaseClient = getClient()): () => void {
  const { data } = c.auth.onAuthStateChange((event) => { if (event === "SIGNED_OUT" && wasSignedIn()) onEnded(); });
  return () => data.subscription.unsubscribe();
}

// ---- Google (web lib/auth.ts googleInApp, W6 / ADR-029) ----
// Android's own account sheet gives an ID token with the raw nonce whose hash Google signed (the native module answers
// "token nonce" or a cause word; null where the module is not in the build). "link" (the customer app) keeps the guest, so
// the guest's orders stay; "signin" (kitchen, rider, admin) becomes the Google user. One sign-in at a time.
export type GoogleResult = { ok: true } | { ok: false; message: string | null };   // message null: the sheet was closed
let googleInFlight: Promise<GoogleResult> | null = null;
/** The way out the line names: every other way the welcome shows (owner note 1, 20 Dec). `true` is the older "mobile only". */
export type GoogleWaysOut = boolean | { mobile: boolean; email: boolean };
const wayOut = (o: GoogleWaysOut): string => {
  const { mobile, email } = typeof o === "boolean" ? { mobile: o, email: false } : o;
  return mobile && email ? " Continue with your mobile number or email instead." : mobile ? " Continue with your mobile number instead." : email ? " Continue with your email instead." : "";
};
export function googleSignIn(mode: "link" | "signin", ask: () => Promise<string | null>, orWays: GoogleWaysOut = false): Promise<GoogleResult> {
  return (googleInFlight ??= googleOnce(mode, ask, wayOut(orWays)).finally(() => { googleInFlight = null; }));
}
async function googleOnce(mode: "link" | "signin", ask: () => Promise<string | null>, way: string): Promise<GoogleResult> {
  const fail: GoogleResult = { ok: false, message: "Could not sign in with Google. Try again." };
  const got = await ask();
  if (got === "cancelled") return { ok: false, message: null };
  if (got === "noaccount") return { ok: false, message: `There is no Google account on this phone.${way}` };
  if (got === null || got === "noservices") return { ok: false, message: `Google sign-in does not work on this phone.${way}` };
  const [token, nonce, extra] = got.split(" ");
  if (!token || !nonce || extra !== undefined) return fail;
  const creds = { provider: "google" as const, token, nonce };
  const c = getClient();
  try {
    if (mode === "link") markGuest();   // story 1139: the guest finishing their own sign-in keeps the area and draft
    let { error } = mode === "signin" ? await c.auth.signInWithIdToken(creds) : await c.auth.linkIdentity(creds);
    if (error && mode === "link" && (error.code === "identity_already_exists" || /already linked/i.test(error.message))) ({ error } = await c.auth.signInWithIdToken(creds));   // story 635: that Google account is another user's: this phone becomes it
    if (error) return fail;
  } catch { return fail; }
  claimDevice(await who(c), marks(), true);
  return { ok: true };
}

/** Story 771 (Google Play): the database function deletes this person's data and the login. Null when it worked, else the line. */
export async function deleteMyAccount(c: SupabaseClient = getClient()): Promise<string | null> {
  const { data, error } = await c.rpc("delete_my_account");
  if (error) return "Could not delete the account. Check your connection and try again.";
  const d = data as { ok?: boolean; message?: unknown } | null;
  if (d && d.ok === false) return String(d.message ?? "Could not delete the account.");
  try { await c.auth.signOut(); } catch { /* the login is already gone on the server */ }
  return null;
}
/** "Forget me on this phone" (web forgetMe): the session ends; the caller wipes what the phone remembers. */
export async function signOutCustomer(c: SupabaseClient = getClient()): Promise<void> {
  leaveDevice();
  try { await c.auth.signOut({ scope: "local" }); } catch { /* offline: the local wipe still runs */ }
}
