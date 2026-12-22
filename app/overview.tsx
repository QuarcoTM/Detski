import { useState } from "react";
import {
  ArrowUpRight,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  CalendarPlus,
  LogIn,
  LogOut,
  CheckCheck,
  CircleAlert,
} from "lucide-react";
import { day, money, Rows, Row } from "../lib/model";
import { childCount } from "../lib/parties";
import { imagePath } from "../lib/site-path";
import { Alerts, Badge, Desk, Icon, displayDate, isLive } from "./desk";

export const shiftDay = (date: string, n: number) =>
  new Date(Date.parse(date) + 86400000 * n).toISOString().slice(0, 10);
const weekDays = ["нд", "пн", "вт", "ср", "чт", "пт", "сб"];
const shortDay = (s: string) => weekDays[new Date(s).getUTCDay()];
export const byParty = (a: Row, b: Row) =>
  (a.date + a.time).localeCompare(b.date + b.time);
const count = (rows: Rows) => rows.reduce((n, r) => n + r.count, 0);
const sum = (rows: Rows) => rows.reduce((n, r) => n + r.price, 0);
function Metrics({ desk: d }: { desk: Desk }) {
  const { list, can } = d,
    today = day(),
    visits = list("visit").filter((r) => !r.end),
    bookings = list("booking").filter(isLive),
    orders = list("order").filter((r) => r.stage < 5),
    income = list("income").filter((r) => r.date === today);
  const metrics = [
    {
      id: "active",
      label: "Деца в центъра",
      value: count(visits),
      note: "Активни посещения · " + visits.length,
    },
    {
      id: "booking",
      label: "Резервации днес",
      value: bookings.filter((r) => r.date === today).length,
      note:
        "За потвърждение · " +
        bookings.filter((r) => r.status === "Нова").length,
    },
    {
      id: can("order") ? "order" : "kitchen",
      label: "Отворени поръчки",
      value: orders.length,
      note: "Нови · " + orders.filter((r) => !r.stage).length,
    },
    {
      id: "stats",
      label: "Оборот днес",
      value: money(sum(income)),
      note:
        "За месеца · " +
        money(
          sum(
            list("income").filter(
              (r) => r.date >= today.slice(0, 7) + "-01" && r.date <= today,
            ),
          ),
        ),
    },
    {
      id: "table",
      label: "Активни маси",
      value: list("table").filter((r) => r.active && r.until > d.time).length,
      note: "Общо маси · " + list("table").length,
    },
    {
      id: "card",
      label: "Карти и ваучери",
      value: list("card").filter((r) => r.date >= today).length,
      note: "В срок на валидност",
    },
  ]
    .filter((x) => can(x.id))
    .slice(0, 4);
  return (
    <div className="d-metrics">
      {metrics.map((x) => (
        <button key={x.id} onClick={() => d.go(x.id)}>
          <span>
            <Icon id={x.id} size={20} />
            {x.label}
            <ArrowUpRight size={16} />
          </span>
          <strong>{x.value}</strong>
          <small>{x.note}</small>
        </button>
      ))}
    </div>
  );
}
function Agenda({ desk: d }: { desk: Desk }) {
  const [selected, pick] = useState(""),
    [offset, slide] = useState(0);
  const today = day(),
    start = shiftDay(today, offset),
    dates = Array.from({ length: 7 }, (_, i) => shiftDay(start, i));
  const parties = d.list("booking").filter(isLive).sort(byParty);
  const relevant = parties.filter((x) =>
    selected ? x.date === selected : x.date >= today,
  );
  const shown = selected ? relevant : relevant.slice(0, 4);
  function move(n: number) {
    slide(offset + n);
    pick(shiftDay(start, n));
  }
  return (
    <div className="d-box agenda">
      <div className="desk-line">
        <h2>График на празниците</h2>
        <button className="d-link" onClick={() => d.go("calendar")}>
          Календар <ArrowRight size={16} />
        </button>
      </div>
      <div className="d-week">
        <button aria-label="Предишна седмица" onClick={() => move(-7)}>
          <ChevronLeft size={17} />
        </button>
        {dates.map((date) => (
          <button
            aria-pressed={selected === date}
            className={date === today ? "today" : ""}
            key={date}
            aria-label={displayDate(date, true)}
            onClick={() => pick(selected === date ? "" : date)}
          >
            {shortDay(date)}
            <b>{Number(date.slice(8))}</b>
            <i
              className={
                parties.some((r) => r.date === date) ? "has-events" : ""
              }
            />
          </button>
        ))}
        <button aria-label="Следваща седмица" onClick={() => move(7)}>
          <ChevronRight size={17} />
        </button>
      </div>
      <div className="desk-line d-caption">
        {selected ? displayDate(selected, true) : "Предстоящи"}
        {(selected || offset !== 0) && (
          <button
            className="d-link"
            onClick={() => {
              pick("");
              slide(0);
            }}
          >
            Всички предстоящи
          </button>
        )}
      </div>
      {shown.map((r) => (
        <button className="d-agenda-row" key={r.id} onClick={() => d.open(r)}>
          <span>
            {r.time}
            <small>{r.date === today ? "Днес" : displayDate(r.date)}</small>
          </span>
          <span>
            {r.name}
            <small>
              {childCount(r.kids)} ·{" "}
              {r.adults === 1 ? "1 възрастен" : r.adults + " възрастни"}
            </small>
          </span>
          <Badge value={r.status} />
          <ChevronRight size={16} />
        </button>
      ))}
      {shown.length < relevant.length && (
        <button className="d-link" onClick={() => d.go("birthday")}>
          Всички предстоящи ({relevant.length}) <ArrowRight size={16} />
        </button>
      )}
      {!shown.length && (
        <div className="d-empty">
          <img src={imagePath("/balloons.webp")} alt="" />
          <b>
            {selected
              ? "Няма празници за този ден"
              : "Няма предстоящи празници"}
          </b>
          <button className="d-link" onClick={() => d.add("booking")}>
            Запиши по телефона <ArrowRight size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
export function Occupancy({ desk: d }: { desk: Desk }) {
  const visits = d.list("visit").filter((x) => !x.end),
    zones = d.list("zone").length
      ? d.list("zone")
      : d.pub.filter((r) => r.kind === "zone");
  const visible = zones
    .filter((r) => !r.hidden || visits.some((x) => x.zone === r.id))
    .sort((a, b) => a.order - b.order);
  const total = visible.reduce((n, r) => n + r.capacity, 0);
  return (
    <div className="d-box occupancy">
      <div className="desk-line">
        <h2>Заетост по зони</h2>
        <button
          className="d-link"
          aria-label="Активни деца"
          onClick={() => d.go("active")}
        >
          <ArrowUpRight size={19} />
        </button>
      </div>
      {visible.map((r) => {
        const n = count(visits.filter((x) => x.zone === r.id));
        return (
          <button
            key={r.id}
            className="d-zone"
            onClick={() => d.go("active", r.id)}
          >
            {r.image && <img src={imagePath(r.image)} alt="" />}
            <span>
              <span className="desk-line">
                <b>{r.name}</b>
                <span>
                  {n} <small>/ {r.capacity}</small>
                </span>
              </span>
              <small>{r.age}</small>
              <progress max={r.capacity || 1} value={n} aria-label={r.name} />
            </span>
          </button>
        );
      })}
      <div className="desk-line d-capacity">
        Свободни места
        <b>
          {Math.max(0, total - count(visits))} от {total}
        </b>
      </div>
    </div>
  );
}
function Turnover({ desk: d }: { desk: Desk }) {
  const [days, range] = useState(7),
    [focus, show] = useState("");
  const values = new Map<string, number>();
  for (const x of d.list("income"))
    values.set(x.date, (values.get(x.date) || 0) + x.price);
  const dates = Array.from({ length: days }, (_, i) =>
    shiftDay(day(), i + 1 - days),
  );
  const series = dates.map((x) => values.get(x) || 0),
    max = Math.max(...series, 1);
  return (
    <div className="d-box d-revenue">
      <div className="desk-line">
        <h2>Оборот</h2>
        <select
          value={days}
          aria-label="Период на оборота"
          onChange={(e) => {
            range(+e.target.value);
            show("");
          }}
        >
          {[7, 14, 30].map((n) => (
            <option key={n} value={n}>
              Последни {n} дни
            </option>
          ))}
        </select>
      </div>
      <div className="d-sum">
        {focus
          ? displayDate(focus) + " · " + money(values.get(focus) || 0)
          : money(series.reduce((a, b) => a + b, 0))}
      </div>
      <div className="d-plot" onMouseLeave={() => show("")}>
        {dates.map((date, i) => (
          <button
            key={date}
            aria-label={displayDate(date) + " · " + money(series[i])}
            onClick={() => show(date === focus ? "" : date)}
            onMouseEnter={() => show(date)}
            onFocus={() => show(date)}
            onBlur={() => show("")}
          >
            <span style={{ height: (series[i] / max) * 100 + "%" }} />
            <small>
              {days === 7
                ? shortDay(date)
                : i % Math.ceil(days / 7) === 0
                  ? date.slice(8)
                  : ""}
            </small>
          </button>
        ))}
      </div>
    </div>
  );
}
function Checklist({ desk: d }: { desk: Desk }) {
  const { list, pub } = d,
    site = list("site")[0];
  const pending: [boolean, string, string][] = [
    [!site?.phone, "Телефон за резервации", "site"],
    [!site?.address, "Адрес за картата и поканите", "site"],
    [!site?.email, "Публичен имейл за контакт", "site"],
    [
      !pub.find((x) => x.kind === "site")?.mailEnabled,
      "Подател и ключ за имейли за резервациите",
      "",
    ],
    [
      list("zone").some((x) => !x.hidden && !x.confirmed),
      "Потвърждение на оборудването",
      "zone",
    ],
    [
      list("item").some(
        (x) => !x.hidden && (!x.allergy || /предстои/i.test(x.allergy)),
      ),
      "Алергени за продуктите",
      "item",
    ],
    [
      list("legal").some((x) => /проект за правен преглед/i.test(x.text)),
      "Правен преглед на условията",
      "legal",
    ],
    [
      site?.sample,
      "Проверка на снимки, цени, работно време и капацитет преди изключване на примерния режим",
      "site",
    ],
  ];
  const left = pending.filter(([check]) => check);
  return left.length ? (
    <details className="d-check">
      <summary>
        <CircleAlert size={18} />
        Преди отваряне · {left.length}
      </summary>
      {left.map(([, text, k]) =>
        k ? (
          <button className="d-choice" key={text} onClick={() => d.go(k)}>
            <span>{text}</span>
            <ChevronRight size={15} />
          </button>
        ) : (
          <p key={text}>{text}</p>
        ),
      )}
    </details>
  ) : null;
}
export function Overview({
  desk: d,
  children,
}: {
  desk: Desk;
  children: React.ReactNode;
}) {
  if (!d.can("booking"))
    return (
      <>
        {d.can("active") && <Occupancy desk={d} />}
        {children}
      </>
    );
  const active = d.list("visit").filter((x) => !x.end);
  const bookings = d.list("booking");
  const waiting = bookings.filter((x) => x.status === "Нова");
  const today = bookings
    .filter((x) => x.date === day() && isLive(x))
    .sort(byParty);
  return (
    <>
      <div className="easy-start">
        <button aria-label="Ново посещение" onClick={() => d.add("visit")}>
          <LogIn />
          <span>
            Приеми дете<small>Започни ново посещение</small>
          </span>
          <ChevronRight />
        </button>
        <button onClick={() => d.go("active")}>
          <LogOut />
          <span>
            Приключи посещение
            <small>
              {active.length
                ? childCount(count(active)) + " в центъра"
                : "Няма деца в момента"}
            </small>
          </span>
          <ChevronRight />
        </button>
        <button aria-label="Нова резервация" onClick={() => d.add("booking")}>
          <CalendarPlus />
          <span>
            Запиши рожден ден<small>Резервация по телефона</small>
          </span>
          <ChevronRight />
        </button>
        <button onClick={() => d.go("booking", waiting.length ? "Нова" : "")}>
          <CheckCheck />
          <span>
            Прегледай резервации
            <small>
              {waiting.length
                ? "За потвърждение · " + waiting.length
                : "Виж всички резервации"}
            </small>
          </span>
          <ChevronRight />
        </button>
      </div>
      <div className="d-box">
        <div className="desk-line">
          <h2>Празници днес</h2>
          <button className="d-link" onClick={() => d.go("calendar")}>
            Календар <ArrowRight size={16} />
          </button>
        </div>
        {today.length ? (
          today.map((r) => (
            <button
              className="d-agenda-row"
              key={r.id}
              onClick={() => d.open(r)}
            >
              <span>{r.time}</span>
              <span>
                {r.name}
                <small>
                  {childCount(r.kids)} · {r.adults} възр.
                </small>
              </span>
              <Badge value={r.status} />
              <ChevronRight size={16} />
            </button>
          ))
        ) : (
          <p className="d-hint">За днес няма записани рождени дни.</p>
        )}
      </div>
      <details className="more-info">
        <summary>
          Заетост, график и задачи <ChevronRight size={18} />
        </summary>
        <div className="d-dash">
          <Occupancy desk={d} />
          <Agenda desk={d} />
          <div className="d-box d-todo">
            <h2>За внимание</h2>
            <Alerts desk={d} />
            {d.can("site") && <Checklist desk={d} />}
          </div>
        </div>
      </details>
      {d.can("stats") && (
        <details className="more-info">
          <summary>
            Оборот и статистика <ChevronRight size={18} />
          </summary>
          <Metrics desk={d} />
          <Turnover desk={d} />
        </details>
      )}
    </>
  );
}
