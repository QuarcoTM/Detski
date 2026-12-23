import type { Row, Rows } from "./model";

export const DEFAULT_MIN_KIDS = 5;
export const childCount = (n: number) => (n === 1 ? "1 дете" : n + " деца");
export function smallPartyNote(minimum: number) {
  if (minimum <= 1) return "";
  const group = minimum === 2 ? "1 дете" : `1–${minimum - 1} деца`;
  return `За ${group} резервирайте по телефона.`;
}
export const SEATS_PER_TABLE = 6;
export const timeLabel = (minutes: number) =>
  [Math.floor(minutes / 60), minutes % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");

// The interval is [begin, finish). Only a new start can reduce free space.
// Measure the worst overlap, not the sum of parties at different times.
export function partySpace(
  active: Rows,
  begin: number,
  finish: number,
  s: Row,
  exclusive = false,
) {
  let seats = s.capacity - (exclusive ? 0 : s.reserve);
  let tables = s.tables;
  for (const t of [
    begin,
    ...active.map((x) => x.begin).filter((t) => t > begin && t < finish),
  ]) {
    const overlap = active.filter((x) => x.begin <= t && x.finish > t);
    if (
      overlap.length >= s.parallel ||
      overlap.some((x) => x.private) ||
      (exclusive && overlap.length)
    )
      return { seats: 0, tables: 0 };
    seats = Math.min(
      seats,
      s.capacity -
        (exclusive ? 0 : s.reserve) -
        overlap.reduce((n, x) => n + x.seats, 0),
    );
    tables = Math.min(
      tables,
      s.tables - overlap.reduce((n, x) => n + x.tables, 0),
    );
  }
  return { seats: Math.max(0, seats), tables: Math.max(0, tables) };
}

export function bookableSeats(space: { seats: number; tables: number }) {
  return Math.min(space.seats, space.tables * SEATS_PER_TABLE);
}

export type HallBlock = {
  id: string;
  date: string;
  begin: number;
  finish: number;
};
export function hallBlocks(settings: Row, date: string): HallBlock[] {
  return (settings.blocks || []).filter((x: HallBlock) => x.date === date);
}
export function overlaps(
  a: { begin: number; finish: number },
  begin: number,
  finish: number,
) {
  return a.begin < finish && begin < a.finish;
}
