import { cookies } from "next/headers";
import { dispatch, login, limit, Problem, deliver } from "../../lib/service";
import { ZodError } from "zod";
import { after } from "next/server";
export async function POST(req: Request) {
  try {
    if (
      !req.headers.get("content-type")?.startsWith("application/json") ||
      req.headers.get("origin") !==
        (process.env.SITE_URL || new URL(req.url).origin)
    )
      throw new Problem("Невалиден произход.");
    const raw = await req.text();
    if (raw.length > 32000) throw new Problem("Прекалено голяма заявка.");
    const a = JSON.parse(raw),
      auth = ["register", "login", "forgot", "recover"].includes(a.action);
    const ip = process.env.VERCEL ? req.headers.get("x-real-ip") : "local";
    const cat = auth
      ? "auth"
      : ["order", "book", "signup"].includes(a.action)
        ? "write"
        : "read";
    if (a.action === "lookup") await limit(ip + "booking-lookup", 10);
    else await limit(ip + cat, auth ? 10 : cat === "write" ? 12 : 240);
    if (auth) return Response.json(await login(a));
    const result = await dispatch(a, (await cookies()).get("center")?.value);
    if (a.action === "logout") (await cookies()).delete("center");
    if (["book", "manage"].includes(a.action)) after(deliver);
    return Response.json(result);
  } catch (e) {
    const msg =
      e instanceof Problem
        ? e.message
        : e instanceof ZodError
          ? "Проверете данните и формата на полетата."
          : String(e).includes("capacity")
            ? "Няма достатъчно свободни маси или места."
            : String(e).includes("duplicate")
              ? "Заявката вече е регистрирана."
              : "Заявката не бе изпълнена. Проверете данните и опитайте отново.";
    if (!(e instanceof Problem || e instanceof ZodError))
      console.error((e as Error).name, (e as { code?: string }).code);
    return Response.json({ error: msg }, { status: 400 });
  }
}
