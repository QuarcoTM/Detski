import postgres from "postgres";
import { runTransaction } from "../../../lib/db";
const db = postgres(Deno.env.get("SUPABASE_DB_URL")!, {
  prepare: false,
  max: 2,
  idle_timeout: 5,
  connect_timeout: 6,
});
export function transact(fn, write = true, kinds?) {
  return runTransaction(
    (cb) => db.begin((sql) => cb((q, args) => sql.unsafe(q, args))),
    fn,
    write,
    kinds,
  );
}
