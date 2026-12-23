import { decide } from "./decision";
import { Printer } from "lucide-react";
import { Row, Rows, money } from "../lib/model";
import { childCount, timeLabel } from "../lib/parties";
import { Desk, displayDate } from "./desk";

const meals = (r: Row): Rows => (r.lines || []).slice(1);
const notes = (r: Row): Rows => (r.timeline || []).filter((x: Row) => x.memo);
function hours(r: Row) {
  const [h, m] = r.time.split(":").map(Number);
  return r.time + "–" + timeLabel((h + r.duration) * 60 + m);
}
function printPlan(parties: Rows) {
  const page = document.createElement("iframe");
  page.style.cssText =
    "position:fixed;left:-200vw;top:0;width:800px;height:900px;border:0";
  page.title = "План за екипа";
  document.body.append(page);
  const win = page.contentWindow!;
  const doc = win.document;
  doc.title = "План за екипа";
  doc.documentElement.lang = "bg";
  const style = doc.createElement("style");
  style.textContent =
    "body{font:15px/1.5 system-ui;color:#142d28}article{break-inside:avoid;border-top:2px solid;padding:12px 0;overflow-wrap:anywhere}p,h2{margin:4px 0;white-space:pre-wrap}";
  doc.head.append(style);
  const title = doc.createElement("h1");
  title.textContent = "Рождени дни · " + displayDate(parties[0].date, true);
  doc.body.append(title);
  for (const r of parties) {
    const block = doc.createElement("article");
    const add = (line: string, tag = "p") => {
      const el = doc.createElement(tag);
      el.textContent = line;
      block.append(el);
    };
    add([hours(r), r.bookingCode, r.status].filter(Boolean).join(" · "), "h2");
    add(
      childCount(r.kids) +
        " · възрастни " +
        r.adults +
        " · маси " +
        r.tables +
        (r.private ? " · частно събитие" : ""),
    );
    add(
      meals(r)
        .map((x) => x.qty + " × " + x.name)
        .join("\n") || "Без предварително меню",
    );
    if (r.note) add("От клиента · " + r.note);
    for (const n of notes(r)) add("От екипа · " + n.memo);
    doc.body.append(block);
  }
  win.onafterprint = () => page.remove();
  win.focus();
  win.print();
  setTimeout(() => page.remove(), 120000);
}
export function DailyPlan({ rows, date }: { rows: Rows; date: string }) {
  const active = rows
    .filter((r) => r.date === date && r.status === "Потвърдена")
    .sort((a, b) => a.time.localeCompare(b.time));
  const pending = rows.filter(
    (r) => r.date === date && r.status === "Нова",
  ).length;
  const food = new Map<string, number>();
  let kids = 0,
    adults = 0;
  for (const r of active) {
    kids += Number(r.kids);
    adults += Number(r.adults);
    for (const l of meals(r))
      food.set(l.name, (food.get(l.name) || 0) + Number(l.qty));
  }
  return (
    <section className="party-day">
      <div className="desk-line">
        <h3>План за деня · {displayDate(date)}</h3>
        {active.length > 0 && (
          <button className="d-link" onClick={() => printPlan(active)}>
            <Printer size={16} /> Отпечатай деня
          </button>
        )}
      </div>
      {active.length ? (
        <>
          <p>
            Потвърдени празници <b>{active.length}</b> · Деца <b>{kids}</b> ·
            Възрастни <b>{adults}</b>
          </p>
          {[...food].map(([name, qty]) => (
            <div key={name}>
              <b>{qty} ×</b> {name}
            </div>
          ))}
          {!food.size && <small>Без предварително меню</small>}
        </>
      ) : (
        <p>Няма потвърдени празници.</p>
      )}
      {pending > 0 && <small>Чакат потвърждение · {pending} извън плана</small>}
    </section>
  );
}
export function PartyDesk({ r, d }: { r: Row; d: Desk }) {
  const history: Rows = [...(r.timeline || [])]
    .sort((a, b) => a.created.localeCompare(b.created))
    .reverse();
  const paid = Number(r.paid || 0);
  return (
    <section className="party-tools">
      <div className="desk-line">
        <strong>
          {r.status === "Приключена"
            ? "Приключена"
            : r.noShow
              ? "Неявил се"
              : r.status === "Отказана"
                ? "Отказана"
                : "Остатък · " + money(r.total - paid)}
        </strong>
        <button className="d-link" onClick={() => printPlan([r])}>
          <Printer size={16} /> План за печат
        </button>
      </div>
      {paid > 0 ? (
        <>
          <p>
            {r.refunded ? "Върнато капаро" : "Получено капаро"} · {money(paid)}
          </p>
          {r.status === "Отказана" && !r.refunded && (
            <button
              className="d-button pale"
              disabled={d.busy}
              onClick={async () => {
                if (
                  await decide(
                    "Потвърждавате ли, че вече върнахте " +
                      money(paid) +
                      " на клиента? Това само коригира отчета и не превежда пари.",
                  )
                )
                  d.change("refundDeposit", { id: r.id, expected: paid });
              }}
            >
              Отбележи върнато капаро
            </button>
          )}
        </>
      ) : (
        r.status === "Потвърдена" &&
        r.total > 0 && (
          <details>
            <summary>Отбележи капаро на място</summary>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const amount = Number(
                  new FormData(e.currentTarget).get("amount"),
                );
                if (
                  await decide(
                    "Получено на място капаро от " +
                      money(amount) +
                      "? Сумата ще се отчете като приход.",
                  )
                )
                  d.change("cashDeposit", {
                    id: r.id,
                    amount,
                    expected: r.total,
                  });
              }}
            >
              <label>
                Получена сума в евро
                <input
                  name="amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  max={r.total}
                  required
                  inputMode="decimal"
                />
              </label>
              <button className="d-button" disabled={d.busy}>
                Потвърди капарото
              </button>
            </form>
          </details>
        )
      )}
      {notes(r).map((x) => (
        <p className="party-memo" key={x.id}>
          <b>За екипа</b> · {x.memo}
        </p>
      ))}
      <details>
        <summary>Добави вътрешна бележка</summary>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const memo = String(
              new FormData(e.currentTarget).get("memo"),
            ).trim();
            if (memo) d.change("staffNote", { id: r.id, memo });
          }}
        >
          <label>
            Само за екипа и печатния план
            <textarea
              name="memo"
              required
              maxLength={700}
              rows={3}
              placeholder="Например маси до прозореца"
            />
          </label>
          <button className="d-button" disabled={d.busy}>
            Добави бележка
          </button>
        </form>
      </details>
      <details>
        <summary>История на резервацията · {history.length}</summary>
        {history.map((x) => (
          <div key={x.id}>
            <small>
              {x.created.replace("T", " ")} · {x.actor}
            </small>
            {x.detail ||
              (
                {
                  book: "Заявка",
                  cancel: "Отказ",
                  manage: "Промяна от екипа",
                } as Record<string, string>
              )[x.action] ||
              x.action}
            {x.memo && " · " + x.memo}
          </div>
        ))}
        {!history.length && <p>Няма записани действия.</p>}
      </details>
    </section>
  );
}
