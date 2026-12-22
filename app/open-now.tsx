import { useState, useEffect } from "react";
import { Row, Rows } from "../lib/model";
import { opening } from "../lib/hours";

export function OpenNow({ site, holidays }: { site: Row; holidays: Rows }) {
  const [at, setAt] = useState<Date>();
  useEffect(() => {
    const tick = () => setAt(new Date());
    tick();
    const interval = setInterval(tick, 30000);
    window.addEventListener("focus", tick);
    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", tick);
    };
  }, []);
  const state = at && opening(site, holidays, at);
  if (!state) return null;
  return (
    <span className="open-now" data-open={state.open}>
      {site.sample && !site.closed ? "Примерен график · " : ""}
      {state.label}
    </span>
  );
}
