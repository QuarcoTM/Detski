"use client";
import { decide } from "./decision";
import { PartyDesk } from "./party-desk";
import { PartyMonths } from "./party-months";
import { BookingAlert, AlertOptions } from "./booking-alerts";
import { catalog } from "../lib/catalog";
import { siteFetch, sitePath } from "../lib/site-path";
import {
  Actions,
  Alerts,
  Finder,
  Modal,
  Navigation,
  displayDate,
  kind,
  addLabels,
  title,
  type Desk,
  isLive,
  stateOf,
  Badge,
} from "./desk";
import { Overview } from "./overview";
import { Register, NextStage, timer } from "./register";
import { useEffect, useState, useRef, useCallback } from "react";
import {
  Row,
  Rows,
  fields,
  labels,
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

import { Phone, Mail, Pencil, Trash2, Check, X } from "lucide-react";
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
  seats: "Места",
  savings: "Спестена сума",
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
      <div className="d-totals">
        {["Оборот", "Разходи", "Резултат"].map((x, i) => (
          <div key={x}>
            {x}
            <b>
              {money(
                [sum("income"), sum("expense"), sum("income") - sum("expense")][
                  i
                ],
              )}
            </b>
          </div>
        ))}
      </div>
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
    [upload, set] = useState(""),
    [zone, pickZone] = useState(
      rows.find((x) => x.kind === "zone" && !x.hidden)?.id,
    );
  const selectedZone = rows.find((x) => x.kind === "zone" && x.id === zone);
  const occupied = rows
    .filter((x) => x.kind === "visit" && !x.end && x.zone === zone)
    .reduce((n, r) => n + r.count, 0);
  return (
    <form
      className="d-form"
      onSubmit={(e) => {
        e.preventDefault();
        submit({
          ...Object.fromEntries(new FormData(e.currentTarget)),
          id: r.id,
        });
      }}
    >
      {k === "visit" && selectedZone && (
        <div className="d-wide d-tip">
          {selectedZone.age} · Свободни места {selectedZone.capacity - occupied}{" "}
          от {selectedZone.capacity}
        </div>
      )}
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
              .filter(
                (x) =>
                  x.kind === key &&
                  (k !== "visit" ||
                    (!x.hidden && (key !== "rate" || x.zone === zone))),
              )
              .map((x) => [
                x.id,
                x.name +
                  (x.age
                    ? " · " + x.age
                    : x.zone
                      ? " · " + rows.find((z) => z.id === x.zone)?.age
                      : ""),
              ])
          : key === "owner" && rows.some((x) => x.kind === "user")
            ? rows
                .filter((x) => x.kind === "user")
                .map((x) => [
                  x.id,
                  [x.name, x.email].filter(Boolean).join(" · "),
                ])
            : key === "role"
              ? roles.slice(1).map((x) => [x, x])
              : key === "type"
                ? options[k].map((x) => [x, x])
                : undefined;
        return (
          <label
            key={key}
            className={
              [
                "code",
                "text",
                "food",
                "hall",
                "image",
                "rules",
                "logo",
                "heading",
                "owner",
                "name",
                "start",
                "rate",
              ].includes(key)
                ? "d-wide"
                : ""
            }
          >
            {bool.includes(key) ? (
              <input type="checkbox" name={key} defaultChecked={!!value} />
            ) : null}
            {k === "visit"
              ? (
                  {
                    name: "Име или номер на гривна",
                    count: "Брой деца",
                    code: "Абонаментна карта (по желание)",
                    start: "Час на пристигане",
                  } as Record<string, string>
                )[key] || title
              : title}
            {choices ? (
              <select
                key={key === "rate" ? zone : key}
                name={key}
                defaultValue={value}
                required={
                  key !== "supplier" && (key !== "owner" || k === "staff")
                }
                onChange={
                  key === "zone" ? (e) => pickZone(e.target.value) : undefined
                }
              >
                {key === "owner" || key === "supplier" ? (
                  <option value="">Без връзка</option>
                ) : !choices.length ? (
                  <option value="">Няма наличен избор</option>
                ) : null}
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
                min={
                  numeric.includes(key)
                    ? [
                        "capacity",
                        "count",
                        "step",
                        "minutes",
                        "tables",
                        "parallel",
                      ].includes(key)
                      ? 1
                      : 0
                    : undefined
                }
                max={
                  key === "count" && selectedZone
                    ? Math.max(0, selectedZone.capacity - occupied)
                    : undefined
                }
                step={
                  numeric.includes(key)
                    ? [
                        "price",
                        "fee",
                        "partyPrice",
                        "qty",
                        "min",
                        "balance",
                      ].includes(key)
                      ? "any"
                      : 1
                    : undefined
                }
                required={
                  [
                    "name",
                    "partyPrice",
                    "price",
                    "count",
                    "start",
                    "end",
                    "time",
                    "heading",
                    "age",
                    "capacity",
                    "minutes",
                    "step",
                    "parallel",
                    "tables",
                  ].includes(key) ||
                  (key === "owner" && k === "staff") ||
                  (key === "date" && !["stock", "movement"].includes(k)) ||
                  (key === "image" &&
                    ["gallery", "site", "zone", "item"].includes(k))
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
      {upload && <div className="d-wide">{upload}</div>}
      <div className="d-save d-wide">
        <button className="d-button" disabled={busy || upload === "Качване…"}>
          <Check size={18} />
          Запази
        </button>
      </div>
    </form>
  );
}
function Details({ desk: d, r }: { desk: Desk; r: Row }) {
  const { rows, pub, change, edit, time, busy, list } = d,
    k = r.kind;
  const recipes = list("recipe").filter((x) => x.item === r.id);
  const sum = recipes.reduce(
    (a, x) => a + x.qty * (rows.find((y) => y.id === x.stock)?.price || 0),
    0,
  );
  const c = r.tariff && cost(r, time);
  const editable =
    fields[k] &&
    d.can(k) &&
    !["card", "movement", "income", "expense", "visit"].includes(k);
  const values = Object.entries(r).filter(
    ([a, b]) =>
      ![
        "paid",
        "token",
        "secret",
        "request",
        "id",
        "kind",
        "name",
        "cart",
        "digest",
        "checkout",
        "status",
        "total",
        "email",
        "phone",
      ].includes(a) &&
      b != null &&
      b !== "" &&
      typeof b !== "object" &&
      (fields[k]?.[a] || captions[a]),
  );
  function format(a: string, b: any) {
    if (a === "savings") return money(b);
    if (typeof b === "boolean") return b ? "Да" : "Не";
    if (rel.includes(a))
      return [...rows, ...pub].find((x) => x.id === b)?.name || b;
    if (["price", "fee", "partyPrice"].includes(a)) return money(b);
    if (["created", "start", "end"].includes(a))
      return String(b).replace("T", " ");
    return String(b);
  }
  return (
    <div className="d-details">
      <div className="desk-line">
        <Badge value={stateOf(r, time)} />
        {r.total != null && <strong>{money(r.total)}</strong>}
        {editable && (
          <button className="d-button pale" onClick={() => edit(r)}>
            <Pencil size={17} />
            Редакция
          </button>
        )}
      </div>
      {k === "event" && d.can("signup") && (
        <button className="d-button" onClick={() => d.go("signup", r.id)}>
          Виж записаните (
          {list("signup").filter((x) => x.event === r.id).length} от{" "}
          {r.capacity})
        </button>
      )}
      {(r.phone || r.email) && (
        <div className="d-contacts">
          {r.phone && (
            <a href={"tel:" + r.phone}>
              <Phone size={16} /> Обади се · {r.phone}
            </a>
          )}
          {r.email && (
            <a href={"mailto:" + r.email}>
              <Mail size={16} />
              {r.email}
            </a>
          )}
        </div>
      )}
      {r.similar?.length > 0 && (
        <div className="duplicate-note" role="status">
          <b>Възможна повторна резервация</b>
          <p>
            За същия телефон и дата има и друга заявка. Проверете преди
            потвърждение.
          </p>
          {r.similar.map((x: string, i: number) => (
            <div key={i}>{x}</div>
          ))}
        </div>
      )}
      {k === "booking" && isLive(r) && (
        <button className="d-button pale" onClick={() => edit(r)}>
          <Pencil size={16} />
          Промени дата, гости или меню
        </button>
      )}
      {k === "booking" && isLive(r) && (
        <form
          className="d-manage"
          key={r.status + r.tables + String(r.private)}
          onSubmit={async (e) => {
            e.preventDefault();
            const submitted = new FormData(e.currentTarget);
            const cancelling = r.paid && submitted.get("status") === "Отказана";
            if (
              await decide(
                cancelling
                  ? "Отказ с получено капаро " +
                      money(r.paid) +
                      "? То не се връща автоматично."
                  : "Запазване на промените по резервацията?",
              )
            )
              change("manage", {
                acknowledgePaid: cancelling ? r.paid : undefined,
                id: r.id,
                ...Object.fromEntries(submitted),
              });
          }}
        >
          <label>
            Статус
            <select name="status" defaultValue={r.status}>
              {[
                ...(r.paid ? [] : ["Нова"]),
                "Потвърдена",
                "Отказана",
                ...(r.status === "Потвърдена"
                  ? [
                      "Приключена",
                      ...(r.date + "T" + r.time <= now() ? ["Неявил се"] : []),
                    ]
                  : []),
              ].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <label>
            Маси
            <input
              name="tables"
              required
              min={1}
              max={list("settings")[0]?.tables}
              type="number"
              defaultValue={r.tables}
            />
          </label>
          <label>
            <input type="checkbox" name="private" defaultChecked={r.private} />
            Частно събитие
          </label>
          <button className="d-button" disabled={busy}>
            Запази
          </button>
        </form>
      )}
      {k === "booking" && <PartyDesk r={r} d={d} />}
      {k === "visit" && !r.end && (
        <div className="d-tip">
          <div className="desk-line">
            <b>Престой · {timer(r, time)} мин</b>
            {c &&
              (c.left <= 0 ? (
                <span role="alert">Времето изтече</span>
              ) : (
                <span>Остават {c.left} мин</span>
              ))}
          </div>
          {c && (
            <button
              className="d-button"
              disabled={busy}
              onClick={async () =>
                (await decide("Приключване и отчитане на прихода?")) &&
                change("finish", { id: r.id })
              }
            >
              Приключи · {money(c.total)}
            </button>
          )}
        </div>
      )}
      {(r.lines || r.items)?.map((x: Row, i: number) => (
        <p key={i} className="desk-line">
          {x.qty} × {x.name}
          {x.sum != null && <b>{money(x.sum)}</b>}
        </p>
      ))}
      {k === "order" && <NextStage desk={d} r={r} />}
      {k === "card" && <QR value={r.id} />}
      {k === "table" &&
        r.active &&
        (r.until > time ? (
          <>
            <QR value={location.origin + sitePath("/menu#" + r.token)} />
            <b>ПИН за поръчка · {r.pin}</b>
          </>
        ) : (
          <p>Сесията изтече. Запазете масата отново за нов код.</p>
        ))}
      {k === "item" && recipes.length > 0 && (
        <div className="d-tip">
          Себестойност {money(sum)} · марж {money(r.price - sum)}
        </div>
      )}
      <dl className="d-data">
        {values.map(([a, b]) => (
          <div key={a}>
            <dt>{fields[k]?.[a] || captions[a]}</dt>
            <dd>{format(a, b)}</dd>
          </div>
        ))}
      </dl>
      {(k === "user" ||
        k === "card" ||
        (k === "booking" && !r.bookingCode)) && <small>ID · {r.id}</small>}
      {editable &&
        !["site", "settings", "staff", "zone", "legal"].includes(k) && (
          <button
            className="d-button danger"
            disabled={busy}
            onClick={async () =>
              (await decide(
                "Този запис ще бъде изтрит окончателно.",
                "Изтрий",
                "Изтриване на запис",
              )) && change("delete", { kind: k, data: { id: r.id } })
            }
          >
            <Trash2 size={16} />
            Изтрий
          </button>
        )}
    </div>
  );
}
const bookingSections = new Set(
  "home booking calendar site zone rate gallery holiday faq legal event signup item category user staff settings audit".split(
    " ",
  ),
);
type Snapshot = { records: Rows; access: string[]; current: Row };
export default function Admin({ rows: pub }: { rows: Rows }) {
  const [data, set] = useState<Snapshot>(),
    [page, select] = useState("home"),
    [filter, apply] = useState(""),
    [mobile, toggle] = useState(false),
    [modal, show] = useState(""),
    [record, view] = useState<Row>(),
    [query, search] = useState(""),
    [time, tick] = useState(Date.now()),
    [error, fail] = useState("");
  const { notice, run, busy, set: msg } = useTask();
  const previousRoute = useRef("");
  const seq = useRef(0),
    dirty = useRef(false);
  async function discard() {
    if (
      dirty.current &&
      !(await decide("Има незапазени промени. Да ги отхвърлим ли?"))
    )
      return false;
    dirty.current = false;
    return true;
  }
  useEffect(() => {
    dirty.current = false;
    if (!modal || modal === "search" || modal === "alerts") return;
    const mark = (e: Event) => {
      if ((e.target as Element)?.closest("dialog form,dialog .phone-entry"))
        dirty.current = true;
    };
    const leave = (e: BeforeUnloadEvent) => {
      if (dirty.current) {
        e.preventDefault();
        e.returnValue = true;
      }
    };
    document.addEventListener("input", mark, true);
    document.addEventListener("change", mark, true);
    window.addEventListener("beforeunload", leave);
    return () => {
      document.removeEventListener("input", mark, true);
      document.removeEventListener("change", mark, true);
      window.removeEventListener("beforeunload", leave);
    };
  }, [modal]);
  const refresh = useCallback(
    async function refresh() {
      const id = ++seq.current;
      try {
        const response = await api("admin");
        if (seq.current === id) {
          set(response);
          fail("");
        }
      } catch (e) {
        if (seq.current === id) {
          if (
            dirty.current &&
            !(e instanceof Error && /достъп|вход|сеси/i.test(e.message))
          ) {
            msg("Неуспешно обновяване. Проверете връзката.");
            return;
          }
          set(undefined);
          fail(e instanceof Error ? e.message : "Няма връзка.");
          show("");
          view(undefined);
        }
      }
    },
    [msg],
  );
  useEffect(() => {
    async function route() {
      if (!(await discard())) {
        window.history.pushState(null, "", previousRoute.current);
        return;
      }
      previousRoute.current = location.href;
      select(location.hash.slice(1) || "home");
      apply("");
      show("");
      toggle(false);
      msg("");
      window.scrollTo(0, 0);
    }
    function keys(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (!document.querySelector("dialog[open]")) {
          toggle(false);
          search("");
          show("search");
        }
      }
      if (e.key === "Escape") toggle(false);
    }
    route();
    refresh();
    const t = setInterval(refresh, 12000);
    window.addEventListener("popstate", route);
    window.addEventListener("keydown", keys);
    return () => {
      clearInterval(t);

      window.removeEventListener("popstate", route);
      window.removeEventListener("keydown", keys);
    };
  }, [msg, refresh]);
  const liveClock =
    ["active", "visit", "table"].includes(page) ||
    record?.kind === "visit" ||
    record?.kind === "table" ||
    (page === "home" && !data?.access.includes("booking"));
  useEffect(() => {
    tick(Date.now());
    if (!liveClock) return;
    const clock = setInterval(() => tick(Date.now()), 1000);
    return () => clearInterval(clock);
  }, [liveClock, data]);
  if (!data)
    return (
      <div className="desk d-loading">
        {error ? (
          <>
            <p>{error}</p>
            <a className="d-button" href={sitePath("/profile?admin=1")}>
              Към служебния вход
            </a>
            <button onClick={refresh}>Опитай отново</button>
          </>
        ) : (
          <span role="status">Зареждане на панела…</span>
        )}
      </div>
    );
  // Keep the dedicated staff workspaces separate from the booking desk.
  const bookingDesk = data.access.includes("booking");
  const rows = data.records,
    can = (k: string) =>
      data.access.includes(k) && (!bookingDesk || bookingSections.has(k)),
    list = (k: string) => rows.filter((r) => r.kind === k);
  const current = can(page) ? page : "home";
  async function close() {
    if (!busy && (await discard())) {
      show("");
      msg("");
      view(undefined);
    }
  }
  async function go(p: string, f = "") {
    if (!can(p) || busy || !(await discard())) return;
    if (p !== current)
      window.history.pushState(
        null,
        "",
        p === "home" ? location.pathname : "#" + p,
      );
    previousRoute.current = location.href;
    await close();
    toggle(false);
    select(p);
    apply(f);
    window.scrollTo(0, 0);
  }
  function change(action: string, params: object) {
    run(async () => {
      await api(action, params);
      show("");
      view(undefined);
      await refresh();
      return { message: "Промяната е записана." };
    });
  }
  const edit = async (r: Row) => {
    if (!(await discard())) return;
    msg("");
    view(r);
    show(r.kind === "booking" ? "reschedule" : "edit");
  };
  const d: Desk = {
    rows,
    pub,
    page: current,
    time,
    busy,
    list,
    can,
    go,
    change,
    edit,
    open: (r) => {
      msg("");
      view(r);
      show("detail");
    },
    add: (p) => {
      msg("");
      if (kind(p) === "booking") show("phone");
      else
        edit({
          kind: kind(p),
          id: "",
          type: p === "voucher" ? "Ваучер" : undefined,
        });
    },
  };
  const selected =
    record && rows.find((r) => r.id === record.id && r.kind === record.kind);
  const homePage = can("visit")
    ? "active"
    : can("kitchen")
      ? "kitchen"
      : can("order")
        ? "order"
        : "active";
  const heading =
    modal === "alerts"
      ? "Известия"
      : modal === "search"
        ? "Търсене в панела"
        : modal === "reschedule"
          ? "Редакция на резервация"
          : modal === "phone"
            ? "Резервация по телефона"
            : modal === "edit" && record
              ? record.id
                ? "Редакция · " + labels[record.kind]
                : addLabels[
                    record.type === "Ваучер" ? "voucher" : record.kind
                  ] || labels[record.kind]
              : selected
                ? title(selected, rows)
                : "Детайли";
  return (
    <div className="desk">
      <Navigation
        desk={d}
        current={data.current}
        mobile={mobile}
        toggle={toggle}
        show={(key) => {
          msg("");
          search("");
          show(key);
        }}
        logout={async () => {
          if (await decide("Изход от панела?"))
            run(async () => {
              await api("logout");
              location.assign(sitePath("/profile"));
            });
        }}
      />
      {can("booking") && (
        <BookingAlert
          key={data.current.id}
          rows={rows}
          user={data.current.id}
          open={() => go("booking", "Нова")}
        />
      )}
      <div className="d-work" inert={mobile}>
        <div className="d-heading">
          <div>
            <div>
              <h1>{labels[current]}</h1>
              {current === "home" && !can("booking") && (
                <span
                  className="d-live"
                  title="Опресняване на всеки 12 секунди"
                >
                  На живо
                </span>
              )}
            </div>
            <p>
              {(
                {
                  active:
                    "Избери посещение, за да видиш сумата и да го приключиш.",
                  booking:
                    "Тук са заявките за рожден ден от сайта и по телефона. Избери заявка, за да я потвърдиш или промениш.",
                  event:
                    "Тук организираш работилници, детски дискотеки и други събития. Отвори събитие, за да видиш кой се е записал.",
                  signup:
                    "Тук са имейлите на хората, записали се през сайта за събития на центъра. Избери събитие от списъка.",
                  calendar:
                    "Избери ден и час, за да видиш свободните места и заетите маси.",
                  visit: "Тук са текущите и приключените посещения.",
                  order: "Избери поръчка, за да промениш статуса ѝ.",
                  item: "Избери продукт, за да промениш цената или наличността.",
                } as Record<string, string>
              )[current] || displayDate(day(), true)}
            </p>
          </div>
          <Actions desk={d} />
        </div>
        {!modal && notice && (
          <div className="d-banner">
            {notice}
            <button
              className="d-icon"
              aria-label="Скрий"
              onClick={() => msg("")}
            >
              <X size={16} />
            </button>
          </div>
        )}
        {current === "home" ? (
          <>
            <Overview desk={d}>
              <Register desk={{ ...d, page: homePage }} />
            </Overview>
            {data.access.includes("income") && bookingDesk && (
              <PartyMonths rows={rows} />
            )}
          </>
        ) : current === "stats" ? (
          <div className="d-finance">
            <Finance rows={rows} />
          </div>
        ) : (
          <Register key={current + ":" + filter} desk={d} initial={filter} />
        )}
      </div>
      {modal && (
        <Modal
          key={modal}
          heading={heading}
          mode={modal === "reschedule" ? "phone" : modal}
          close={close}
        >
          {notice && <div className="d-error">{notice}</div>}
          {modal === "alerts" && (
            <>
              {can("booking") && <AlertOptions user={data.current.id} />}
              <Alerts desk={d} />
            </>
          )}
          {modal === "search" && <Finder desk={d} query={query} set={search} />}
          {modal === "detail" &&
            (selected ? (
              <Details r={selected} desk={d} />
            ) : (
              <p>Записът не е наличен.</p>
            ))}
          {(modal === "phone" || modal === "reschedule") && (
            <div className="phone-entry">
              <Birthday
                staffParties={list("booking")}
                original={modal === "reschedule" ? record : undefined}
                onDirty={() => {
                  dirty.current = true;
                }}
                rows={
                  can("site")
                    ? catalog(
                        rows,
                        pub.find((r) => r.kind === "site")?.mailEnabled,
                      )
                    : pub
                }
                track={false}
                reception={(code) => {
                  show("");
                  msg(
                    (modal === "reschedule"
                      ? "Промените са записани · "
                      : "Телефонната резервация е записана · ") + code,
                    true,
                  );
                  refresh();
                }}
              />
            </div>
          )}
          {modal === "edit" && record && can(record.kind) && (
            <Editor
              r={record}
              rows={rows}
              busy={busy}
              submit={async (v) => {
                const k = record.kind;
                if (
                  ![
                    "movement",
                    "settings",
                    "staff",
                    "expense",
                    "income",
                    "card",
                  ].includes(k) ||
                  (await decide("Потвърждавате ли записването?"))
                )
                  change("save", { kind: k, data: v });
              }}
            />
          )}
        </Modal>
      )}
    </div>
  );
}
