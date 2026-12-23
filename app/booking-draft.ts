import { useEffect, useState } from "react";
import { tomorrow, Rows } from "../lib/model";

const key = "detski.birthday.draft.v1";
type Draft = {
  date: string;
  time?: string;
  duration: number;
  adults: number;
  kids: number;
  cart: Record<string, number>;
  step: number;
  until: number;
  request: string;
};
export function clearDraft(request?: string) {
  try {
    if (
      !request ||
      JSON.parse(localStorage.getItem(key) || "null")?.request === request
    )
      localStorage.removeItem(key);
  } catch {
    /* private mode */
  }
}

export function useDraft(
  active: boolean,
  data: Partial<Draft>,
  step: number,
  rows: Rows,
  min: number,
) {
  const [saved, offer] = useState<Draft>();
  const [picked, mark] = useState(false);
  const [ready, start] = useState(false);
  useEffect(() => {
    if (!active) return;
    try {
      const draft: Draft = JSON.parse(localStorage.getItem(key) || "null");
      if (!draft) return;
      const params = new URLSearchParams(location.search);
      if (
        params.has("date") &&
        (params.get("date") !== draft.date ||
          Number(params.get("duration")) !== draft.duration)
      )
        return;
      if (!(
        draft.until > Date.now() &&
        /^\d{4}-\d\d-\d\d$/.test(draft.date) &&
        draft.date >= tomorrow() &&
        [2, 3, 4, 5].includes(draft.duration) &&
        Number.isInteger(draft.kids) &&
        draft.kids >= min &&
        draft.kids <= 200 &&
        Number.isInteger(draft.adults) &&
        draft.adults >= 1 &&
        draft.adults <= 200 &&
        Number.isInteger(draft.step) &&
        draft.step >= 0 &&
        draft.step <= 4 &&
        typeof draft.request === "string"
      ))
        return clearDraft();
      offer(draft);
    } catch {
      clearDraft();
    } finally {
      start(true);
    }
  }, [active, min]);
  useEffect(() => {
    if (
      !active ||
      !ready ||
      saved ||
      !data.request ||
      (!picked && step < 1) ||
      !data.date ||
      data.date < tomorrow()
    )
      return;
    const { date, time, duration, adults, kids, cart, request } = data;
    try {
      localStorage.setItem(
        key,
        JSON.stringify({
          date,
          time,
          duration,
          adults: Number(adults),
          kids: Number(kids),
          cart,
          step: Math.min(step, 4),
          until: Date.now() + 86400000,
          request,
        }),
      );
    } catch {
      /* booking works without storage */
    }
  }, [data, step, active, ready, saved, picked]);
  function dismiss() {
    clearDraft(saved?.request);
    offer(undefined);
  }
  function restore() {
    if (!saved || saved.until <= Date.now() || saved.date < tomorrow()) {
      dismiss();
      return;
    }
    const { date, time, duration, kids, adults, request } = saved;
    const cart = Object.fromEntries(
      rows
        .filter(
          (r) =>
            r.kind === "item" &&
            r.kids &&
            !r.sold &&
            Number.isInteger(saved.cart?.[r.id]) &&
            saved.cart[r.id] > 0 &&
            saved.cart[r.id] <= 200,
        )
        .map((r) => [r.id, saved.cart[r.id]]),
    );
    const changed =
      Object.keys(cart).length !== Object.keys(saved.cart || {}).length;
    offer(undefined);
    return {
      data: {
        date,
        time: time && /^\d\d:\d\d$/.test(time) ? time : "",
        duration,
        kids,
        adults,
        cart,
        request,
      },
      step: time
        ? Math.min(saved.step, changed ? 3 : 4)
        : Math.min(saved.step, 1),
    };
  }
  return { saved, restore, dismiss, markDate: () => mark(true) };
}
