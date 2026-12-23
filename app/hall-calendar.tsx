import { decide, inform } from "./decision";
import { useState } from "react";
import { ChevronLeft, ChevronRight, LockKeyhole } from "lucide-react";
import { day, now, Row } from "../lib/model";
import {
  partySpace,
  bookableSeats,
  hallBlocks,
  overlaps,
  timeLabel,
} from "../lib/parties";
import { Desk, displayDate, isLive } from "./desk";
import { shiftDay } from "./overview";

type Props = { desk: Desk; date: string; pick: (date: string) => void };
export function Month({ desk: d, date, pick }: Props) {
  const start = date.slice(0, 7) + "-01",
    first = new Date(start);
  const offset = (first.getUTCDay() + 6) % 7;
  const count = new Date(
    Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0),
  ).getUTCDate();
  const s = d.list("settings")[0];
  const closed = (d.list("site")[0] || d.pub.find((r) => r.kind === "site"))
    ?.closed;
  const bookings = d.list("booking").filter(isLive);
  const holidays = d.list("holiday").filter((r) => !r.hidden);
  const stamp = now();
  function status(key: string) {
    if (key < day()) return "past";
    const h = holidays.find((r) => r.date === key) || s;
    if (closed || h.closed) return "full";
    const blocks = hallBlocks(s, key),
      active = bookings.filter((r) => r.date === key);
    for (let t = h.open * 60; t + 120 <= h.close * 60; t += 30) {
      if (key + "T" + timeLabel(t) <= stamp) continue;
      const begin = t - (s.prep || 0),
        finish = t + 120 + (s.clean || 0);
      if (blocks.some((x) => overlaps(x, begin, finish))) continue;
      if (bookableSeats(partySpace(active, begin, finish, s)) >= 2)
        return blocks.length || active.length ? "part" : "free";
    }
    return "full";
  }
  const names: Record<string, string> = {
    past: "Минал ден",
    part: "Частично заето",
    full: "Няма свободен час",
    free: "Свободно",
  };
  return (
    <div className="hall-month">
      <div className="desk-line">
        <button
          className="d-icon"
          aria-label="Предишен месец"
          onClick={() => pick(shiftDay(start, -1).slice(0, 7) + "-01")}
        >
          <ChevronLeft />
        </button>
        <b>
          {first.toLocaleDateString("bg-BG", {
            month: "long",
            year: "numeric",
            timeZone: "UTC",
          })}
        </b>
        <button
          className="d-icon"
          aria-label="Следващ месец"
          onClick={() => pick(shiftDay(start, count))}
        >
          <ChevronRight />
        </button>
      </div>
      <div className="hall-days">
        {["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Нд"].map((x) => (
          <small key={x}>{x}</small>
        ))}
        {Array.from({ length: count }, (_, i) => {
          const key = shiftDay(start, i),
            state = status(key);
          return (
            <button
              key={key}
              style={!i ? { gridColumnStart: offset + 1 } : undefined}
              className={state}
              aria-label={displayDate(key, true) + " · " + names[state]}
              aria-pressed={key === date}
              onClick={() => pick(key)}
            >
              {i + 1}
            </button>
          );
        })}
      </div>
      <div className="hall-key">
        <span className="free">Свободно</span>
        <span className="part">Частично заето</span>
        <span className="full">Няма час</span>
      </div>
      <small>
        Цветовете показват дали има място за двучасов рожден ден за поне едно
        дете и един възрастен по телефона.
      </small>
    </div>
  );
}
export function Blocks({
  desk: d,
  date,
  h,
}: {
  desk: Desk;
  date: string;
  h: Row;
}) {
  const [whole, setWhole] = useState(false);
  const blocks = hallBlocks(d.list("settings")[0], date);
  const times = Array.from(
    { length: (h.close - h.open) * 2 + 1 },
    (_, i) => h.open * 60 + i * 30,
  );
  if (date < day()) return null;
  return (
    <div className="hall-blocks">
      {blocks.map((x) => (
        <div key={x.id} className="desk-line">
          <b>
            Блокирано ·{" "}
            {x.begin === 0 && x.finish === 1440
              ? "цял ден"
              : timeLabel(x.begin) + " – " + timeLabel(x.finish)}
          </b>
          {d.can("settings") && (
            <button
              className="d-link"
              disabled={d.busy}
              onClick={async () =>
                (await decide("Да освободя ли този период за резервации?")) &&
                d.change("unblock", { id: x.id })
              }
            >
              Освободи
            </button>
          )}
        </div>
      ))}
      {d.can("settings") && !h.closed && (
        <details>
          <summary>
            <LockKeyhole size={16} />
            Блокирай часове или цял ден
          </summary>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const form = new FormData(e.currentTarget);
              const begin = whole ? 0 : Number(form.get("begin")),
                finish = whole ? 1440 : Number(form.get("finish"));
              if (begin >= finish) {
                void inform("Избери краен час след началния.");
                return;
              }
              if (
                await decide(
                  "Спиране на резервациите за " +
                    displayDate(date, true) +
                    " · " +
                    (whole
                      ? "цял ден"
                      : timeLabel(begin) + " – " + timeLabel(finish)) +
                    "?",
                )
              )
                d.change("block", { date, begin, finish });
            }}
          >
            <label>
              <input
                type="checkbox"
                checked={whole}
                onChange={(e) => setWhole(e.target.checked)}
              />
              Цял ден
            </label>
            {!whole && (
              <div className="desk-line">
                {["begin", "finish"].map((key, i) => (
                  <label key={key}>
                    {i ? "До" : "От"}
                    <select name={key} defaultValue={times[i ? 1 : 0]}>
                      {(i ? times.slice(1) : times.slice(0, -1)).map((t) => (
                        <option key={t} value={t}>
                          {timeLabel(t)}
                        </option>
                      ))}
                    </select>
                  </label>
                ))}
              </div>
            )}
            <small>
              Спира новите резервации за рождени дни. Центърът остава отворен за
              свободна игра.
            </small>
            <button className="d-button" disabled={d.busy}>
              Блокирай периода
            </button>
          </form>
        </details>
      )}
    </div>
  );
}
