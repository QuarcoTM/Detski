import Stripe from "stripe";
import { transact } from "../../../lib/db";
import { day, now } from "../../../lib/model";
export async function POST(req: Request) {
  try {
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
    const event = stripe.webhooks.constructEvent(
      await req.text(),
      req.headers.get("stripe-signature")!,
      process.env.STRIPE_WEBHOOK_SECRET!,
    );
    if (event.type === "checkout.session.expired") {
      const session = event.data.object;
      await transact(async ({ rows, save }) => {
        const b = rows.find(
          (r) => r.kind === "booking" && r.checkout === session.id,
        );
        if (b && !b.paid)
          await save({ ...b, checkout: null, attempt: (b.attempt || 0) + 1 });
      });
    }
    if (
      event.type === "checkout.session.completed" ||
      event.type === "checkout.session.async_payment_succeeded"
    ) {
      const x = event.data.object;
      if (x.payment_status === "paid" && x.amount_total && x.currency === "eur")
        await transact(async ({ rows, save }) => {
          const b = rows.find(
            (r) =>
              r.kind === "booking" &&
              r.id === x.metadata?.booking &&
              r.checkout === x.id,
          );
          if (!b) throw Error();
          if (b.paid) return;
          b.paid = x.amount_total! / 100;
          await save(b);
          await save({
            kind: "income",
            id: crypto.randomUUID(),
            date: day(),
            created: now(),
            price: b.paid,
            name: "Капаро " + b.id,
            type: "Рожден ден",
          });
        });
    }
    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: "Невалидно събитие" }, { status: 400 });
  }
}
