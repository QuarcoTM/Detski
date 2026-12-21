import { DEFAULT_MIN_KIDS } from "./parties";
import { exposed, Rows } from "./model";
export function catalog(rows: Rows) {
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
          minKids:
            rows.find((x) => x.kind === "settings")?.minKids ??
            DEFAULT_MIN_KIDS,
        };
      if (r.kind !== "zone") return r;
      const v = rows.filter(
        (x) => x.kind === "visit" && x.zone === r.id && !x.end,
      );
      return v.length ? { ...r, used: v.reduce((a, b) => a + b.count, 0) } : r;
    });
}
