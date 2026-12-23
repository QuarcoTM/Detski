import { decide } from "./decision";
import { DailyPlan } from "./party-desk";
import { Month, Blocks } from "./hall-calendar";
import { useState } from "react";
import {
  Search,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Pencil,
  Inbox,
  Clock3,
} from "lucide-react";
import { Row, day, money, cost, labels, stages, fields } from "../lib/model";
import { imagePath } from "../lib/site-path";
import {
  bookableSeats,
  hallBlocks,
  overlaps,
  partySpace,
  timeLabel,
  childCount,
} from "../lib/parties";
import {
  Desk,
  kind,
  matches,
  Icon,
  stateOf,
  title,
  Badge,
  isLive,
  displayDate,
} from "./desk";
import { shiftDay, byParty } from "./overview";

export function timer(r: Row, time: number) {
  const elapsed = Math.max(0, Math.floor((time - r.ts) / 1000));
  return [Math.floor(elapsed / 60), elapsed % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}
export function NextStage({ r, desk: d }: { r: Row; desk: Desk }) {
  return r.stage < (d.page === "kitchen" || !d.can("order") ? 3 : 5) ? (
    <button
      className="d-button"
      disabled={d.busy}
      onClick={async () => {
        if (
          r.stage !== 4 ||
          (await decide("Приключване и изписване от склада?"))
        )
          d.change("stage", { id: r.id, stage: r.stage });
      }}
    >
      {stages[r.stage + 1]}
      <ArrowRight size={16} />
    </button>
  ) : null;
}
function Hall({
  desk: d,
  date,
  pick,
}: {
  desk: Desk;
  date: string;
  pick: (v: string) => void;
}) {
  const s = d.list("settings")[0],
    h = d.list("holiday").find((r) => r.date === date && !r.hidden) || s;
  const active = d.list("booking").filter((r) => r.date === date && isLive(r));
  const [slot, choose] = useState<number>();
  if (!s) return null;
  const closed =
    h.closed ||
    (d.list("site")[0] || d.pub.find((r) => r.kind === "site"))?.closed;
  const blocks = hallBlocks(s, date);

  return (
    <div className="d-box d-hall">
      <div className="desk-line">
        <h2>Обща зала</h2>
        <div className="d-picker">
          <button
            className="d-icon"
            aria-label="Предишен ден"
            onClick={() => pick(shiftDay(date, -1))}
          >
            <ChevronLeft />
          </button>
          <input
            aria-label="Ден за заетост"
            type="date"
            value={date}
            onChange={(e) => e.target.value && pick(e.target.value)}
          />
          <button
            className="d-icon"
            aria-label="Следващ ден"
            onClick={() => pick(shiftDay(date, 1))}
          >
            <ChevronRight />
          </button>
          <button className="d-link" onClick={() => pick(day())}>
            Днес
          </button>
        </div>
      </div>
      {d.page === "calendar" && (
        <>
          <Month desk={d} date={date} pick={pick} />
          <DailyPlan rows={active} date={date} />
          <Blocks desk={d} date={date} h={h} />
        </>
      )}
      <p className="d-hint">
        {s.capacity} места · {s.reserve} за свободни посетители · {s.tables}{" "}
        маси · До {s.parallel} празненства едновременно
      </p>
      {closed ? (
        <b>Центърът е затворен.</b>
      ) : (
        <>
          <div className="d-slots">
            {Array.from({ length: (h.close - h.open) * 2 }, (_, i) => {
              const t = h.open * 60 + i * 30,
                space = partySpace(active, t, t + 30, s),
                blocked = blocks.some((x) => overlaps(x, t, t + 30)),
                available = blocked ? 0 : bookableSeats(space);
              const count = active.filter(
                (r) => r.begin <= t && r.finish > t,
              ).length;
              return (
                <button
                  aria-pressed={slot === t}
                  key={t}
                  className={!available ? "full" : count ? "partial" : ""}
                  onClick={() => choose(t === slot ? undefined : t)}
                >
                  {timeLabel(t)}
                  <small>
                    {blocked
                      ? "Блокирано"
                      : available
                        ? available + " места"
                        : "Заето"}
                  </small>
                </button>
              );
            })}
          </div>
          {slot === undefined ? (
            <small>
              Свободни места за празненства по половин час. Изберете час за
              подробности.
            </small>
          ) : (
            <div className="d-slot-note">
              <b>
                {timeLabel(slot)} – {timeLabel(slot + 30)}
              </b>
              {(() => {
                if (blocks.some((x) => overlaps(x, slot, slot + 30)))
                  return "Блокирано за рождени дни";
                const arr = active.filter(
                  (x) => x.begin <= slot && x.finish > slot,
                );
                return (
                  <>
                    <span>
                      {arr.some((x) => x.private)
                        ? "Частно събитие"
                        : arr.reduce((a, x) => a + x.tables, 0) +
                          " заети маси · " +
                          arr.length +
                          " празненства"}
                    </span>
                    {arr.map((r) => (
                      <button
                        className="d-link"
                        key={r.id}
                        onClick={() => d.open(r)}
                      >
                        {r.bookingCode || r.name}
                        <ChevronRight size={15} />
                      </button>
                    ))}
                  </>
                );
              })()}
            </div>
          )}
        </>
      )}
    </div>
  );
}
function summary(r: Row, d: Desk) {
  const rel = (id: string) =>
    d.rows.find((x) => x.id === id)?.name ||
    d.pub.find((x) => x.id === id)?.name;
  const date = r.date || r.start?.slice(0, 10) || r.created?.slice(0, 10);
  const when = date
    ? date === day()
      ? "Днес"
      : displayDate(date) + " " + date.slice(0, 4)
    : "";
  const amount = r.total ?? r.price;
  const price = amount != null ? money(amount) : "";
  switch (r.kind) {
    case "booking":
      return [
        r.time + " · " + when,
        childCount(r.kids) + " · " + r.adults + " възр.",
        price,
      ];
    case "visit":
      return [
        [rel(r.zone), childCount(r.count)].join(" · "),
        r.end
          ? [when, r.start.slice(11)].join(" · ")
          : timer(r, d.time) + " мин",
        r.end ? price : r.tariff ? money(cost(r, d.time).total) : "",
      ];
    case "order":
      return [
        r.created?.replace("T", " "),
        r.items.map((x: Row) => x.qty + " × " + x.name).join(", "),
        price,
      ];
    case "item":
      return [rel(r.category), r.size, price];
    case "zone":
      return [r.age, r.capacity + " места", r.confirmed ? "Потвърдена" : ""];
    case "rate":
      return [rel(r.zone), r.minutes + " мин", price];
    case "card":
      return [
        r.type,
        "До " + when,
        r.balance +
          " " +
          (r.type === "Часове" ? "мин" : r.type === "Ваучер" ? "€" : "пос."),
      ];
    case "stock":
      return ["Срок · " + (r.date || "—"), r.qty + " " + r.unit, price];
    case "recipe":
      return [
        rel(r.stock),
        r.qty +
          " " +
          (d.list("stock").find((x) => x.id === r.stock)?.unit || ""),
        "",
      ];
    case "audit":
      return [
        r.actor,
        labels[r.target] || r.target,
        r.created?.replace("T", " "),
      ];
    case "event":
      return [when, r.time, r.capacity + " места"];
    case "signup":
      return [r.email, when, ""];
    case "user":
      return [r.email, (r.points || 0) + " т.", ""];
    case "shift":
      return [
        when,
        r.start.replace("T", " ") + " – " + r.end.replace("T", " "),
        "",
      ];
    case "gallery":
      return [rel(r.zone), r.order != null ? "Ред " + r.order : "", ""];
    case "holiday":
      return [r.closed ? "" : r.open + " – " + r.close + " ч.", "", ""];
    case "movement":
      return [r.type, rel(r.stock), r.qty];
    default:
      return [
        r.email || r.role || r.type || r.phone || when,
        r.text || r.created?.slice(11),
        price,
      ];
  }
}
function Entry({ r, desk: d }: { r: Row; desk: Desk }) {
  const [sub, detail, amount] = summary(r, d),
    state = stateOf(r, d.time);
  if ((r.kind === "order" && d.page === "kitchen") || r.kind === "table") {
    const order = r.kind === "order";
    return (
      <div className="d-box d-ticket">
        <div className="desk-line">
          <h3>
            <Icon id={r.kind} />
            {r.tableName || r.name}
          </h3>
          <Badge value={state} />
        </div>
        {order ? (
          <>
            <small>
              <Clock3 size={14} />
              {r.created?.replace("T", " ")}
            </small>
            {r.items.map((x: Row, i: number) => (
              <p key={i}>
                <b>{x.qty} ×</b> {x.name}
              </p>
            ))}
          </>
        ) : (
          <p>{r.capacity} места</p>
        )}
        <div className="desk-line">
          <button className="d-link" onClick={() => d.open(r)}>
            {order ? "Детайли" : state === "Отворена" ? "Покажи QR" : "Преглед"}
            <ChevronRight size={15} />
          </button>
          {order ? (
            <NextStage desk={d} r={r} />
          ) : (
            <button
              className="d-icon"
              aria-label={"Редакция на " + r.name}
              onClick={() => d.edit(r)}
            >
              <Pencil size={17} />
            </button>
          )}
        </div>
      </div>
    );
  }
  return (
    <button className="d-entry" onClick={() => d.open(r)}>
      {r.image ? (
        <img src={imagePath(r.image)} alt="" loading="lazy" />
      ) : (
        <span className={"d-entry-icon " + r.kind}>
          <Icon id={r.kind} />
        </span>
      )}
      <span className="d-primary">
        <b>{title(r, d.rows)}</b>
        <small>{sub}</small>
        {r.similar?.length > 0 && (
          <small className="dup-label">Възможно повторение</small>
        )}
      </span>
      <span className="d-secondary">{detail}</span>
      <b className="d-price">{amount}</b>
      <span className="d-state">
        <Badge value={state} />
      </span>
      <ChevronRight size={16} />
    </button>
  );
}
export function Register({
  desk: d,
  initial = "",
}: {
  desk: Desk;
  initial?: string;
}) {
  const { page, list } = d,
    k = kind(page),
    [q, set] = useState(""),
    [status, filter] = useState(initial),
    [period, range] = useState(""),
    [archive, setArchive] = useState(false),
    [date, pick] = useState(day()),
    [limit, more] = useState(40);
  const restrict =
    page === "active" || page === "kitchen" || page === "birthday";
  const today = day();
  const saturday = shiftDay(today, 5 - ((new Date(today).getUTCDay() + 6) % 7));
  const archived = (r: Row) => !isLive(r) || r.date < today;
  const archiveCount = page === "booking" ? list(k).filter(archived).length : 0;
  const all = list(k)
    .filter((r) => page !== "booking" || archived(r) === archive)
    .filter(
      (r) =>
        page !== "booking" ||
        !period ||
        (period === "Този уикенд"
          ? [saturday, shiftDay(saturday, 1)].includes(r.date)
          : r.date === (period === "Днес" ? today : shiftDay(today, 1))),
    )
    .filter((r) =>
      page === "active"
        ? !r.end
        : page === "voucher"
          ? r.type === "Ваучер"
          : page === "card"
            ? r.type !== "Ваучер"
            : page === "calendar"
              ? r.date === date
              : page === "birthday"
                ? isLive(r) && r.date >= day()
                : page === "kitchen"
                  ? r.stage < 4
                  : true,
    );
  const statusList: Record<string, string[]> = {
    booking: [
      "Предстоящи",
      "Нова",
      "Потвърдена",
      "Приключена",
      "Отказана",
      "Неявил се",
    ],
    visit: ["Активно", "Изтекло", "Приключено"],
    stock: ["За доставка", "Провери срока"],
    order: stages,
    user: ["За изтриване"],
    table: ["Отворена", "Затворена"],
    card: ["Валидна", "Изтекла"],
  };
  const options =
    statusList[k]?.filter((v) =>
      page === "booking"
        ? archive
          ? v !== "Предстоящи"
          : ["Нова", "Потвърдена"].includes(v)
        : !restrict ||
          !["Приключено", "Приключена", "Отказана", "Сервирана"].includes(v),
    ) || [];
  const select: Row[] =
    k === "signup"
      ? d.can("event")
        ? list("event")
        : Array.from(
            new Map(all.map((r) => [r.event, { ...r, id: r.event }])).values(),
          )
      : k === "item"
        ? list("category")
        : k === "visit"
          ? list("zone").length
            ? list("zone")
            : d.pub.filter((r) => r.kind === "zone")
          : [];
  const matchesStatus = (r: Row, value: string) =>
    value === "Предстоящи"
      ? isLive(r) && r.date >= day()
      : stateOf(r, d.time) === value;
  const filtered = all.filter(
    (r) =>
      (!status ||
        matchesStatus(r, status) ||
        [r.zone, r.category, r.event].includes(status)) &&
      matches(r, q),
  );
  const stamp = (r: Row) => r.start || r.date || r.created || "";
  filtered.sort((a, b) => {
    if (k === "booking")
      return page === "booking"
        ? archive
          ? -byParty(a, b)
          : Number(isLive(b)) - Number(isLive(a)) ||
            (isLive(a) ? 1 : -1) * byParty(a, b)
        : byParty(a, b);
    if (k === "visit")
      return (
        Number(!!a.end) - Number(!!b.end) || (a.end ? b.ts - a.ts : a.ts - b.ts)
      );
    if (k === "order")
      return a.stage - b.stage || a.created.localeCompare(b.created);
    if ("order" in a) return a.order - b.order;
    return stamp(b).localeCompare(stamp(a));
  });
  if (k === "site" || k === "settings")
    return all.map((r) => (
      <div key={r.id} className="d-box">
        <div className="desk-line">
          <h2>{r.name || "Капацитет и условия"}</h2>
          <button className="d-button" onClick={() => d.edit(r)}>
            <Pencil size={16} />
            Редакция
          </button>
        </div>
        <dl className="d-data">
          {Object.entries(fields[k]).map(([a, b]) => (
            <div key={a}>
              <dt>{b}</dt>
              <dd>
                {typeof r[a] === "boolean"
                  ? r[a]
                    ? "Да"
                    : "Не"
                  : (r[a] ?? "—")}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    ));
  const grid = page === "kitchen" || k === "table";
  return (
    <>
      {["calendar", "table"].includes(page) && (
        <Hall key={date} desk={d} date={date} pick={pick} />
      )}
      <div className={"d-register" + (!grid ? " d-box" : "")}>
        {page === "booking" && (
          <div
            className="party-tabs"
            role="group"
            aria-label="Раздел на резервациите"
          >
            {[false, true].map((value) => (
              <button
                key={String(value)}
                aria-pressed={archive === value}
                onClick={() => {
                  setArchive(value);
                  range("");
                  filter("");
                  more(40);
                  set("");
                }}
              >
                {value ? "Архив" : "Активни"} ·{" "}
                {value ? archiveCount : list(k).length - archiveCount}
              </button>
            ))}
          </div>
        )}
        {page === "booking" && !archive && (
          <div className="party-period" role="group" aria-label="Период">
            {["", "Днес", "Утре", "Този уикенд"].map((x) => (
              <button
                key={x}
                className={"d-button" + (period === x ? "" : " pale")}
                aria-pressed={period === x}
                onClick={() => {
                  range(x);
                  more(40);
                }}
              >
                {x || "Всички дати"}
              </button>
            ))}
          </div>
        )}
        <div className="d-controls">
          <div className="d-insearch">
            <Search size={17} />
            <input
              aria-label={"Търсене в " + labels[page]}
              value={q}
              type="search"
              onChange={(e) => set(e.target.value)}
              placeholder={
                k === "booking" ? "Име, телефон или код" : "Търсене…"
              }
            />
          </div>
          {!!(options.length || select.length) && (
            <select
              aria-label="Филтър"
              value={status}
              onChange={(e) => filter(e.target.value)}
            >
              <option value="">
                {k === "signup" ? "Всички събития" : "Всички"}
              </option>
              {options.map((x) => (
                <option key={x} value={x}>
                  {x} ({all.filter((r) => matchesStatus(r, x)).length})
                </option>
              ))}
              {select.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                  {k === "signup"
                    ? " · " + x.date.split("-").reverse().join(".")
                    : ""}
                </option>
              ))}
            </select>
          )}
          <small>
            {filtered.length} {filtered.length === 1 ? "резултат" : "резултата"}
          </small>
        </div>
        {filtered.length ? (
          <div className={grid ? "d-tickets" : ""}>
            {filtered.slice(0, limit).map((r) => (
              <Entry key={r.id} r={r} desk={d} />
            ))}
          </div>
        ) : (
          <div className="d-empty">
            <Inbox size={36} />
            <b>
              {page === "signup" && !q
                ? "Все още няма записани за " +
                  (status ? "това събитие" : "събития на центъра")
                : page === "event" && !q
                  ? "Създай първото събитие на центъра от бутона горе."
                  : q || status || period
                    ? "Няма съвпадения"
                    : page === "booking"
                      ? archive
                        ? "Архивът е празен"
                        : "Няма активни резервации"
                      : page === "calendar"
                        ? "Няма резервации за деня"
                        : page === "kitchen"
                          ? "Няма чакащи поръчки"
                          : page === "active"
                            ? "Няма активни посещения"
                            : "Все още няма записи"}
            </b>
            {(q || status || period) && (
              <button
                className="d-link"
                onClick={() => {
                  set("");
                  filter("");
                  range("");
                }}
              >
                Изчисти филтрите
              </button>
            )}
          </div>
        )}
        {filtered.length > limit && (
          <button className="d-button pale" onClick={() => more(limit + 40)}>
            Покажи още
          </button>
        )}
      </div>
    </>
  );
}
