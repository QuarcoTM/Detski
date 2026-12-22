import { viaGateway, snapshot } from "./gateway";
import postgres from "postgres";
import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs/promises";
import { Row, Rows } from "./model";
import { seed } from "./seed";
export const groups: Record<string, string[]> = {
  content:
    "site zone rate package extra gallery faq legal holiday promo settings".split(
      " ",
    ),
  accounts: ["user", "staff", "shift", "session"],
  restaurant: ["category", "item", "table", "order"],
  parties: ["booking"],
  reception: ["visit", "card"],
  warehouse: ["stock", "movement", "recipe", "supplier"],
  finance: ["income", "expense"],
  events: ["event", "signup"],
  journal: ["audit", "limit", "mail"],
};
type Run = (sql: string, args?: any[]) => Promise<any[]>;
type Transaction = <T>(fn: (q: Run) => Promise<T>) => Promise<T>;
const globalDb = globalThis as typeof globalThis & {
  center?: Promise<Transaction>;
};
async function init(): Promise<Transaction> {
  let tx: Transaction;
  if (process.env.DATABASE_URL) {
    const db = postgres(process.env.DATABASE_URL, {
      prepare: false,
      max: 4,
      idle_timeout: 5,
      ssl: process.env.DB_LOCAL ? "disable" : "verify-full",
    });
    tx = async (fn) =>
      db.begin((sql) => fn(async (s, a) => sql.unsafe(s, a))) as any;
  } else {
    if (process.env.NODE_ENV === "production" && !process.env.LOCAL_MODE)
      throw Error("DATABASE_URL missing");
    const db = new PGlite(process.env.DATA_PATH || ".data");
    for (const file of (await fs.readdir("supabase/migrations")).sort())
      await db.exec(await fs.readFile("supabase/migrations/" + file, "utf8"));
    tx = (fn) =>
      db.transaction((t) => fn(async (s, a) => (await t.query(s, a)).rows));
  }
  await tx(async (q) => {
    await q("select pg_advisory_xact_lock(91471)");
    if (!(await q("select id from center.content where id='site'")).length)
      for (const r of seed) await put(q, r);
  });
  return tx;
}
export function table(kind: string) {
  const name = Object.keys(groups).find((k) => groups[k].includes(kind));
  if (!name) throw Error("kind");
  return "center." + name;
}
export async function put(q: Run, r: Row) {
  const result = await q(
    "insert into " +
      table(r.kind) +
      " as t(id,kind,data) values($1,$2,$3::text::jsonb) on conflict(id) do update set data=excluded.data where t.kind=excluded.kind" +
      (r.kind === "booking" ? " returning data->>'bookingCode' as code" : ""),
    [r.id, r.kind, JSON.stringify(r)],
  );
  if (r.kind === "booking") {
    if (result[0]?.code) r.bookingCode = result[0].code;
    else delete r.bookingCode;
  }
}
export async function transact<T>(
  fn: (a: {
    rows: Rows;
    save: (r: Row) => Promise<void>;
    remove: (r: Row) => Promise<void>;
    q: Run;
  }) => Promise<T>,
  write = true,
  kinds?: string[],
) {
  if (viaGateway()) {
    const tables = Object.keys(groups).filter(
      (k) => !kinds || groups[k].some((x) => kinds.includes(x)),
    );
    return snapshot(
      tables,
      (k) => table(k).slice(7),
      async (all, save, remove) => {
        if (tables.includes("content") && !all.some((x) => x.kind === "site")) {
          for (const row of seed) await save(structuredClone(row));
        }
        const rows = all
          .filter((x) => !kinds || kinds.includes(x.kind))
          .sort(
            (a, b) =>
              (a.order || 0) - (b.order || 0) ||
              String(b.created || "").localeCompare(a.created || "") ||
              a.id.localeCompare(b.id, "bg", { numeric: true }),
          );
        return fn({
          rows,
          save: async (r) => {
            await save(r);
            const i = rows.findIndex((x) => x.id === r.id && x.kind === r.kind);
            if (i === -1) rows.push(r);
            else rows[i] = r;
          },
          remove,
          q: async () => {
            throw Error("Raw SQL unavailable");
          },
        });
      },
    );
  }
  const tx = await (globalDb.center ??= init());
  return runTransaction(tx, fn, write, kinds);
}
export function runTransaction<T>(
  tx: Transaction,
  fn: (a: {
    rows: Rows;
    save: (r: Row) => Promise<void>;
    remove: (r: Row) => Promise<void>;
    q: Run;
  }) => Promise<T>,
  write: boolean,
  kinds?: string[],
) {
  return tx(async (q) => {
    if (write) await q("select pg_advisory_xact_lock(91471)");
    const rows: Rows =
      kinds?.length === 0
        ? []
        : (
            await q(
              Object.entries(groups)
                .filter(([, v]) => !kinds || v.some((x) => kinds.includes(x)))
                .map(
                  ([k]) =>
                    "select data from center." +
                    k +
                    (k === "journal"
                      ? " where kind='audit' or kind='mail'"
                      : ""),
                )
                .join(" union all "),
            )
          )
            .map((r) => r.data)
            .filter((r) => !kinds || kinds.includes(r.kind))
            .sort(
              (a, b) =>
                (a.order || 0) - (b.order || 0) ||
                String(b.created || "").localeCompare(a.created || "") ||
                a.id.localeCompare(b.id, "bg", { numeric: true }),
            );
    return fn({
      q,
      rows,
      save: async (r) => {
        await put(q, r);
        const i = rows.findIndex((x) => x.kind === r.kind && x.id === r.id);
        if (i < 0) rows.push(r);
        else rows[i] = r;
      },
      remove: async (r) => {
        await q("delete from " + table(r.kind) + " where id=$1 and kind=$2", [
          r.id,
          r.kind,
        ]);
      },
    });
  });
}
