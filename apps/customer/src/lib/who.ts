import type { liveAuth } from "@goserve/api-client";
import type { SavedAddress } from "./addresses";

type Api = {
  signedIn(): Promise<liveAuth.Who | null>;
  supportPhone(): Promise<string | null>;
  listAddresses(): Promise<SavedAddress[] | null>;
};
type Apply = {
  signedIn(v: boolean): void;
  who(w: liveAuth.Who): void;
  supportPhone(p: string | null): void;
  saved(list: SavedAddress[]): void;
  /** CR-0002: the server was not reached and the phone holds a saved sign-in: the no-internet screen, the sign-in kept. */
  offline?(): void;
};

/** Who is signed in (web App.tsx 1088-1104), then for a real customer the help number and the saved rows (web 651-671).
 *  Runs at the start and again after each sign-in at the wall (FND-0188). After a sign-in (`again`) a read that says
 *  "guest" is a failed read (client.ts signedIn turns an error into a guest): it changes nothing, so the customer who just
 *  signed in is not sent back to the wall. Returns the stop function for the effect's cleanup. */
export function readWho(api: Api, apply: Apply, again: boolean): () => void {
  let alive = true;
  void api.signedIn().then((w) => {
    if (!alive || !w) return;
    if (w.offline && !again) return apply.offline?.();
    if (again && !w.signedIn) return;
    apply.signedIn(w.signedIn);
    apply.who(w);
    if (!w.signedIn) return;
    void api.supportPhone().then((p) => { if (alive) apply.supportPhone(p); });
    void api.listAddresses().then((list) => { if (alive && list) apply.saved(list); });
  });
  return () => { alive = false; };
}

/** S22b, web lib/auth.ts 6-7 (d7bd130, signedInName): the name Account shows as "Signed in as": the Google name, else the
 *  email. A guest, or a phone sign-in with neither, has none (Account then offers Continue with Google). */
export const accountName = (w: Pick<liveAuth.Who, "signedIn" | "name" | "email">): string | null =>
  w.signedIn ? w.name || w.email || null : null;

/** What Account's Continue with Google does (S22c). A live build signs in with Android's own Google sheet, the same call as
 *  the wall (web SignIn googleInApp, d7bd130); a mock build opens the code sheet. A failure gives web's line; a closed sheet
 *  gives nothing. */
export type AccountGoogle = { kind: "sheet" } | { kind: "done" } | { kind: "none" } | { kind: "error"; line: string };
export async function accountGoogle(live: boolean, signIn: () => Promise<liveAuth.GoogleResult>): Promise<AccountGoogle> {
  if (!live) return { kind: "sheet" };
  const r = await signIn();
  return r.ok ? { kind: "done" } : r.message ? { kind: "error", line: r.message } : { kind: "none" };
}
