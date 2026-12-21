import { deliver } from "../../../lib/service";
import { transact } from "../../../lib/db";
import { day, now } from "../../../lib/model";
export async function GET(req: Request) {
  if (
    !process.env.CRON_SECRET ||
    req.headers.get("authorization") !== "Bearer " + process.env.CRON_SECRET
  )
    return new Response(null, { status: 403 });
  await transact(async ({ rows, save, remove }) => {
    for (const r of rows) {
      if (r.kind === "session" && r.until < Date.now()) await remove(r);
      if (
        r.kind === "booking" &&
        r.reminder &&
        !r.reminded &&
        r.status === "Потвърдена" &&
        r.date === day(new Date(Date.now() + 86400000)) &&
        process.env.RESEND_API_KEY
      ) {
        await save({ ...r, reminded: true });
        await save({
          kind: "mail",
          id: crypto.randomUUID(),
          booking: r.id,
          status: "Напомняне за утре",
          created: now(),
        });
      }
    }
  });
  await deliver();
  return Response.json({ ok: true });
}
