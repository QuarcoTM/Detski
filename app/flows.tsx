"use client";
import { duplicateIndex, otherParties } from "../lib/party-report";
import { decide } from "./decision";
import { useDraft, clearDraft } from "./booking-draft";
import {
  bookingLookupCode,
  phoneIssue,
  contactErrors,
  invitationErrors,
  type ContactField,
  type InvitationField,
} from "../lib/booking-fields";
import { siteFetch, sitePath, imagePath, endpoint } from "../lib/site-path";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Rows,
  Row,
  money,
  day,
  tomorrow,
  phoneOnly,
  pauseNotice,
  absentStatus,
  PLAY_PRICE,
  REQUIRED_MENU_FROM,
} from "../lib/model";
import {
  BirthdayInvitation,
  InvitationFields,
  PrivateLink,
} from "./invitation";
import { now } from "../lib/model";
import QRCode from "qrcode";
import { childCount, DEFAULT_MIN_KIDS, smallPartyNote } from "../lib/parties";
import { PartyMeals } from "./party-meals";
import { Sunshine } from "./identity";
import { CallButton } from "./call";
import {
  ArrowRight,
  CakeSlice,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  CircleAlert,
  Clock3,
  UsersRound,
} from "lucide-react";
export async function api(action: string, params: object = {}) {
  const res = await siteFetch("/api", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...params, action }),
  });
  const data = await res.json();
  if (endpoint && action === "login" && data.session)
    sessionStorage.setItem("detski.session", data.session);
  if (endpoint && action === "logout")
    sessionStorage.removeItem("detski.session");
  if (!res.ok) throw Error(data.error || "Възникна грешка.");
  return data;
}
export function useTask() {
  const [success, mark] = useState(false);
  const [msg, set] = useState(""),
    [busy, wait] = useState(false);
  async function run(fn: () => Promise<any>) {
    if (busy) return;
    wait(true);
    mark(false);
    set("");
    try {
      const r = await fn();
      if (r?.message) {
        mark(true);
        set(r.message);
      }
    } catch (e) {
      set(e instanceof Error ? e.message : "Няма връзка.");
    } finally {
      wait(false);
    }
  }
  const updateNotice = useCallback((text: string, ok = false) => {
    mark(ok);
    set(text);
  }, []);
  return {
    run,
    busy,
    set: updateNotice,
    notice: msg ? (
      <div
        role={success ? "status" : "alert"}
        className={"notice feedback " + (success ? "success" : "problem")}
      >
        {success ? <CircleCheck size={20} /> : <CircleAlert size={20} />}
        <span>{msg}</span>
      </div>
    ) : null,
  };
}
export function QR({ value }: { value: string }) {
  const [src, set] = useState("");
  useEffect(() => {
    QRCode.toDataURL(value, { width: 200 })
      .then(set)
      .catch(() => set(""));
  }, [value]);
  return src ? <img src={src} alt="QR код" /> : null;
}
function Calendar({
  min,
  value,
  month,
  browse,
  choose,
  dates,
}: {
  dates?: Record<string, string>;
  min: string;
  value: string;
  month: string;
  browse: (month: string) => void;
  choose: (d: string) => void;
}) {
  const [y, m] = month.split("-").map(Number);
  const firstDay = new Date(y, m - 1, 1);
  const first = (firstDay.getDay() + 6) % 7;
  const shift = (delta: number) => {
    const next = new Date(Date.UTC(y, m - 1 + delta, 1));
    browse(next.toISOString().slice(0, 7));
  };
  return (
    <div className="booking-calendar">
      <div className="month-bar">
        <button
          type="button"
          aria-label="Предишен месец"
          disabled={month <= min.slice(0, 7)}
          onClick={() => shift(-1)}
        >
          <ChevronLeft size={20} />
        </button>
        <span aria-live="polite">
          {firstDay.toLocaleDateString("bg-BG", {
            month: "long",
            year: "numeric",
          })}
        </span>
        <button
          type="button"
          aria-label="Следващ месец"
          disabled={month === "9999-12"}
          onClick={() => shift(1)}
        >
          <ChevronRight size={20} />
        </button>
      </div>
      <div className="booking-days">
        {"Пн Вт Ср Чт Пт Сб Нд".split(" ").map((x) => (
          <span key={x}>{x}</span>
        ))}
        {Array.from({ length: new Date(y, m, 0).getDate() }, (_, i) => {
          const d = month + "-" + String(i + 1).padStart(2, "0");
          return (
            <button
              type="button"
              key={d}
              disabled={
                d < min || dates?.[d] === "full" || dates?.[d] === "closed"
              }
              data-state={dates?.[d]}
              title={
                dates?.[d] === "full"
                  ? "Няма свободен час"
                  : dates?.[d] === "closed"
                    ? "Почивен ден"
                    : undefined
              }
              data-date={d}
              aria-pressed={d === value}
              style={{ gridColumnStart: i ? undefined : first + 1 }}
              onClick={() => choose(d)}
            >
              {i + 1}
            </button>
          );
        })}
      </div>
      {dates && (
        <div className="calendar-key">
          <span>Свободно</span>
          <span>Заето</span>
          <span>Почивен ден</span>
        </div>
      )}
      {dates?.[value] && dates[value] !== "free" && value.startsWith(month) && (
        <p role="status">
          Изберете друг ден. Няма свободни часове на тази дата.
        </p>
      )}
      {!value.startsWith(month) && <p role="status">Изберете ден от месеца.</p>}
    </div>
  );
}

function Pick({
  items,
  cart,
  change,
}: {
  items: Rows;
  cart: Record<string, number>;
  change: (c: object) => void;
}) {
  return items.map((x) => (
    <div key={x.id} className="line">
      <div>
        {x.name} · {money(x.price)}
        {x.kids && x.text && <p>{x.text}</p>}
      </div>
      {x.kind === "extra" ? (
        <input
          aria-label={x.name}
          type="checkbox"
          checked={!!cart[x.id]}
          onChange={(e) => change({ ...cart, [x.id]: +e.target.checked })}
        />
      ) : (
        <input
          aria-label={x.name}
          style={{ width: 90 }}
          min={0}
          max={x.kids ? 200 : 100}
          type="number"
          value={cart[x.id] || ""}
          inputMode="numeric"
          onChange={(e) => {
            const qty = e.target.valueAsNumber;
            if (
              e.target.value === "" ||
              (Number.isInteger(qty) && qty >= 0 && qty <= (x.kids ? 200 : 100))
            )
              change({ ...cart, [x.id]: e.target.value === "" ? 0 : qty });
          }}
        />
      )}
    </div>
  ));
}
export function PhoneBookings({
  phone,
  minimum,
}: {
  phone?: string;
  minimum: number;
}) {
  return (
    <div className="same-day">
      <span>
        {minimum > 1 && (
          <strong className="block">{smallPartyNote(minimum)}</strong>
        )}
        {phoneOnly}
      </span>
      <CallButton phone={phone} />
    </div>
  );
}
function RequiredHint() {
  return (
    <p className="required-hint">
      <b aria-hidden="true">*</b> Задължително поле
    </p>
  );
}

function TrackForm({ show }: { show: (r: Row) => void }) {
  const [legacy, setLegacy] = useState(false);
  const [code, setCode] = useState("");
  const [phone, setPhone] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const { run, busy, notice, set: message } = useTask();
  const digits = code.replace(/\s/g, "");
  const invalidCode = legacy
    ? !/^[a-f0-9]{48}$/.test(digits)
    : !bookingLookupCode(code);
  const problem = legacy ? undefined : phoneIssue(phone.trim());
  return (
    <form
      className="track-form"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        setSubmitted(true);
        if (invalidCode || problem) {
          e.currentTarget
            .querySelector<HTMLInputElement>(
              invalidCode ? "#personal-code" : "#lookup-phone",
            )
            ?.focus();
          return;
        }
        run(async () => {
          const record = legacy
            ? await api("track", { secret: digits })
            : await api("lookup", { personalCode: digits, phone });
          if (record.secret)
            history.replaceState(
              history.state,
              "",
              sitePath("/track#" + record.secret),
            );
          show(record);
        });
      }}
    >
      <h2>Проследяване</h2>
      <RequiredHint />
      <label htmlFor="personal-code">
        {legacy ? "Стар личен код" : "Код на резервацията"}
        <input
          id="personal-code"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          value={code}
          placeholder={legacy ? "" : "DK-0001"}
          required
          aria-invalid={submitted && invalidCode}
          aria-describedby={
            submitted && invalidCode ? "lookup-code-error" : undefined
          }
          onChange={(e) => {
            setCode(e.target.value);
            message("");
          }}
        />
      </label>
      {submitted && invalidCode && (
        <p id="lookup-code-error" className="field-issue" role="alert">
          {legacy
            ? "Поставете целия стар код."
            : "Въведете код като DK-0001 или стар шестцифрен код."}
        </p>
      )}
      {!legacy && (
        <>
          <small>
            Може да въведете само цифрите, например 0001. Приемаме и старите
            шестцифрени кодове.
          </small>
          <label htmlFor="lookup-phone">
            Телефон от резервацията
            <input
              id="lookup-phone"
              required
              autoComplete="tel"
              type="tel"
              value={phone}
              aria-invalid={submitted && !!problem}
              aria-describedby={
                submitted && problem ? "lookup-phone-error" : undefined
              }
              onChange={(e) => {
                setPhone(e.target.value);
                message("");
              }}
            />
          </label>
          {submitted && problem && (
            <p className="field-issue" id="lookup-phone-error" role="alert">
              {problem}
            </p>
          )}
        </>
      )}
      {notice}
      <button className="btn" disabled={busy}>
        Провери
      </button>
      <button
        type="button"
        disabled={busy}
        className="more"
        onClick={() => {
          setLegacy(!legacy);
          setSubmitted(false);
          setCode("");
          message("");
        }}
      >
        {legacy ? "Към кода на резервацията" : "Имам стар дълъг код"}
      </button>
    </form>
  );
}
export function Birthday({
  rows,
  track,
  reception,
  original,
  staffParties,
  onDirty,
}: {
  rows: Rows;
  track: boolean;
  reception?: (code: string) => void;
  original?: Row;
  staffParties?: Rows;
  onDirty?: () => void;
}) {
  const byPhone = !!reception;
  const [today, setToday] = useState(() => day());
  const min = byPhone ? today : tomorrow(today);
  const site = rows.find((x) => x.kind === "site");
  const phone = site?.phone;
  const onlineMin = site?.minKids ?? DEFAULT_MIN_KIDS;

  const list = (k: string) => rows.filter((r) => r.kind === k && !r.sold);
  const [data, set] = useState<any>({
      date: min,
      duration: 2,
      kids: onlineMin,
      adults: 1,
      cart: {},
      ...(original
        ? {
            date: original.date,
            time: original.time,
            kids: original.kids,
            adults: original.adults,
            duration: original.duration,
            cart: original.cart || {},
            name: original.name,
            email: original.email || "",
            phone: original.phone,
            note: original.note,
            editId: original.id,
            revision: original.revision,
          }
        : {}),
    }),
    [step, next] = useState(0),
    [response, update] = useState<any>(),
    [record, show] = useState<Row>(),
    [search, lookup] = useState(track);
  const { run, busy, notice, set: message } = useTask();
  const draft = useDraft(
    !byPhone && !track && !record && !data.secret,
    data,
    step,
    rows,
    onlineMin,
  );
  const edit = (o: object) => {
    onDirty?.();
    set({ ...data, ...o });
  };
  const [browsing, browse] = useState("");
  const displayedMonth =
    browsing >= min.slice(0, 7) ? browsing : data.date.slice(0, 7);
  const minimum = byPhone ? 1 : (response?.minimum ?? onlineMin);
  const guests = Number(data.kids) + Number(data.adults);
  const smallParty =
    !byPhone &&
    Number.isInteger(Number(data.kids)) &&
    data.kids >= 1 &&
    data.kids < minimum;
  const guestError = smallParty
    ? `За ${childCount(Number(data.kids))} можете да резервирате по телефона. Не е нужно да каните още деца.`
    : !Number.isInteger(Number(data.kids)) || data.kids < minimum
      ? `Въведете поне ${childCount(minimum)}.`
      : !Number.isInteger(Number(data.adults)) || data.adults < 1
        ? "Нужен е поне един възрастен."
        : guests > 400 || data.kids > 200 || data.adults > 200
          ? "Проверете броя гости."
          : "";
  // Do not send contact details or repeat the quote when the time alone changes.
  const payload = JSON.stringify({
    byPhone,
    date: data.date,
    duration: data.duration,
    kids: data.kids,
    adults: data.adults,
    cart: data.cart,
    secret: data.secret,
    editId: data.editId,
    revision: data.revision,
  });
  const quote = response?.query === payload ? response : undefined;
  const heading = useRef<HTMLHeadingElement>(null);
  const previousStep = useRef(step);
  useEffect(() => {
    if (previousStep.current !== step && heading.current) {
      heading.current.focus({ preventScroll: true });
      if (heading.current.getBoundingClientRect().top < 74)
        heading.current.scrollIntoView({ block: "start" });
    }
    previousStep.current = step;
  }, [step]);
  useEffect(() => {
    const refresh = () => setToday(day());
    const timer = setInterval(refresh, 15000);
    window.addEventListener("focus", refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, []);
  useEffect(() => {
    if (data.date < min && !search && !record) {
      next(0);
      set((d: any) => ({ ...d, date: min, time: "" }));
    }
  }, [min, data.date, search, record]);
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const date = params.get("date") || "";
    const duration = Number(params.get("duration"));
    const fromHome =
      !track &&
      !byPhone &&
      /^\d{4}-\d{2}-\d{2}$/.test(date) &&
      date >= tomorrow() &&
      [2, 3, 4, 5].includes(duration) &&
      Number.isFinite(Date.parse(date)) &&
      new Date(date).toISOString().slice(0, 10) === date;
    set((d: any) => ({
      ...d,
      ...(fromHome ? { date, duration } : {}),
      request: crypto.randomUUID(),
    }));
    if (fromHome) next(1);
    if (track && location.hash)
      api("track", { secret: location.hash.slice(1) })
        .then(show)
        .catch((e) => message(e.message));
  }, [track, message, byPhone]);
  useEffect(() => {
    if (search || record || data.date < min || guestError) return;
    let live = true;
    const timer = setTimeout(
      () =>
        api("slots", JSON.parse(payload))
          .then((r) => {
            if (live) {
              message("");
              update({ ...r, query: payload });
            }
          })
          .catch((e) => {
            if (live) message(e.message);
          }),
      0,
    );
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [payload, search, record, message, min, data.date, guestError]);
  useEffect(() => {
    if (step !== 1 || search || record || guestError || data.date < min) return;
    let live = true;
    const refresh = async () => {
      if (document.hidden) return;
      try {
        const result = await api("slots", JSON.parse(payload));
        if (live) {
          update({ ...result, query: payload });
          message("");
        }
      } catch (e) {
        if (live) {
          update(null);
          message(e instanceof Error ? e.message : "Проверете връзката.");
        }
      }
    };
    const timer = setInterval(refresh, 30000);
    window.addEventListener("focus", refresh);
    return () => {
      live = false;
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, [step, search, record, guestError, data.date, min, payload, message]);
  const [calendar, setCalendar] = useState<{
    key: string;
    dates: Record<string, string>;
  }>();
  const monthQuery = JSON.stringify({
    date: displayedMonth + "-01",
    duration: 2,
    kids: minimum,
    adults: 1,
    byPhone,
    secret: data.secret,
    editId: data.editId,
    revision: data.revision,
  });
  useEffect(() => {
    if (step !== 0 || record || search) return;
    let active = true;
    async function refresh() {
      if (document.hidden) return;
      try {
        const { dates } = await api("month", JSON.parse(monthQuery));
        if (active) setCalendar({ key: monthQuery, dates });
      } catch {
        if (active) setCalendar(undefined);
      }
    }
    void refresh();
    const timer = setInterval(refresh, 45000);
    window.addEventListener("focus", refresh);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, [monthQuery, step, record, search]);
  const dates = calendar?.key === monthQuery ? calendar.dates : undefined;
  const invite = data.invitation;
  const [touched, markTouched] = useState<Record<string, boolean>>({});
  const touch = (id: string) =>
    markTouched((previous) => ({ ...previous, [id]: true }));
  const contacts = contactErrors(data, byPhone);
  const similar =
    staffParties && data.phone
      ? otherParties(
          duplicateIndex(staffParties),
          data.date,
          data.phone,
          original?.id,
        )
      : [];
  const invitation = invitationErrors(invite);
  function blockInvalid(
    prefix: string,
    issues: Partial<Record<string, string>>,
  ) {
    const keys = Object.keys(issues);
    if (!keys.length) return false;
    markTouched((previous) => ({
      ...previous,
      ...Object.fromEntries(keys.map((key) => [prefix + key, true])),
    }));
    const field = document.getElementById(prefix + keys[0]);
    field?.focus({ preventScroll: true });
    field?.scrollIntoView({ block: "center" });
    return true;
  }
  const trackedSecret = record?.secret;
  const trackedStatus = record?.status;
  useEffect(() => {
    if (!trackedSecret || !["Нова", "Потвърдена"].includes(trackedStatus))
      return;
    let active = true;
    async function refresh() {
      if (document.hidden) return;
      try {
        const result = await api("track", { secret: trackedSecret });
        if (active)
          show((current) =>
            current?.status === trackedStatus &&
            current?.secret === trackedSecret
              ? result
              : current,
          );
      } catch {
        if (active) message("Статусът не се обнови. Проверете връзката си.");
      }
    }
    const timer = setInterval(refresh, 45000);
    window.addEventListener("focus", refresh);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, [trackedSecret, trackedStatus, message]);
  useEffect(() => {
    if (trackedSecret) document.querySelector<HTMLElement>(".receipt")?.focus();
  }, [trackedSecret]);
  const steps = [
    "Дата",
    "Избери час",
    "Брой гости",
    "Детско меню",
    "Контакти",
    "Преглед",
  ];
  if (record?.limited)
    return (
      <div className="panel receipt">
        <h2>Резервация · {record.status}</h2>
        <PrivateLink code={record.personalCode} />
        <p>
          За подробности, промени и покана отворете личния линк, който получихте
          при изпращането на заявката.
        </p>
        <div className="chips">
          <button className="chip" onClick={() => show(undefined)}>
            Друга проверка
          </button>
          <CallButton phone={phone} />
        </div>
      </div>
    );
  if (record) {
    const active = ["Нова", "Потвърдена"].includes(record.status);
    const editable =
      active && !record.paid && !record.checkout && record.deadline > now();
    return (
      <div className="panel receipt" tabIndex={-1}>
        <div className="visit-kicker">
          <CakeSlice /> Рожден ден
        </div>
        <h2>Резервация · {record.status}</h2>
        <p>
          {record.status === "Нова"
            ? "Получихме заявката ви. Очаквайте потвърждение от екипа. Запазете кода и личния линк."
            : record.status === "Потвърдена"
              ? "Очакваме ви за празника!"
              : record.status === absentStatus
                ? "Посещението е отбелязано като неявяване."
                : record.status === "Отказана"
                  ? "Резервацията е отменена."
                  : "Благодарим за посещението!"}
        </p>
        <PrivateLink secret={record.secret} code={record.personalCode} />
        {record.status === "Нова" && record.invitation && (
          <p>Поканата ще се появи тук след потвърждение.</p>
        )}
        <h3>
          {record.date.split("-").reverse().join(".")} · {record.time} ·{" "}
          {money(record.total)}
        </h3>
        <p>
          {record.kids} деца и {record.adults} възрастни · {record.duration} ч.
        </p>
        {record.paid > 0 && active && (
          <p>
            Получено капаро · {money(record.paid)} · Остават{" "}
            {money(record.total - record.paid)}. За промени се свържете с екипа.
          </p>
        )}
        {record.lines.map((l: Row) => (
          <p key={l.name}>
            {l.name} × {l.qty}
          </p>
        ))}
        {record.invitation && record.status === "Потвърдена" && (
          <BirthdayInvitation record={record} site={site} />
        )}
        {editable ? (
          <p>Промени до {record.deadline.replace("T", " ")}</p>
        ) : (
          active && (
            <div className="same-day">
              За промени се свържете с нас.
              <CallButton phone={phone} />
            </div>
          )
        )}
        <div className="chips">
          {editable && (
            <>
              <button
                onClick={() => {
                  set({
                    ...record,
                    code: undefined,
                    request: crypto.randomUUID(),
                  });
                  browse("");
                  message("");
                  show(undefined);
                  lookup(false);
                  next(0);
                }}
              >
                Промени
              </button>
              <button
                disabled={busy}
                onClick={async () =>
                  (await decide(
                    "След отказ часът ще бъде освободен за други гости.",
                    "Да, откажи",
                    "Отказ на резервация",
                  )) &&
                  run(async () =>
                    show(await api("cancel", { secret: record.secret })),
                  )
                }
              >
                Откажи
              </button>
            </>
          )}
        </div>
        {notice}
        <Link className="more" href="/birthday">
          Нова заявка
        </Link>
      </div>
    );
  }
  if (search)
    return (
      <>
        {notice}
        <TrackForm
          show={(r) => {
            message("");
            show(r);
          }}
        />
      </>
    );
  // Keep the capacity label in place while repricing changes to the group.
  const slot = response?.slots?.find((x: Row) => x.id === data.time);

  const valid = slot?.free && !guestError;
  const available = (n: number) =>
    n === 1 ? "Остава 1 място" : "Остават " + n + " места";
  const places = (n: number) => (n === 1 ? "1 място" : n + " места");
  const menuRequired = Number(data.kids) >= REQUIRED_MENU_FROM;
  const meals = list("item").filter((r) => r.kids);
  const menuCount = meals.reduce(
    (sum, r) => sum + Number(data.cart[r.id] || 0),
    0,
  );
  const menuMissing = menuRequired && menuCount < Number(data.kids);
  const input = (
    k: ContactField | "kids" | "adults",
    label: string,
    type = "text",
  ) => {
    const id = "contact-" + k;
    const issue = touched[id] ? contacts[k as ContactField] : undefined;
    return (
      <>
        <label htmlFor={id}>
          {label}
          <input
            id={id}
            type={type}
            required={
              k === "kids" ||
              k === "adults" ||
              k === "name" ||
              k === "phone" ||
              (k === "email" && !byPhone)
            }
            autoComplete={
              k === "phone"
                ? "tel"
                : k === "name" || k === "email"
                  ? k
                  : undefined
            }
            autoCapitalize={k === "email" ? "none" : undefined}
            min={type === "number" ? (k === "kids" ? minimum : 1) : undefined}
            max={type === "number" ? 200 : undefined}
            inputMode={type === "number" ? "numeric" : undefined}
            value={data[k] ?? ""}
            aria-invalid={!!issue}
            aria-describedby={issue ? id + "-error" : undefined}
            onBlur={(e) => {
              if (e.relatedTarget instanceof HTMLInputElement) touch(id);
            }}
            onChange={(e) => edit({ [k]: e.target.value })}
          />
        </label>
        {issue && (
          <p role="alert" id={id + "-error"} className="field-issue">
            {issue}
          </p>
        )}
      </>
    );
  };
  if (!byPhone && !track && !data.secret && site?.pauseBookings)
    return (
      <div className="panel">
        <h1>Рождени дни</h1>
        <p
          role="status"
          style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}
        >
          {site.pauseText || pauseNotice}
        </p>
        <div className="chips">
          <CallButton phone={phone} />
          <Link className="chip" href="/track">
            Проследи заявка
          </Link>
        </div>
      </div>
    );
  if (draft.saved && !byPhone && !track) {
    const pending = draft.saved;
    return (
      <>
        <h1>Запази рожден ден</h1>
        <div className="panel" role="region" aria-label="Започната резервация">
          <h2>Да продължим ли?</h2>
          <p>
            {[
              pending.date.split("-").reverse().join("."),
              pending.time,
              childCount(pending.kids),
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <p>
            Пазим избора за 24 часа на това устройство без лични данни. Часът
            още не е запазен.
          </p>
          <div className="chips">
            <button
              className="btn"
              onClick={() => {
                const value = draft.restore();
                if (value) {
                  set(value.data);
                  next(value.step);
                }
              }}
            >
              Продължи резервацията
            </button>
            <button
              className="chip"
              onClick={() => {
                draft.dismiss();
                next(0);
              }}
            >
              Започни отначало
            </button>
          </div>
        </div>
      </>
    );
  }
  return (
    <>
      <div className="line">
        {byPhone ? (
          <h3>
            {original
              ? "Промяна · " + (original.bookingCode || original.name)
              : "Резервация по телефона"}
          </h3>
        ) : (
          <h1>Запази рожден ден</h1>
        )}
        {!byPhone && (
          <Link className="more" href="/track">
            Проследи заявка <ArrowRight size={19} />
          </Link>
        )}
      </div>
      <ol className="booking-path" aria-label="Стъпки на резервацията">
        {["Дата", "Час", "Гости", "Меню", "Данни", "Преглед"].map((item, i) => (
          <li key={item} aria-current={i === step ? "step" : undefined}>
            <button
              type="button"
              disabled={i >= step || busy}
              onClick={() => next(i)}
            >
              <span>{i + 1}</span>
              {item}
            </button>
          </li>
        ))}
      </ol>
      {!byPhone && (
        <div className="mobile-total" aria-live="polite">
          <span>
            {step < 5 ? "До момента" : "Общо"} ·{" "}
            {childCount(Number(data.kids) || 0)}
          </span>
          <b>{quote && !guestError ? money(quote.total) : "—"}</b>
        </div>
      )}
      <div className="grid2 booking-layout">
        <div
          className={
            step === 1
              ? "panel time-panel"
              : step === 3
                ? "panel meals-panel"
                : "panel"
          }
        >
          <small className="sr-only">
            Стъпка {step + 1} от {steps.length}
          </small>
          <h2 tabIndex={-1} ref={heading} className="party-step">
            {steps[step]}
            {(step === 0 || (step === 3 && menuRequired)) && (
              <span className="required-star" aria-hidden="true">
                {" "}
                *
              </span>
            )}
          </h2>
          {(step === 2 || (step === 4 && !original)) && <RequiredHint />}
          {step === 0 ? (
            <>
              {!byPhone && (
                <>
                  <p>
                    Онлайн резервации от {childCount(minimum)} · 2 до 5 часа.
                  </p>
                  <PhoneBookings phone={phone} minimum={minimum} />
                </>
              )}
              <Calendar
                dates={dates}
                key={min}
                min={min}
                value={data.date}
                month={displayedMonth}
                browse={browse}
                choose={(date) => {
                  browse("");
                  draft.markDate();
                  edit({ date });
                }}
              />
            </>
          ) : step === 1 ? (
            <>
              <button
                type="button"
                className="chosen-date"
                onClick={() => next(0)}
              >
                <CalendarDays size={19} />
                <time dateTime={data.date}>
                  {new Date(data.date + "T12:00:00Z").toLocaleDateString(
                    "bg-BG",
                    {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                      timeZone: "Europe/Sofia",
                    },
                  )}
                </time>
                <span>Смени датата</span>
              </button>
              <div className="time-label" id="duration-label">
                Продължителност{" "}
                <b className="required-star" aria-hidden="true">
                  *
                </b>
              </div>
              <div
                className="durations"
                role="group"
                aria-labelledby="duration-label"
              >
                {[2, 3, 4, 5].map((duration) => (
                  <button
                    key={duration}
                    aria-pressed={data.duration === duration}
                    onClick={() =>
                      data.duration !== duration && edit({ duration })
                    }
                  >
                    {duration} ч.
                  </button>
                ))}
              </div>
              <div className="time-label" id="start-label">
                <b>
                  Начален час{" "}
                  <b className="required-star" aria-hidden="true">
                    *
                  </b>
                </b>
                {quote?.slots.some((x: Row) => !x.free) && (
                  <span>Недостъпни</span>
                )}
              </div>
              {guestError && <p className="notice">{guestError}</p>}
              <div
                className="party-slots"
                role="group"
                aria-labelledby="start-label"
                aria-busy={!quote && !notice && !guestError}
              >
                {!quote &&
                  !guestError &&
                  !notice &&
                  response?.slots.map((x: Row) => (
                    <span key={x.id} aria-hidden="true">
                      {x.id}
                    </span>
                  ))}
                {!guestError &&
                  quote?.slots.map((x: Row) => (
                    <button
                      type="button"
                      disabled={!x.free}
                      aria-pressed={data.time === x.id && x.free}
                      aria-label={
                        x.id +
                        " до " +
                        x.endTime +
                        (x.free
                          ? ""
                          : x.availableSeats
                            ? " · Недостатъчно места"
                            : " · Заето")
                      }
                      data-time={x.id}
                      key={x.id}
                      onClick={() => edit({ time: x.id })}
                    >
                      {x.id}
                    </button>
                  ))}
              </div>
              {!guestError && (
                <div className="time-result" role="status" aria-live="polite">
                  {quote && slot?.free ? (
                    <>
                      <Clock3 size={21} />
                      <div>
                        <strong>
                          {slot.id}–{slot.endTime}
                        </strong>
                        <span>
                          {available(slot.availableSeats)} общо за деца и
                          възрастни.
                        </span>
                      </div>
                    </>
                  ) : !quote ? (
                    notice ? (
                      "Не успяхме да проверим часовете."
                    ) : (
                      "Проверяваме часовете…"
                    )
                  ) : !quote.slots.length ? (
                    "Няма работни часове за този ден."
                  ) : !quote.slots.some((x: Row) => x.free) ? (
                    "Няма свободен час за тази група. Изберете друга продължителност или дата."
                  ) : data.time ? (
                    `За ${data.time} няма свободен интервал от ${data.duration} часа. Изберете друг час или продължителност.`
                  ) : (
                    <>
                      <Clock3 size={20} /> Изберете начален час, за да видите
                      края на празника и свободните места.
                    </>
                  )}
                </div>
              )}
              {(data.kids > minimum || data.adults > 1 || guestError) && (
                <button className="chip mt-3" onClick={() => next(2)}>
                  Промени броя гости
                </button>
              )}
            </>
          ) : step === 2 ? (
            <>
              {slot && (
                <p className="capacity-note">
                  {slot.id}–{slot.endTime} · {available(slot.availableSeats)}{" "}
                  общо за деца и възрастни
                </p>
              )}
              {input("kids", "Брой деца", "number")}
              <p>
                {byPhone ? "По телефона" : "Онлайн"} от {childCount(minimum)} ·{" "}
                {money(site?.partyPrice ?? PLAY_PRICE)} на дете
              </p>
              {smallParty && (
                <div className="same-day" role="alert">
                  <span>{guestError}</span>
                  <CallButton phone={phone} />
                </div>
              )}
              {input("adults", "Брой възрастни", "number")}
              <p>Храната и напитките за възрастни се поръчват на място.</p>
              {!byPhone && (
                <InvitationFields
                  value={invite}
                  touch={(key: InvitationField) => touch("invite-" + key)}
                  issues={{
                    name: touched["invite-name"] ? invitation.name : undefined,
                    age: touched["invite-age"] ? invitation.age : undefined,
                  }}
                  change={(invitation) => {
                    if (!invitation)
                      markTouched((prev) => ({
                        ...prev,
                        "invite-name": false,
                        "invite-age": false,
                      }));
                    edit({ invitation });
                  }}
                />
              )}
              {guestError && !smallParty && (
                <p className="notice" role="alert">
                  {guestError}
                </p>
              )}
              {!guestError && !data.time && (
                <button className="chip" onClick={() => next(1)}>
                  Избери час
                </button>
              )}
            </>
          ) : step === 3 ? (
            <PartyMeals
              items={meals}
              count={menuCount}
              kids={Number(data.kids)}
              cart={data.cart}
              change={(cart) => edit({ cart })}
            />
          ) : step === 4 && original ? (
            <>
              <p>
                {original.name} · {original.phone}
              </p>
              <p>
                Данните за контакт и поканата се запазват. Уведомете гостите при
                промяна на часа или датата.
              </p>
            </>
          ) : step === 4 ? (
            <>
              {input("name", "Име на възрастен")}
              {input("email", byPhone ? "Имейл (по избор)" : "Имейл", "email")}
              {input("phone", "Телефон", "tel")}
              {input("note", "Бележка (по избор)")}
              <p>
                Ако желаете външен аниматор, можете да го организирате сами. За
                украса уточнете предварително с нас.
              </p>
              {site?.mailEnabled ? (
                <label>
                  <input
                    type="checkbox"
                    checked={!!data.reminder}
                    onChange={(e) => edit({ reminder: e.target.checked })}
                  />
                  Искам напомняне по имейл ден преди празника
                </label>
              ) : (
                !byPhone && (
                  <p>
                    След изпращане запазете личния линк. Проследяването е
                    достъпно на сайта без имейл.
                  </p>
                )
              )}
            </>
          ) : (
            <>
              <p>
                {data.name} · {data.email} · {data.phone}
              </p>
              <p>{data.note}</p>
              {data.secret && (
                <p>
                  Променената заявка ще изисква ново потвърждение. Ако вече сте
                  изпратили покана, уведомете гостите за промените.
                </p>
              )}
              {invite && (
                <p>
                  Покана за {invite.name} · {invite.age} г.
                </p>
              )}
              <p>
                {data.date.split("-").reverse().join(".")} · {data.time}–
                {slot?.endTime} ч. · {guests} гости
              </p>
              {quote && <h3>Общо {money(quote.total)}</h3>}
              {original ? (
                <p>
                  Статусът остава „{original.status}“.{" "}
                  {original.paid > 0 &&
                    quote &&
                    "Капаро " +
                      money(original.paid) +
                      " · остатък " +
                      money(quote.total - original.paid)}
                </p>
              ) : (
                <p>
                  Заявката подлежи на потвърждение. Промени и отказ до{" "}
                  {quote?.notice} часа предварително.
                </p>
              )}
              <Link href="/legal/l3" target="_blank">
                Условия за резервации ↗
              </Link>
            </>
          )}
          {step >= 4 && similar.length > 0 && (
            <div className="duplicate-note" role="status">
              Възможна повторна резервация. Същият телефон и дата вече са
              записани за {similar.map((x) => x.time + " ч.").join(", ")}.
            </div>
          )}
          {notice}
          {step > 1 && data.time && quote && !valid && !guestError && (
            <button className="notice" onClick={() => next(1)}>
              {slot && slot.availableSeats > 0
                ? `За ${guests} гости са налични само ${places(slot.availableSeats)}.`
                : "Часът е зает."}{" "}
              Смени часа
            </button>
          )}
          <div className="flex flex-wrap gap-3 mt-6">
            {step > 0 && (
              <button className="chip" onClick={() => next(step - 1)}>
                Назад
              </button>
            )}
            <button
              disabled={
                busy ||
                data.date < min ||
                (step === 0 &&
                  (!data.date.startsWith(displayedMonth) ||
                    ["full", "closed"].includes(dates?.[data.date] || ""))) ||
                (step === 3 && menuMissing) ||
                (step > 0 && (!quote || !valid))
              }
              className="btn yellow"
              onClick={() => {
                if (step === 2 && blockInvalid("invite-", invitation)) return;
                if (step === 4 && blockInvalid("contact-", contacts)) return;
                if (step === 4)
                  edit({
                    name: data.name.trim(),
                    email: (data.email || "").trim(),
                    phone: data.phone.trim(),
                  });
                if (data.date < (byPhone ? day() : tomorrow())) {
                  setToday(day());
                  return;
                }
                if ((step === 3 || step === steps.length - 1) && menuMissing) {
                  next(3);
                  return message("Изберете детско меню за всяко дете.");
                }
                if (step < steps.length - 1) next(step + 1);
                else
                  run(async () => {
                    if (
                      byPhone &&
                      !(await decide(
                        similar.length
                          ? "Вече има резервация със същия телефон за този ден. Да запазим ли и тази?"
                          : original
                            ? "Запазване на промените по рождения ден?"
                            : "Записване на телефонната резервация?",
                      ))
                    )
                      return;
                    const r = await api("book", {
                      ...data,
                      byPhone,
                      total: quote.total,
                    });
                    if (reception) {
                      reception(r.personalCode);
                      return;
                    }
                    if (!data.secret) clearDraft(data.request);
                    show(r);
                    history.replaceState(
                      null,
                      "",
                      sitePath("/track#" + r.secret),
                    );
                  });
              }}
            >
              {step === steps.length - 1
                ? byPhone
                  ? original
                    ? "Запази промените"
                    : "Запиши резервация"
                  : "Изпрати заявка"
                : "Продължи"}
            </button>
          </div>
        </div>
        {step === 1 ? (
          <div className="panel party-summary time-summary">
            <img
              src={imagePath(
                list("gallery").find((x) => x.id === "party")?.image ||
                  "/party.webp",
              )}
              alt=""
            />
            <h3>
              <CakeSlice /> Вашият празник
            </h3>
            <p>
              <CalendarDays size={18} />
              {data.date.split("-").reverse().join(".")}
            </p>
            <p>
              <Clock3 size={18} />
              {quote && slot?.free ? slot.id + "–" + slot.endTime + " · " : ""}
              {data.duration} часа
            </p>
            <div className="line">
              <span>Игра на дете</span>
              <strong>{money(site?.partyPrice ?? PLAY_PRICE)}</strong>
            </div>
            <p>
              На следващата стъпка посочете броя на децата и възрастните. Ще
              проверим местата за цялата група.
            </p>
          </div>
        ) : (
          <div>
            <div className="panel party-summary">
              <h3>
                <CakeSlice />
                Вашият празник
              </h3>
              <p>
                <CalendarDays size={18} />
                {data.date.split("-").reverse().join(".")}
                {data.time
                  ? " · " + data.time + (slot ? "–" + slot.endTime : "")
                  : ""}{" "}
                · {data.duration} ч.
              </p>
              <p>
                <UsersRound size={18} />
                {data.kids} {Number(data.kids) === 1 ? "дете" : "деца"} ·{" "}
                {data.adults}{" "}
                {Number(data.adults) === 1 ? "възрастен" : "възрастни"}
              </p>
              {!byPhone && step > 0 && (
                <p>
                  Онлайн резервации от {childCount(minimum)}.{" "}
                  {smallPartyNote(minimum)}
                </p>
              )}
              {slot && step > 2 && !guestError && (
                <p className="capacity-note" aria-live="polite">
                  Вашата група · {guests} гости
                </p>
              )}
              {!guestError &&
                quote?.lines.map((l: Row, i: number) => (
                  <div className="line" key={i}>
                    {l.name} × {l.qty}
                    <b>{money(l.sum)}</b>
                  </div>
                ))}
              <h2>Общо {quote && !guestError ? money(quote.total) : "—"}</h2>
              <p>
                Масите са в общата зала за родители и празненства. Консумацията
                на възрастните се поръчва и заплаща на място и не е включена в
                сумата.
              </p>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
export function Food({ rows }: { rows: Rows }) {
  const [cat, pick] = useState(""),
    [table, set] = useState<any>(),
    [cart, change] = useState<Record<string, number>>({});
  const { run, busy, notice, set: msg } = useTask();
  useEffect(() => {
    const token = location.hash.slice(1);
    if (token)
      api("table", { token })
        .then((t) => set({ ...t, token, request: crypto.randomUUID() }))
        .catch((e) => msg(e.message));
  }, [msg]);
  const items = rows.filter((x) => x.kind === "item"),
    total = +items
      .reduce((sum, x) => sum + (cart[x.id] || 0) * x.price, 0)
      .toFixed(2);
  return (
    <>
      <h1>Меню {table && "· " + table.name}</h1>
      {!table && (
        <p className="intro">{rows.find((x) => x.kind === "site")?.food}</p>
      )}
      <div className="chips">
        {[
          { id: "", name: "Всички" },
          ...rows.filter(
            (x) =>
              x.kind === "category" &&
              items.some((item) => item.category === x.id),
          ),
        ].map((r) => (
          <button
            aria-pressed={cat === r.id}
            className={cat === r.id ? "on" : ""}
            key={r.id}
            onClick={() => pick(r.id)}
          >
            {r.name}
          </button>
        ))}
      </div>
      {notice}
      <div className="cards">
        {items
          .filter((x) => !cat || x.category === cat)
          .map((x) => (
            <div className="panel" key={x.id}>
              {x.image && (
                <img
                  className="w-full aspect-[5/3] object-cover"
                  loading="lazy"
                  src={imagePath(x.image)}
                  alt={x.name}
                />
              )}
              <h3>{x.name}</h3>
              <p>
                {x.text} · {x.size}
              </p>
              <small>Алергени · {x.allergy}</small>
              {x.sold ? (
                "Изчерпан"
              ) : table ? (
                <Pick
                  items={[x]}
                  cart={cart}
                  change={(c) => change(c as Record<string, number>)}
                />
              ) : (
                <strong>{money(x.price)}</strong>
              )}
            </div>
          ))}
      </div>
      {table && (
        <div className="panel sticky bottom-1">
          {Object.entries(cart)
            .filter(([, n]) => n)
            .map(([id, n]) => (
              <span key={id}>
                {items.find((x) => x.id === id)?.name} × {n} ·{" "}
              </span>
            ))}
          <label>
            ПИН от сервитьора
            <input
              required
              inputMode="numeric"
              maxLength={6}
              onChange={(e) => set({ ...table, pin: e.target.value })}
            />
          </label>
          <button
            className="btn"
            disabled={!total || busy || !table.pin}
            onClick={async () =>
              (await decide("Изпращане на поръчката?")) &&
              run(async () => {
                const r = await api("order", {
                  ...table,
                  cart: Object.fromEntries(
                    Object.entries(cart).filter(([, n]) => n),
                  ),
                  total,
                });
                change({});
                set({ ...table, request: crypto.randomUUID() });
                return r;
              })
            }
          >
            Поръчай · {money(total)}
          </button>
          {notice}
        </div>
      )}
    </>
  );
}
export function Events({ rows, compact }: { rows: Rows; compact?: boolean }) {
  const [month, set] = useState(""),
    { run, busy, notice } = useTask();
  const events = rows
    .filter(
      (x) => x.kind === "event" && x.date >= day() && x.date.startsWith(month),
    )
    .sort((a, b) => a.date.localeCompare(b.date));
  return (
    <>
      {!compact && (
        <label>
          Месец
          <input
            type="month"
            value={month}
            onChange={(e) => set(e.target.value)}
          />
        </label>
      )}
      {!events.length && (
        <div className="events-empty">
          <Sunshine />
          <div>
            <h2>
              {month
                ? "Няма обявени събития за месеца"
                : "Все още няма обявени събития"}
            </h2>
            {month ? (
              <button className="more" onClick={() => set("")}>
                Виж всички месеци <ArrowRight size={18} />
              </button>
            ) : (
              <Link className="more" href="/zones">
                Разгледайте зоните за свободна игра <ArrowRight size={18} />
              </Link>
            )}
          </div>
        </div>
      )}
      <div className="cards">
        {events.map((x) => (
          <div className="panel" key={x.id}>
            {x.image && <img src={imagePath(x.image)} alt="" />}
            <h3>{x.name}</h3>
            <p>
              {x.date} · {x.time} · {money(x.price)}
            </p>
            {x.text}
            {compact ? (
              <Link className="more" href="/events">
                Записване →
              </Link>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const email = new FormData(e.currentTarget).get("email");
                  run(() => api("signup", { email, id: x.id }));
                }}
              >
                <label>
                  Имейл
                  <input name="email" type="email" required />
                </label>
                <button disabled={busy} className="btn">
                  Запиши ме
                </button>
                {notice}
              </form>
            )}
          </div>
        ))}
      </div>
    </>
  );
}
const recoveryKey = "detski.recovery";
export function StaffLogin() {
  const router = useRouter();
  const [p, set] = useState<any>(),
    [reset, setReset] = useState<{ code: string; verifier: string }>(),
    [forgot, requestReset] = useState(false),
    { run, notice, busy, set: msg } = useTask();
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const code = params.get("code");
    if (code || params.has("error") || location.hash.includes("error=")) {
      history.replaceState(history.state, "", location.pathname);
      try {
        const saved = JSON.parse(localStorage.getItem(recoveryKey) || "null");
        if (!code || !saved?.verifier || saved.expires < Date.now()) {
          localStorage.removeItem(recoveryKey);
          throw Error();
        }
        setReset({ code, verifier: saved.verifier });
      } catch {
        msg(
          "Линкът е изтекъл или е от друг браузър. Поискайте нов линк и го отворете в същия браузър.",
        );
      }
    }
    api("profile")
      .then(set)
      .catch((e) => msg(e.message));
  }, [msg]);
  if (!p) return notice || <p>Зареждане…</p>;
  const u = p.current;
  if (reset || forgot)
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const data = Object.fromEntries(new FormData(e.currentTarget));
          run(async () => {
            if (reset) {
              if (data.password !== data.repeat)
                throw Error("Паролите не съвпадат.");
              const result = await api("recover", {
                ...reset,
                password: data.password,
              });
              localStorage.removeItem(recoveryKey);
              sessionStorage.removeItem("detski.session");
              setReset(undefined);
              requestReset(false);
              set({});
              return result;
            }
            const result = await api("forgot", { email: data.email });
            localStorage.setItem(
              recoveryKey,
              JSON.stringify({
                verifier: result.verifier,
                expires: Date.now() + 3600000,
              }),
            );
            return {
              message:
                "Ако има профил с този имейл, проверете пощата си и отворете най-новия линк в същия браузър.",
            };
          });
        }}
      >
        <h2>{reset ? "Нова парола" : "Забравена парола"}</h2>
        <p>
          Профилът е общ с Nesti. Промяната на паролата важи и за двете услуги.
        </p>
        {reset ? (
          <>
            <label>
              Нова парола · поне 10 знака
              <input
                type="password"
                minLength={10}
                maxLength={128}
                autoComplete="new-password"
                name="password"
                required
              />
            </label>
            <label>
              Повторете паролата
              <input
                type="password"
                autoComplete="new-password"
                name="repeat"
                required
              />
            </label>
          </>
        ) : (
          <label>
            Служебен имейл
            <input type="email" name="email" autoComplete="email" required />
          </label>
        )}
        <div className="chips">
          <button disabled={busy}>
            {reset ? "Запази паролата" : "Поискай линк"}
          </button>
          <button
            type="button"
            onClick={() => {
              requestReset(false);
              setReset(undefined);
              msg("");
            }}
          >
            Назад
          </button>
        </div>
        {notice}
      </form>
    );
  if (!u?.role)
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const data = Object.fromEntries(new FormData(e.currentTarget));
          run(async () => {
            const r = await api("login", data);
            router.push("/admin");
            return r;
          });
        }}
      >
        <h2>Служебен вход</h2>
        <label>
          Имейл
          <input type="email" required name="email" />
        </label>
        <label>
          Парола · поне 10 знака
          <input type="password" minLength={10} required name="password" />
        </label>
        <div className="chips">
          <button disabled={busy}>Вход</button>
        </div>
        <button
          type="button"
          className="more"
          onClick={() => {
            requestReset(true);
            msg("");
          }}
        >
          Забравена парола?
        </button>
        {notice}
      </form>
    );
  return (
    <Link className="btn" href="/admin">
      Към управлението
    </Link>
  );
}
