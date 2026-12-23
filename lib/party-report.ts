import { day, Row, Rows } from "./model";
import { phoneKey } from "./booking-fields";

export const pendingParty = (r: Row) =>
  ["Нова", "Потвърдена"].includes(r.status);
export function duplicateIndex(rows: Rows) {
  const groups = new Map<string, Rows>();
  for (const r of rows) {
    if (r.kind !== "booking" || !pendingParty(r) || !r.phone) continue;
    const key = r.date + "|" + phoneKey(r.phone);
    const group = groups.get(key) || [];
    group.push(r);
    groups.set(key, group);
  }
  return groups;
}
export function otherParties(
  index: Map<string, Rows>,
  date: string,
  phone: string,
  except?: string,
) {
  return (index.get(date + "|" + phoneKey(phone || "")) || []).filter(
    (r) => r.id !== except,
  );
}
export function birthdayMonths(rows: Rows, date = day()) {
  const previous = new Date(date.slice(0, 7) + "-01T00:00:00Z");
  previous.setUTCMonth(previous.getUTCMonth() - 1);
  return [date.slice(0, 7), previous.toISOString().slice(0, 7)].map((month) => {
    const parties = rows.filter(
      (r) =>
        r.kind === "booking" &&
        r.date?.startsWith(month) &&
        r.status === "Приключена",
    );
    const cents = rows
      .filter(
        (r) =>
          r.kind === "income" &&
          r.type === "Рожден ден" &&
          r.date?.startsWith(month),
      )
      .reduce((n, r) => n + Math.round(r.price * 100), 0);
    return {
      month,
      count: parties.length,
      kids: parties.reduce((n, r) => n + Number(r.kids), 0),
      revenue: cents / 100,
    };
  });
}
