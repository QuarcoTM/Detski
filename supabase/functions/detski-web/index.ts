import {
  dispatch,
  login,
  limit,
  Problem,
  deliver,
  mailEnabled,
  maintenance,
} from "../../../lib/service";
import { catalog } from "../../../lib/catalog";
import { exposed, rights } from "../../../lib/model";
import { transact } from "./db";
import { ZodError } from "zod";
import { randomUUID } from "node:crypto";
const origin = "https://quarcotm.github.io";
const headers = {
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
  "Access-Control-Allow-Headers": "content-type, x-detski-session",
  "Cache-Control": "no-store",
  Vary: "Origin",
};
const json = (data, status = 200) => Response.json(data, { headers, status });
const list = () =>
  transact(async ({ rows }) => catalog(rows, mailEnabled()), false, [
    ...exposed,
    "visit",
    "settings",
  ]);
async function media(name: string, body?: ArrayBuffer) {
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  return fetch(
    Deno.env.get("SUPABASE_URL") + "/storage/v1/object/center-media/" + name,
    {
      headers: {
        apikey: key,
        Authorization: "Bearer " + key,
        "Content-Type": "image/webp",
      },
      method: body ? "POST" : "GET",
      body,
    },
  );
}
Deno.serve(async (req) => {
  try {
    if (req.method === "OPTIONS") return new Response(null, { headers });
    const url = new URL(req.url);
    if (req.method === "POST" && url.search === "?maintenance") {
      const secret = Deno.env.get("DETSKI_CRON_SECRET");
      if (!secret || req.headers.get("x-detski-cron") !== secret)
        return json({}, 403);
      await maintenance();
      return json({ ok: true });
    }
    if (req.method === "GET") {
      if (url.search === "?catalog") {
        const ip =
          req.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() ||
          "unknown";
        await limit(ip + "read", 240);
        return json(await list());
      }
      const name = url.searchParams.get("media");
      if (!name || !/^[a-f0-9-]{36}\.webp$/.test(name)) return json({}, 404);
      const path = "/api/media/" + name;
      if (!(await list()).some((x) => x.image === path || x.logo === path))
        return json({}, 404);
      const res = await media(name);
      return res.ok
        ? new Response(res.body, {
            headers: {
              ...headers,
              "Content-Type": "image/webp",
              "X-Content-Type-Options": "nosniff",
            },
          })
        : json({}, 404);
    }
    if (req.method !== "POST" || req.headers.get("origin") !== origin)
      return json({}, 403);
    const sid = req.headers.get("x-detski-session") || "";
    const ip =
      req.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() ||
      "unknown";
    if (req.headers.get("content-type") === "image/webp") {
      await limit(ip + "upload", 12);
      const { current } = await dispatch({ action: "profile" }, sid);
      if (!current || !rights(current.role).includes("site"))
        return json({}, 403);
      const bytes = await req.arrayBuffer();
      if (
        bytes.byteLength > 4000000 ||
        new TextDecoder().decode(bytes.slice(8, 12)) !== "WEBP"
      )
        return json({}, 400);
      const name = randomUUID() + ".webp";
      if (!(await media(name, bytes)).ok) return json({}, 400);
      return json({ url: "/api/media/" + name });
    }
    if (
      req.headers.get("content-type") !== "application/json" ||
      Number(req.headers.get("content-length")) > 32000
    )
      return json({}, 400);
    const raw = await req.text();
    if (raw.length > 32000) return json({}, 400);
    const a = JSON.parse(raw);
    const auth = ["register", "login", "forgot", "recover"].includes(a.action);
    const cat = auth
      ? "auth"
      : ["book", "signup", "order"].includes(a.action)
        ? "write"
        : "read";
    if (a.action === "lookup") await limit(ip + "booking-lookup", 10);
    else await limit(ip + cat, auth ? 10 : cat === "write" ? 12 : 240);
    if (a.action === "catalog") return json(await list());
    if (auth) {
      let session;
      const result = await login(a, (t) => {
        session = t;
      });
      return json({ ...result, session });
    }
    const result = await dispatch(a, sid);
    if (["book", "manage"].includes(a.action)) EdgeRuntime.waitUntil(deliver());
    return json(result);
  } catch (e) {
    const message =
      e instanceof Problem
        ? e.message
        : e instanceof ZodError
          ? "Проверете въведените данни."
          : String(e).includes("capacity")
            ? "Няма достатъчно места."
            : String(e).includes("duplicate")
              ? "Заявката вече е записана."
              : "Заявката не бе изпълнена. Опитайте отново.";
    return json({ error: message }, 400);
  }
});
