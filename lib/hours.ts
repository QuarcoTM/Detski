import { clock, day, Row, Rows } from "./model";

export function opening(site: Row, holidays: Rows, at: Date) {
  if (site.closed) return { open: false, label: "Временно затворено" };
  const today = day(at);
  const hours = holidays.find((x) => x.date === today && !x.hidden) ?? site;
  if (hours.closed) return { open: false, label: "Днес е почивен ден" };
  if (!Number.isInteger(hours.open) || !Number.isInteger(hours.close)) return;
  const time = clock(at);
  const start = String(hours.open).padStart(2, "0") + ":00";
  const end = String(hours.close).padStart(2, "0") + ":00";
  const open = time >= start && time < end;
  return {
    open,
    label: open
      ? "Отворено сега до " + end
      : time < start
        ? "Днес отваряме в " + start
        : "Затворено за днес",
  };
}
