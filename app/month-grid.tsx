import { ChevronLeft, ChevronRight } from "lucide-react";
import { day } from "../lib/model";

const states = {
  free: "Свободно",
  part: "Частично заето",
  full: "Заето",
  closed: "Почивен ден",
  past: "Минал ден",
  unavailable: "Недостъпно онлайн",
};
export type DayState = keyof typeof states;
type Props = {
  month: string;
  value: string;
  earliest?: string;
  browse: (month: string) => void;
  choose: (date: string) => void;
  status: (date: string) => DayState | undefined;
  legend: DayState[];
  staff?: boolean;
};

const monthName = new Intl.DateTimeFormat("bg-BG", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});
const fullDate = new Intl.DateTimeFormat("bg-BG", {
  dateStyle: "full",
  timeZone: "UTC",
});

export function MonthGrid({
  month,
  value,
  earliest,
  browse,
  choose,
  status,
  legend,
  staff = false,
}: Props) {
  const first = new Date(month + "-01T00:00:00Z");
  const offset = (first.getUTCDay() + 6) % 7;
  const last = new Date(first);
  last.setUTCMonth(last.getUTCMonth() + 1, 0);
  const today = day();
  function move(delta: number) {
    const target = new Date(first);
    target.setUTCMonth(first.getUTCMonth() + delta);
    browse(target.toISOString().slice(0, 7));
  }
  return (
    <div className="month-grid" role="group" aria-label="Календар">
      <div className="month-bar">
        <button
          type="button"
          aria-label="Предишен месец"
          disabled={month <= (earliest?.slice(0, 7) || "0001-01")}
          onClick={() => move(-1)}
        >
          <ChevronLeft size={20} />
        </button>
        <span aria-live="polite">{monthName.format(first)}</span>
        <button
          type="button"
          aria-label="Следващ месец"
          disabled={month === "9999-12"}
          onClick={() => move(1)}
        >
          <ChevronRight size={20} />
        </button>
      </div>
      <div className="month-days">
        {["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Нд"].map((x) => (
          <span key={x}>{x}</span>
        ))}
        {Array.from({ length: last.getUTCDate() }, (_, i) => {
          const date = month + "-" + String(i + 1).padStart(2, "0");
          const state =
            earliest && date < earliest
              ? date < today
                ? "past"
                : "unavailable"
              : status(date);
          const description = state ? states[state] : "";
          const disabled =
            !staff && !!state && state !== "free" && state !== "part";
          return (
            <button
              key={date}
              type="button"
              data-date={date}
              data-state={state}
              aria-label={
                staff
                  ? fullDate.format(new Date(date)) + " · " + description
                  : undefined
              }
              aria-description={staff ? undefined : description || undefined}
              aria-current={date === today ? "date" : undefined}
              aria-pressed={value === date}
              title={description || undefined}
              disabled={disabled}
              style={i === 0 ? { gridColumnStart: offset + 1 } : undefined}
              onClick={() => choose(date)}
            >
              {i + 1}
            </button>
          );
        })}
      </div>
      {legend.length > 0 && (
        <div className="calendar-key">
          {legend.map((state) => (
            <span data-state={state} key={state}>
              {states[state]}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
