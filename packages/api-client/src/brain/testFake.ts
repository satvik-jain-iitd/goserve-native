// Test helper for the brain reads (not a test file itself). One fake Supabase client that answers by table name.
// select, eq, in, gte, lt and order record what was asked and filter the rows like the server would, so a test
// can check both the question and the answer. `await` works through `then`.
type Answer = { data?: Record<string, unknown>[]; error?: unknown; throws?: boolean };
export const MISSING = { code: "PGRST205", message: "Could not find the table" };

const t = (v: unknown) => (typeof v === "string" && !Number.isNaN(Date.parse(v)) ? Date.parse(v) : (v as number));

export function fakeDb(tables: Record<string, Answer>) {
  const asked: string[] = [];
  const from = (name: string) => {
    asked.push(name);
    const a = tables[name] ?? { error: MISSING };
    let rows = a.data ?? [];
    const q = {
      select: (cols: string) => (asked.push(`select ${cols}`), q),
      eq: (k: string, v: unknown) => (asked.push(`${k}=${v}`), (rows = rows.filter((r) => r[k] === v)), q),
      in: (k: string, vs: unknown[]) => (asked.push(`${k} in ${vs.join(",")}`), (rows = rows.filter((r) => vs.includes(r[k]))), q),
      gte: (k: string, v: unknown) => (asked.push(`${k}>=${v}`), (rows = rows.filter((r) => t(r[k]) >= t(v))), q),
      lt: (k: string, v: unknown) => (asked.push(`${k}<${v}`), (rows = rows.filter((r) => t(r[k]) < t(v))), q),
      order: (k: string, o?: { ascending?: boolean }) => (asked.push(`order ${k} ${o?.ascending === false ? "desc" : "asc"}`), (rows = [...rows].sort((x, y) => t(x[k]) - t(y[k]))), q),
      then: (ok: (r: { data: unknown; error: unknown }) => unknown, bad?: (e: unknown) => unknown) =>
        a.throws ? Promise.reject(new Error("network")).then(ok, bad) : Promise.resolve({ data: a.error ? null : rows, error: a.error ?? null }).then(ok, bad),
    };
    return q;
  };
  return { client: { from } as never, asked };
}
