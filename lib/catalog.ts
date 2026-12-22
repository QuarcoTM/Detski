import { DEFAULT_MIN_KIDS } from "./parties";
import { exposed, Rows, PLAY_PRICE } from "./model";
export function catalog(rows: Rows, mailEnabled = false) {
  const settings = rows.find((x) => x.kind === "settings");
  const rates = rows.filter((x) => x.kind === "rate" && !x.hidden);
  return rows
    .filter(
      (r) =>
        !r.hidden &&
        exposed.includes(r.kind) &&
        (r.kind !== "item" ||
          rows.some(
            (c) => c.kind === "category" && c.id === r.category && !c.hidden,
          )),
    )
    .map((r) => {
      if (r.kind === "site")
        return {
          ...r,
          mailEnabled,
          open: settings?.open,
          close: settings?.close,
          partyPrice: settings?.partyPrice ?? PLAY_PRICE,
          minKids: settings?.minKids ?? DEFAULT_MIN_KIDS,
        };
      if (r.kind !== "zone") return r;
      const v = rows.filter(
        (x) => x.kind === "visit" && x.zone === r.id && !x.end,
      );
      const prices = rates.filter((x) => x.zone === r.id).map((x) => x.price);
      return {
        ...r,
        entryPrice: prices.length ? Math.min(...prices) : undefined,
        multipleRates: prices.length > 1,
        ...(v.length ? { used: v.reduce((a, b) => a + b.count, 0) } : {}),
      };
    });
}
