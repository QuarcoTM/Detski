"use client";
import { siteFetch, sitePath } from "../lib/site-path";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Row,
  Rows,
  fields,
  labels,
  stages,
  options,
  bool,
  numeric,
  roles,
  cost,
  money,
  now,
  day,
} from "../lib/model";
import { api, QR, useTask, Birthday } from "./flows";
import { bookableSeats, partySpace, timeLabel } from "../lib/parties";
import { Menu, X } from "lucide-react";
const rel = ["zone", "category", "item", "rate", "stock", "supplier", "staff"];
const captions: Record<string, string> = {
  ...Object.assign({}, ...Object.values(fields)),
  created: "Създаден",
  status: "Статус",
  total: "Сума",
  kids: "Деца",
  adults: "Възрастни",
  duration: "Часове",
  tables: "Маси",
  private: "Частно",
  note: "Бележка",
  offer: "Индивидуална оферта",
  byPhone: "По телефона",
  email: "Имейл",
  deletion: "Заявка за изтриване",
  time: "Час",
  date: "Дата",
  start: "Начало",
  end: "Край",
  name: "Име",
  actor: "Потребител",
  action: "Действие",
  target: "Модул",
  record: "Запис",
  elapsed: "Минути",
  paid: "Капаро",
};
function Finance({ rows }: { rows: Rows }) {
  const [from, start] = useState(day().slice(0, 7) + "-01"),
    [to, end] = useState(day());
  const list = rows.filter(
    (x) =>
      (x.date || x.start || x.created || "").slice(0, 10) >= from &&
      (x.date || x.start || x.created || "").slice(0, 10) <= to,
  );
  const sum = (k: string) =>
    list.filter((r) => r.kind === k).reduce((n, r) => n + r.price, 0);
  const visitors =
    list.filter((r) => r.kind === "visit").reduce((n, r) => n + r.count, 0) +
    list
      .filter((r) => r.kind === "booking" && r.status === "Приключена")
      .reduce((n, r) => n + r.kids + r.adults, 0);
  const csv = () => {
    const data = [
      ["Дата", "Вид", "Категория", "Описание", "Сума"],
      ...list
        .filter((r) => ["income", "expense"].includes(r.kind))
        .map((r) => [r.date, labels[r.kind], r.type, r.name, r.price]),
    ];
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob(
        [
          "\ufeff" +
            data
              .map((row) =>
                row
                  .map(
                    (v) =>
                      '"' +
                      String(v)
                        .replace(/^[\s=+@-]/, "' $&")
                        .replaceAll('"', '""') +
                      '"',
                  )
                  .join(";"),
              )
              .join("\n"),
        ],
        { type: "text/csv" },
      ),
    );
    a.download = "report.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  };
  function bars(
    title: string,
    items: Rows,
    key: (x: Row) => string,
    val: (x: Row) => number,
    eur = false,
  ) {
    const totals = new Map<string, number>();
    for (const x of items)
      totals.set(key(x), (totals.get(key(x)) || 0) + val(x));
    return (
      <div className="panel">
        <h3>{title}</h3>
        {!items.length && <p>Няма записи</p>}
        {[...totals]
          .sort((a, b) => b[1] - a[1])
          .slice(0, 20)
          .map(([k, v]) => (
            <div key={k}>
              {k} · {eur ? money(v) : v}
              <progress
                className="block w-full accent-green-700"
                max={Math.max(1, ...totals.values())}
                value={v}
              />
            </div>
          ))}
      </div>
    );
  }
  const visits = list.filter((x) => x.kind === "visit");
  return (
    <>
      <p>
        За вътрешно управление. Не заменя счетоводен софтуер или фискално
        устройство.
      </p>
      <div className="chips">
        {["Днес", "Седмица", "Месец", "Година"].map((l, i) => (
          <button
            key={l}
            onClick={() => {
              const d = new Date(day());
              d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
              start(
                [
                  day(),
                  d.toISOString().slice(0, 10),
                  day().slice(0, 7) + "-01",
                  day().slice(0, 4) + "-01-01",
                ][i],
              );
              end(day());
            }}
          >
            {l}
          </button>
        ))}
        <button disabled={!from || !to || from > to} onClick={csv}>
          CSV
        </button>
      </div>
      <div className="grid2">
        <label>
          От
          <input
            type="date"
            value={from}
            onChange={(e) => start(e.target.value)}
          />
        </label>
        <label>
          До
          <input type="date" value={to} onChange={(e) => end(e.target.value)} />
        </label>
      </div>
      {(!from || !to || from > to) && (
        <p role="alert">Изберете начална дата преди или на крайната дата.</p>
      )}
      <h3>
        Оборот {money(sum("income"))} · Разходи {money(sum("expense"))} ·
        Резултат {money(sum("income") - sum("expense"))}
      </h3>
      <p>
        Средно на отчетен посетител ·{" "}
        {visitors ? money(sum("income") / visitors) : "—"}
      </p>
      <div className="cards">
        {["income", "expense"].map((k) => (
          <div key={k}>
            {bars(
              labels[k],
              list.filter((x) => x.kind === k),
              (x) => x.type,
              (x) => x.price,
              true,
            )}
          </div>
        ))}
        {bars(
          "Оборот по месеци",
          list.filter((x) => x.kind === "income"),
          (x) => x.date.slice(0, 7),
          (x) => x.price,
          true,
        )}
        {bars(
          "Най-продавани",
          list
            .filter((x) => x.kind === "order" && x.stage === 5)
            .flatMap((x) => x.items),
          (x) => x.name,
          (x) => x.qty,
        )}
        {bars(
          "Деца по зони",
          visits,
          (x) => rows.find((y) => y.id === x.zone)?.age || x.zone,
          (x) => x.count,
        )}
        {bars(
          "Часове",
          visits,
          (x) => x.start.slice(11, 13) + " ч.",
          (x) => x.count,
        )}
        {bars(
          "Дни",
          visits,
          (x) => x.start.slice(0, 10),
          (x) => x.count,
        )}
      </div>
    </>
  );
}
function Editor({
  r,
  rows,
  submit,
  busy,
}: {
  r: Row;
  rows: Rows;
  submit: (v: any) => void;
  busy: boolean;
}) {
  const k = r.kind,
    [upload, set] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit({
          ...Object.fromEntries(new FormData(e.currentTarget)),
          id: r.id,
        });
      }}
    >
      <h3>{labels[k]}</h3>
      {Object.entries(fields[k]).map(([key, title]) => {
        const value =
          r[key] ??
          (key === "date"
            ? day()
            : key === "start"
              ? now()
              : key === "count"
                ? 1
                : key === "color"
                  ? "#dcead4"
                  : "");
        const choices = rel.includes(key)
          ? rows
              .filter((x) => x.kind === key && (k !== "visit" || !x.hidden))
              .map((x) => [
                x.id,
                x.name +
                  (x.age
                    ? " · " + x.age
                    : x.zone
                      ? " · " + rows.find((z) => z.id === x.zone)?.age
                      : ""),
              ])
          : key === "role"
            ? roles.slice(1).map((x) => [x, x])
            : key === "type"
              ? options[k].map((x) => [x, x])
              : undefined;
        return (
          <label key={key}>
            {bool.includes(key) ? (
              <input type="checkbox" name={key} defaultChecked={!!value} />
            ) : null}
            {title}
            {choices ? (
              <select name={key} defaultValue={value}>
                {choices.map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            ) : bool.includes(key) ? null : [
                "text",
                "food",
                "hall",
                "rules",
              ].includes(key) ? (
              <textarea rows={4} name={key} defaultValue={value} />
            ) : (
              <input
                name={key}
                defaultValue={value}
                type={
                  numeric.includes(key)
                    ? "number"
                    : ["start", "end"].includes(key)
                      ? "datetime-local"
                      : ["date", "time", "email"].includes(key)
                        ? key
                        : ["green", "accent", "color"].includes(key)
                          ? "color"
                          : "text"
                }
                step={numeric.includes(key) ? "any" : undefined}
                required={
                  key === "name" || key === "partyPrice" || key === "price"
                }
              />
            )}
            {key === "code" && k === "visit" && (
              <>
                <small>Сканирай QR карта от камера или файл</small>
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={async (e) => {
                    const el = e.target,
                      file = el.files?.[0];
                    if (!file) return;
                    try {
                      const { scan } = await import("../lib/scan");
                      (
                        el.form!.elements.namedItem("code") as HTMLInputElement
                      ).value = await scan(file);
                      set("Кодът е разчетен.");
                    } catch {
                      set("Неразпознат код. Въведете номера ръчно.");
                    }
                  }}
                />
              </>
            )}
            {["image", "logo"].includes(key) && (
              <input
                aria-label="Качване"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={async (e) => {
                  const el = e.target,
                    file = el.files?.[0];
                  if (!file) return;
                  set("Качване…");
                  try {
                    const res = await siteFetch("/api/upload", {
                      method: "POST",
                      body: file,
                    });
                    const data = await res.json();
                    if (!res.ok) throw Error(data.error);
                    (
                      el.form!.elements.namedItem(key) as HTMLInputElement
                    ).value = data.url;
                    set("");
                  } catch {
                    set("Качването не е налично. Въведете URL.");
                  }
                }}
              />
            )}
          </label>
        );
      })}
      {upload}
      <button className="btn" disabled={busy || upload === "Качване…"}>
        Запази
      </button>
    </form>
  );
}
export default function Admin({ rows: pub }: { rows: Rows }) {
  const [data, set] = useState<any>(),
    [page, go] = useState("home"),
    [phoneEntry, setPhoneEntry] = useState(false),
    [editing, edit] = useState<Row>(),
    [mobile, toggle] = useState(false),
    [time, tick] = useState(Date.now()),
    [filter, search] = useState(""),
    [date, choose] = useState(day());
  const { notice, run, busy, set: msg } = useTask();
  useEffect(() => {
    const refresh = () =>
      api("admin")
        .then(set)
        .catch((e) => {
          set(null);
          msg(e.message);
        });
    refresh();
    const t = setInterval(refresh, 12000),
      c = setInterval(() => tick(Date.now()), 1000);
    return () => {
      clearInterval(t);
      clearInterval(c);
    };
  }, [msg]);
  if (!data) return notice || <p>Зареждане…</p>;
  const rows: Rows = data.records,
    access: string[] = data.access;
  const list = (k: string) => rows.filter((r) => r.kind === k);
  const k: string =
    (
      {
        active: "visit",
        kitchen: "order",
        voucher: "card",
        birthday: "booking",
        calendar: "booking",
      } as Record<string, string>
    )[page] || page;
  const records = list(k)
    .filter((r) =>
      page === "active"
        ? !r.end
        : page === "voucher"
          ? r.type === "Ваучер"
          : page === "calendar"
            ? r.date === date
            : page === "kitchen"
              ? r.stage < 4
              : true,
    )
    .filter((x) =>
      JSON.stringify(x).toLowerCase().includes(filter.toLowerCase()),
    );
  function change(action: string, params: any) {
    run(async () => {
      await api(action, params);
      edit(undefined);
      set(await api("admin"));
      return { message: "Промяната е записана." };
    });
  }
  const settings = list("settings")[0];
  const active = list("booking").filter(
    (x) => x.date === date && !["Отказана", "Приключена"].includes(x.status),
  );
  const hours =
    list("holiday").find((r) => r.date === date && !r.hidden) || settings;
  const site = list("site")[0];
  const pendingLaunch =
    site && access.includes("site")
      ? [
          !site.phone && "Телефон за обаждания и резервации за днес",
          !site.address && "Адрес за картата и поканите",
          !site.email && "Публичен имейл за контакт",
          !pub.find((x) => x.kind === "site")?.mailEnabled &&
            "Подател и ключ за имейли за резервациите",
          list("zone").some((x) => !x.hidden && !x.confirmed) &&
            "Потвърждение на оборудването",
          list("item").some(
            (x) => !x.hidden && (!x.allergy || /предстои/i.test(x.allergy)),
          ) && "Алергени за продуктите",
          list("legal").some((x) => /проект за правен преглед/i.test(x.text)) &&
            "Правен преглед на условията",
          site.sample &&
            "Проверка на снимки, цени, работно време и капацитет преди изключване на примерния режим",
        ].filter(Boolean)
      : [];
  return (
    <div className="admin">
      <aside className={mobile ? "visibleSide" : ""}>
        <h3>{pub.find((x) => x.kind === "site")?.name}</h3>
        <small>{data.current.role}</small>
        {access.map((x) => (
          <button
            className={x === page ? "selected" : ""}
            key={x}
            onClick={() => {
              setPhoneEntry(false);
              go(x);
              toggle(false);
              edit(undefined);
              search("");
              msg("");
              window.scrollTo(0, 0);
            }}
          >
            {labels[x]}
          </button>
        ))}
        <Link href="/profile">Профил и изход</Link>
      </aside>
      <div className="workspace">
        <button
          className="mobile sticky top-2 bg-white p-3 rounded-full z-10 ml-auto"
          onClick={() => toggle(!mobile)}
          aria-label="Модули"
        >
          {mobile ? <X /> : <Menu />}
        </button>
        <h2>{labels[page]}</h2>
        {!editing && notice}
        {page === "home" ? (
          <>
            <p>{day()} · автоматично обновяване на 12 секунди</p>
            <div className="cards">
              {["visit", "order", "booking", "stock", "signup"]
                .filter((x) => access.includes(x) || list(x).length)
                .map((x) => (
                  <div key={x} className="panel">
                    <h3>{labels[x]}</h3>
                    {
                      list(x).filter((r) =>
                        x === "visit"
                          ? !r.end
                          : x === "order"
                            ? r.stage < 5
                            : x === "booking"
                              ? r.date >= day() &&
                                ["Нова", "Потвърдена"].includes(r.status)
                              : true,
                      ).length
                    }{" "}
                    записа
                  </div>
                ))}
            </div>
            {pendingLaunch.length > 0 && (
              <details className="panel">
                <summary>
                  Преди отваряне · {pendingLaunch.length} за проверка
                </summary>
                <ul className="list-disc pl-5">
                  {pendingLaunch.map((text) => (
                    <li key={String(text)}>{text}</li>
                  ))}
                </ul>
              </details>
            )}
            {list("stock")
              .filter((x) => x.qty <= x.min || (x.date && x.date <= day()))
              .map((r) => (
                <p className="notice" key={r.id}>
                  Проверете наличност и срок · {r.name} · {r.qty} {r.unit}
                </p>
              ))}
          </>
        ) : page === "stats" ? (
          <Finance rows={rows} />
        ) : (
          <>
            {k === "booking" && access.includes("booking") && (
              <>
                <button
                  className="btn"
                  onClick={() => setPhoneEntry(!phoneEntry)}
                >
                  {phoneEntry ? "Затвори формата" : "+ Резервация по телефона"}
                </button>
                {phoneEntry && (
                  <div className="phone-entry">
                    <Birthday
                      rows={pub}
                      track={false}
                      reception={(code) => {
                        setPhoneEntry(false);
                        msg("Телефонната резервация е записана · " + code);
                        api("admin")
                          .then(set)
                          .catch((e) => msg(e.message));
                      }}
                    />
                  </div>
                )}
              </>
            )}
            {fields[k] &&
              access.includes(k) &&
              !["site", "settings", "active"].includes(page) && (
                <button
                  className="btn"
                  onClick={() =>
                    edit({
                      kind: k,
                      id: "",
                      type: page === "voucher" ? "Ваучер" : undefined,
                    })
                  }
                >
                  + Добави
                </button>
              )}
            {["calendar", "table"].includes(page) && settings && (
              <>
                <label>
                  Зала по часове
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => choose(e.target.value)}
                  />
                </label>
                <p>
                  Капацитет {settings.capacity} места · {settings.reserve} за
                  свободни посетители · {settings.tables} маси. Показани са
                  местата за ново празненство във всеки половин час.
                </p>
                {hours.closed || pub.find((r) => r.kind === "site")?.closed ? (
                  <p>Центърът е затворен.</p>
                ) : (
                  <div className="cards">
                    {Array.from(
                      { length: (hours.close - hours.open) * 2 },
                      (_, i) => {
                        const start = hours.open * 60 + i * 30;
                        const available = bookableSeats(
                          partySpace(active, start, start + 30, settings),
                        );
                        const arr = active.filter(
                          (x) => x.begin <= start && x.finish > start,
                        );
                        return (
                          <div key={i}>
                            <b>
                              {timeLabel(start)}–{timeLabel(start + 30)}
                            </b>
                            <div>{available} места за празненства</div>
                            <small>
                              {arr.some((x) => x.private)
                                ? "Частно събитие"
                                : `${arr.reduce((n, x) => n + x.tables, 0)} заети маси · ${arr.length} от ${settings.parallel} празненства`}
                            </small>
                          </div>
                        );
                      },
                    )}
                  </div>
                )}
              </>
            )}
            <label>
              Търсене
              <input
                type="search"
                value={filter}
                onChange={(e) => search(e.target.value)}
              />
            </label>
            {!records.length && <p>Няма записи за този избор.</p>}
            <div className="cards">
              {records.map((r) => {
                const c = r.tariff && cost(r, time);
                const recipes = list("recipe").filter((x) => x.item === r.id),
                  sum = recipes.reduce(
                    (a, x) =>
                      a +
                      x.qty * (rows.find((y) => y.id === x.stock)?.price || 0),
                    0,
                  );
                return (
                  <div key={r.id} className="panel">
                    <h3>
                      {r.bookingCode && r.bookingCode + " · "}
                      {r.name || r.tableName || r.date || labels[k]}
                    </h3>
                    {Object.entries(r)
                      .filter(
                        ([a, b]) =>
                          ![
                            "token",
                            "secret",
                            "request",
                            "id",
                            "kind",
                            "name",
                            "cart",
                            "digest",
                            "checkout",
                          ].includes(a) &&
                          b !== "" &&
                          typeof b !== "object" &&
                          (fields[k]?.[a] || captions[a]),
                      )
                      .map(([a, b]) => (
                        <p key={a}>
                          {fields[k]?.[a] || captions[a]} ·{" "}
                          {typeof b === "boolean"
                            ? b
                              ? "Да"
                              : "Не"
                            : rel.includes(a)
                              ? [...rows, ...pub].find((x) => x.id === b)
                                  ?.name || b
                              : String(b)}
                        </p>
                      ))}
                    {(k === "user" ||
                      k === "card" ||
                      (k === "booking" && !r.bookingCode)) && (
                      <small>ID · {r.id}</small>
                    )}
                    {k === "card" && <QR value={r.id} />}
                    {k === "table" &&
                      r.active &&
                      (r.until > time ? (
                        <>
                          <QR
                            value={
                              location.origin + sitePath("/menu#" + r.token)
                            }
                          />
                          <p>ПИН за поръчка · {r.pin}</p>
                        </>
                      ) : (
                        <p>
                          Сесията изтече. Запазете масата отново за нов код.
                        </p>
                      ))}
                    {k === "item" && recipes.length > 0 && (
                      <b>
                        Себестойност {money(sum)} · марж {money(r.price - sum)}
                      </b>
                    )}
                    {k === "visit" && !r.end && (
                      <>
                        <p>
                          {Math.floor((time - r.ts) / 60000)} мин ·{" "}
                          {Math.max(0, Math.floor((time - r.ts) / 1000) % 60)}{" "}
                          сек
                        </p>
                        {c && (
                          <>
                            {c.left <= 0 && (
                              <div role="alert" className="notice">
                                Времето изтече
                              </div>
                            )}
                            <button
                              className="btn"
                              disabled={busy}
                              onClick={() =>
                                confirm("Приключване и отчитане на прихода?") &&
                                change("finish", { id: r.id })
                              }
                            >
                              Приключи · {money(c.total)}
                            </button>
                          </>
                        )}
                      </>
                    )}
                    {(r.lines || r.items)?.map((x: Row, i: number) => (
                      <p key={i}>
                        {x.qty} × {x.name}
                      </p>
                    ))}
                    {k === "order" && (
                      <>
                        <b>{stages[r.stage]}</b>
                        {r.stage < (page === "kitchen" ? 3 : 5) && (
                          <button
                            className="btn"
                            disabled={busy}
                            onClick={() => {
                              if (
                                r.stage !== 4 ||
                                confirm("Приключване и изписване от склада?")
                              )
                                change("stage", { id: r.id, stage: r.stage });
                            }}
                          >
                            → {stages[r.stage + 1]}
                          </button>
                        )}
                      </>
                    )}
                    {k === "booking" &&
                      !["Отказана", "Приключена"].includes(r.status) && (
                        <form
                          key={r.status}
                          onSubmit={(e) => {
                            e.preventDefault();
                            if (confirm("Запазване на резервацията?"))
                              change("manage", {
                                id: r.id,
                                ...Object.fromEntries(
                                  new FormData(e.currentTarget),
                                ),
                              });
                          }}
                        >
                          <label>
                            Маси
                            <input
                              name="tables"
                              type="number"
                              defaultValue={r.tables}
                            />
                          </label>
                          <label>
                            <input
                              type="checkbox"
                              name="private"
                              defaultChecked={r.private}
                            />
                            Частно събитие
                          </label>
                          <select name="status" defaultValue={r.status}>
                            {[
                              "Нова",
                              "Потвърдена",
                              "Отказана",
                              "Приключена",
                            ].map((x) => (
                              <option key={x}>{x}</option>
                            ))}
                          </select>
                          <button className="chip mt-3" disabled={busy}>
                            Запази
                          </button>
                        </form>
                      )}
                    {fields[k] &&
                      access.includes(k) &&
                      ![
                        "card",
                        "movement",
                        "income",
                        "expense",
                        "visit",
                      ].includes(k) && (
                        <div className="chips">
                          <button onClick={() => edit(r)}>Редакция</button>
                          {![
                            "site",
                            "settings",
                            "staff",
                            "zone",
                            "legal",
                          ].includes(k) && (
                            <button
                              onClick={() =>
                                confirm("Окончателно изтриване?") &&
                                change("delete", {
                                  kind: k,
                                  data: { id: r.id },
                                })
                              }
                            >
                              Изтрий
                            </button>
                          )}
                        </div>
                      )}
                  </div>
                );
              })}
            </div>
          </>
        )}
        {editing && (
          <div className="overlay">
            <div className="w-full max-w-[700px]">
              <button className="btn" onClick={() => edit(undefined)}>
                Затвори
              </button>
              {notice}
              <Editor
                r={editing}
                rows={rows}
                busy={busy}
                submit={(v) => {
                  if (
                    ![
                      "movement",
                      "settings",
                      "staff",
                      "expense",
                      "income",
                      "card",
                    ].includes(k) ||
                    confirm("Потвърждавате ли записването?")
                  )
                    change("save", { kind: k, data: v });
                }}
              />
              {notice}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
