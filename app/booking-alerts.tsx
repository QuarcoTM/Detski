import { useEffect, useRef, useState } from "react";
import { Rows, day } from "../lib/model";
const key = "detski.bookingAlerts.";
export function AlertOptions({ user }: { user: string }) {
  const [enabled, set] = useState(false),
    [error, fail] = useState("");
  const supported =
    typeof Notification !== "undefined" && window.isSecureContext;
  useEffect(() => {
    try {
      set(
        supported &&
          Notification.permission === "granted" &&
          localStorage.getItem(key + user) === "on",
      );
    } catch {
      fail("Браузърът не позволява запазване на настройката.");
    }
  }, [supported, user]);
  return (
    <div className="d-tip">
      <p>При нова заявка ще видиш съобщение в отворения панел.</p>
      {supported ? (
        <button
          className="d-button"
          onClick={async () => {
            try {
              if (
                !enabled &&
                (await Notification.requestPermission()) !== "granted"
              ) {
                fail("Разреши известията в настройките на браузъра.");
                return;
              }
              localStorage.setItem(key + user, enabled ? "off" : "on");
              set(!enabled);
              fail("");
            } catch {
              fail("Браузърът не поддържа системни известия.");
            }
          }}
        >
          {enabled
            ? "Изключи известията от браузъра"
            : "Включи известията от браузъра"}
        </button>
      ) : (
        <p>На това устройство известията са само в панела.</p>
      )}
      {error && <p role="status">{error}</p>}
    </div>
  );
}
export function BookingAlert({
  rows,
  user,
  open,
}: {
  rows: Rows;
  user: string;
  open: () => void;
}) {
  const previous = useRef<Set<string> | null>(null);
  const [pending, set] = useState<string[]>([]);
  useEffect(() => {
    const waiting = rows.filter(
      (r) =>
        r.kind === "booking" &&
        r.status === "Нова" &&
        r.date >= day() &&
        !r.byPhone,
    );
    const ids = new Set(waiting.map((r) => r.id));
    const old = previous.current;
    previous.current = ids;
    if (!old) return;
    const incoming = [...ids].filter((id) => !old.has(id));
    set((current) => [...current.filter((id) => ids.has(id)), ...incoming]);
    if (!incoming.length) return;
    try {
      if (
        localStorage.getItem(key + user) !== "on" ||
        typeof Notification === "undefined" ||
        Notification.permission !== "granted"
      )
        return;
      const notification = new Notification("Нова заявка за рожден ден", {
        body: "Отвори панела, за да прегледаш резервациите.",
        tag: "detski-booking",
      });
      notification.onclick = () => {
        window.focus();
        notification.close();
      };
    } catch {
      /* Mobile browsers may only support notifications from a service worker. */
    }
  }, [rows, user]);
  return pending.length ? (
    <button
      className="d-button booking-alert"
      onClick={() => {
        set([]);
        open();
      }}
    >
      <span role="status">
        Нови заявки за рожден ден · {pending.length} · Преглед
      </span>
    </button>
  ) : null;
}
