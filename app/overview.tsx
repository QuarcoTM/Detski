import { DailyPlan } from "./party-desk";
import {
  ArrowUpRight,
  ArrowRight,
  ChevronRight,
  CalendarPlus,
  CheckCheck,
} from "lucide-react";
import { day, Rows, Row } from "../lib/model";
import { childCount } from "../lib/parties";
import { imagePath } from "../lib/site-path";
import { Badge, Desk, displayDate, isLive } from "./desk";

export const shiftDay = (date: string, n: number) =>
  new Date(Date.parse(date) + 86400000 * n).toISOString().slice(0, 10);
export const byParty = (a: Row, b: Row) =>
  (a.date + a.time).localeCompare(b.date + b.time);
const count = (rows: Rows) => rows.reduce((n, r) => n + r.count, 0);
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
  const bookings = d.list("booking");
  const today = day();
  const waiting = bookings.filter(
    (r) => r.status === "Нова" && r.date >= today,
  ).length;
  const upcoming = bookings
    .filter((r) => isLive(r) && r.date >= today)
    .sort(byParty);
  return (
    <>
      <div className="easy-start">
        <button onClick={() => d.add("booking")}>
          <CalendarPlus />
          <span>
            Запиши рожден ден<small>По телефона за днес или друга дата</small>
          </span>
          <ChevronRight />
        </button>
        <button onClick={() => d.go("booking", waiting ? "Нова" : "")}>
          <CheckCheck />
          <span>
            {waiting ? "За потвърждение · " + waiting : "Всички резервации"}
            <small>
              {waiting ? "Нови заявки за рожден ден" : "Рождени дни и промени"}
            </small>
          </span>
          <ChevronRight />
        </button>
      </div>
      <DailyPlan rows={bookings} date={today} />
      <div className="d-box">
        <div className="desk-line">
          <h2>Предстоящи рождени дни</h2>
          <button className="d-link" onClick={() => d.go("calendar")}>
            Календар <ArrowRight size={16} />
          </button>
        </div>
        {upcoming.slice(0, 5).map((r) => (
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
        {!upcoming.length && (
          <p className="d-hint">Няма предстоящи резервации.</p>
        )}
        {upcoming.length > 5 && (
          <button
            className="d-link"
            onClick={() => d.go("booking", "Предстоящи")}
          >
            Виж всички ({upcoming.length}) <ArrowRight size={16} />
          </button>
        )}
      </div>
    </>
  );
}
