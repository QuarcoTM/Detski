import postgres from "npm:postgres@3.4.9";
import { createHash, timingSafeEqual } from "node:crypto";

// Deploy the SHA-256 digest only. The random credential stays on the Next server.
const expected = Deno.env.get("DETSKI_KEY_SHA256") || "__KEY_DIGEST__";
const modules = [
  "content",
  "accounts",
  "restaurant",
  "parties",
  "reception",
  "warehouse",
  "finance",
  "events",
  "journal",
];
const db = postgres(Deno.env.get("SUPABASE_DB_URL")!, {
  prepare: false,
  max: 2,
  idle_timeout: 10,
  connect_timeout: 6,
});
const reply = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
Deno.serve(async (req) => {
  const digest = createHash("sha256")
    .update(req.headers.get("x-center-auth") || "")
    .digest("hex");
  if (
    req.method !== "POST" ||
    expected.length !== 64 ||
    !timingSafeEqual(
      new TextEncoder().encode(digest),
      new TextEncoder().encode(expected),
    )
  )
    return reply({}, 403);
  try {
    const media = req.headers.get("x-center-media");
    if (media) {
      if (!/^[a-f0-9-]{36}\.webp$/.test(media)) return reply({}, 400);
      const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
      const upload = req.headers.get("content-type") === "image/webp";
      const body = upload ? await req.arrayBuffer() : undefined;
      if (body && body.byteLength > 4000000) return reply({}, 413);
      const res = await fetch(
        Deno.env.get("SUPABASE_URL") +
          "/storage/v1/object/center-media/" +
          media,
        {
          headers: {
            Authorization: "Bearer " + key,
            apikey: key,
            "Content-Type": "image/webp",
          },
          method: upload ? "POST" : "GET",
          body,
        },
      );
      if (!res.ok) return reply({}, res.status);
      return upload
        ? reply({ ok: true })
        : new Response(res.body, { headers: { "Content-Type": "image/webp" } });
    }
    const a = await req.json();
    if (a.op === "limit") {
      const [row] =
        await db`insert into center.journal as j values(${a.key},'limit',jsonb_build_object('id',${a.key}::text,'kind','limit','n',1,'bucket',${a.bucket}::int)) on conflict(id) do update set data=jsonb_set(j.data,'{n}',to_jsonb((j.data->>'n')::int+1)) returning data`;
      if (Math.random() < 0.03)
        await db`delete from center.journal where kind='limit' and (data->>'bucket')::int<${a.bucket - 2}`;
      return reply({ n: row.data.n });
    }
    if (a.op === "read") {
      const tables = modules.filter((k) => a.tables.includes(k));
      if (!tables.length) return reply({}, 400);
      const union = tables
        .map((k) => "select data from center." + k + " where kind <> 'limit'")
        .join(" union all ");
      const [snapshot] = await db.unsafe(
        "select revision::text,coalesce((select jsonb_agg(data) from (" +
          union +
          ") records),'[]'::jsonb) as rows from center.version where singleton",
      );
      return reply(snapshot);
    }
    if (a.op !== "write" || !Array.isArray(a.changes) || a.changes.length > 500)
      return reply({}, 400);
    const result = await db.begin(async (tx) => {
      await tx`select pg_advisory_xact_lock(91471)`;
      const [v] =
        await tx`select revision::text from center.version where singleton for update`;
      if (v.revision !== a.revision) return { conflict: true };
      for (const change of a.changes) {
        if (!modules.includes(change.table)) throw Error("module");
        const name = "center." + change.table,
          r = change.row;
        if (change.remove)
          await tx.unsafe("delete from " + name + " where id=$1 and kind=$2", [
            r.id,
            r.kind,
          ]);
        else
          await tx.unsafe(
            "insert into " +
              name +
              " as t(id,kind,data) values($1,$2,$3::text::jsonb) on conflict(id) do update set data=excluded.data where t.kind=excluded.kind",
            [r.id, r.kind, JSON.stringify(r)],
          );
      }
      return { ok: true };
    });
    return reply(result);
  } catch (err) {
    const message = String(err);
    return reply(
      {
        error: message.includes("capacity")
          ? "capacity"
          : message.includes("duplicate")
            ? "duplicate"
            : "database",
      },
      400,
    );
  }
});
