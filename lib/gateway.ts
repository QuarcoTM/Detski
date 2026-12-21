import { Row, Rows } from "./model";
export const viaGateway = () =>
  !!process.env.CENTER_GATEWAY_KEY && !process.env.DATABASE_URL;
export function remoteFetch(body: BodyInit, media?: string, upload = false) {
  return fetch(process.env.SUPABASE_URL + "/functions/v1/detski-center", {
    method: "POST",
    cache: "no-store",
    signal: AbortSignal.timeout(18000),
    headers: {
      "x-center-auth": process.env.CENTER_GATEWAY_KEY!,
      "Content-Type": upload ? "image/webp" : "application/json",
      ...(media ? { "x-center-media": media } : {}),
    },
    body,
  });
}
export async function gateway(data: object) {
  const res = await remoteFetch(JSON.stringify(data));
  const result = await res.json();
  if (!res.ok) throw Error(result.error || "gateway " + res.status);
  return result;
}
type Change = { remove: boolean; table: string; row: Row };
export async function snapshot<T>(
  tables: string[],
  map: (k: string) => string,
  fn: (
    rows: Rows,
    save: (r: Row) => Promise<void>,
    remove: (r: Row) => Promise<void>,
  ) => Promise<T>,
) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const { rows, revision } = await gateway({ op: "read", tables });
    const changes: Change[] = [];
    async function save(r: Row) {
      changes.push({
        remove: false,
        table: map(r.kind),
        row: structuredClone(r),
      });
      const i = rows.findIndex((x: Row) => x.id === r.id && x.kind === r.kind);
      if (i === -1) rows.push(r);
      else rows[i] = r;
    }
    async function remove(r: Row) {
      changes.push({
        remove: true,
        table: map(r.kind),
        row: { id: r.id, kind: r.kind },
      });
    }
    const result = await fn(rows, save, remove);
    if (!changes.length) return result;
    const wrote = await gateway({ op: "write", revision, changes });
    if (wrote.ok) return result;
    if (!wrote.conflict) break;
  }
  throw Error("Concurrent change");
}
