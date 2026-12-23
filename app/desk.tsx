import { useEffect, useRef, type ReactNode } from "react";
import {
  type LucideIcon,
  LayoutGrid,
  CalendarDays,
  CalendarCheck,
  CakeSlice,
  Clock3,
  UsersRound,
  ContactRound,
  Ticket,
  ShoppingBasket,
  ChefHat,
  Utensils,
  BookOpen,
  Tags,
  Boxes,
  Truck,
  CookingPot,
  ArrowRightLeft,
  ChartNoAxesCombined,
  TrendingUp,
  TrendingDown,
  UserRound,
  UserRoundCog,
  CalendarClock,
  Globe,
  Blocks,
  Tickets,
  PartyPopper,
  Images,
  CircleHelp,
  Scale,
  CalendarOff,
  SlidersHorizontal,
  History,
  ListChecks,
  X,
  Search,
  ArrowRight,
  Bell,
  ArrowUpRight,
  LogOut,
  Menu,
  ChevronRight,
  Plus,
} from "lucide-react";
import { Row, Rows, labels, stages, day, cost } from "../lib/model";
import { sitePath, imagePath } from "../lib/site-path";

const groups = [
  ["Всеки ден", "home", "active", "booking", "calendar", "order", "kitchen"],
  ["Посещения и карти", "visit", "card", "voucher"],
  ["Събития и участници", "birthday", "event", "signup"],
  ["Храни и напитки", "item", "category"],
  ["Маси", "table"],
  ["Склад и доставки", "stock", "movement", "recipe", "supplier"],
  ["Пари и отчети", "stats", "income", "expense"],
  ["Профили", "user", "staff", "shift"],
  [
    "Промени по сайта",
    "site",
    "zone",
    "rate",
    "gallery",
    "holiday",
    "faq",
    "legal",
  ],
  ["Настройки и история", "settings", "audit"],
];
const icons: Record<string, LucideIcon> = {
  home: LayoutGrid,
  calendar: CalendarDays,
  visit: Clock3,
  active: UsersRound,
  booking: CalendarCheck,
  birthday: CakeSlice,
  card: ContactRound,
  voucher: Ticket,
  user: UserRound,
  order: ShoppingBasket,
  kitchen: ChefHat,
  table: Utensils,
  item: BookOpen,
  category: Tags,
  stock: Boxes,
  movement: ArrowRightLeft,
  recipe: CookingPot,
  supplier: Truck,
  stats: ChartNoAxesCombined,
  income: TrendingUp,
  expense: TrendingDown,
  staff: UserRoundCog,
  shift: CalendarClock,
  site: Globe,
  zone: Blocks,
  rate: Tickets,
  event: PartyPopper,
  signup: ListChecks,
  gallery: Images,
  holiday: CalendarOff,
  faq: CircleHelp,
  legal: Scale,
  settings: SlidersHorizontal,
  audit: History,
};
export function Icon({ id, size = 19 }: { id: string; size?: number }) {
  const Symbol = icons[id] || LayoutGrid;
  return <Symbol size={size} aria-hidden />;
}
export const kind = (page: string) =>
  (
    ({
      active: "visit",
      birthday: "booking",
      calendar: "booking",
      kitchen: "order",
      voucher: "card",
    }) as Record<string, string>
  )[page] || page;
export const addLabels: Record<string, string> = {
  booking: "Нова резервация",
  visit: "Ново посещение",
  table: "Нова маса",
  event: "Създай събитие",
  stock: "Нова суровина",
  category: "Нова категория",
  item: "Нов продукт",
  movement: "Ново движение",
  staff: "Нов служител",
  shift: "Нова смяна",
  income: "Нов приход",
  expense: "Нов разход",
  card: "Нова карта",
  voucher: "Нов ваучер",
  recipe: "Нова рецепта",
  gallery: "Нова снимка",
  rate: "Нова тарифа",
  faq: "Нов въпрос",
  supplier: "Нов доставчик",
  zone: "Нова зона",
  holiday: "Добави дата",
  legal: "Нова страница",
};
export type Desk = {
  rows: Rows;
  pub: Rows;
  page: string;
  list: (key: string) => Rows;
  can: (key: string) => boolean;
  time: number;
  busy: boolean;
  open: (r: Row) => void;
  edit: (r: Row) => void;
  go: (p: string, filter?: string) => void;
  add: (id: string) => void;
  change: (action: string, params: object) => void;
};
export function displayDate(date: string, long = false) {
  if (!date) return "";
  const d = new Date(date.slice(0, 10) + "T12:00Z");
  return Number.isNaN(+d)
    ? date
    : d.toLocaleDateString(
        "bg-BG",
        long
          ? {
              weekday: "long",
              month: "long",
              day: "numeric",
              year: "numeric",
              timeZone: "UTC",
            }
          : { month: "short", day: "numeric", timeZone: "UTC" },
      );
}
export const isLive = (r: Row) => ["Нова", "Потвърдена"].includes(r.status);
export function stateOf(r: Row, time: number) {
  switch (r.kind) {
    case "booking":
      return r.noShow ? "Неявил се" : r.status;
    case "order":
      return stages[r.stage];
    case "visit":
      return r.end
        ? "Приключено"
        : r.tariff && cost(r, time).left <= 0
          ? "Изтекло"
          : "Активно";
    case "staff":
      return r.disabled ? "Неактивен" : "Активен";
    case "table":
      return r.active && r.until > time ? "Отворена" : "Затворена";
    case "stock":
      return r.date && r.date <= day()
        ? "Провери срока"
        : r.qty <= r.min
          ? "За доставка"
          : "Налично";
    case "card":
      return r.date < day() ? "Изтекла" : "Валидна";
    case "user":
      return r.deletion ? "За изтриване" : "";
    default:
      return r.hidden
        ? "Скрито"
        : r.sold
          ? "Изчерпан"
          : r.closed
            ? "Затворено"
            : "";
  }
}
export function Badge({ value }: { value: string }) {
  const tone = [
    "Отказана",
    "Неявил се",
    "За изтриване",
    "Изтекло",
    "Провери срока",
    "Изчерпан",
    "За доставка",
  ].includes(value)
    ? "red"
    : [
          "Потвърдена",
          "Активно",
          "Активен",
          "Готова",
          "Валидна",
          "Налично",
          "Отворена",
        ].includes(value)
      ? "green"
      : ["Нова", "Приготвя се"].includes(value)
        ? "gold"
        : ["Приета", "Сервирана"].includes(value)
          ? "blue"
          : "gray";
  return value ? <span className={"d-badge " + tone}>{value}</span> : null;
}
export function matches(r: Row, q: string) {
  return (
    !q ||
    Object.entries(r).some(
      ([k, v]) =>
        !["token", "secret", "request", "digest", "checkout"].includes(k) &&
        typeof v === "string" &&
        v.toLowerCase().includes(q.trim().toLowerCase()),
    )
  );
}
export function title(r: Row, rows: Rows) {
  const rel = rows.find(
    (x) => x.id === (r.item || r.staff || r.stock || r.event),
  )?.name;
  return [
    r.bookingCode,
    r.name ||
      r.tableName ||
      r.email ||
      rel ||
      r.action ||
      r.type ||
      r.date ||
      labels[r.kind],
  ]
    .filter(Boolean)
    .join(" · ");
}
export function Modal({
  heading,
  children,
  close,
  mode = "",
}: {
  heading: string;
  children: ReactNode;
  close: () => void;
  mode?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    el.querySelector<HTMLInputElement>("[data-focus]")?.focus();
    return () => el.close();
  }, []);
  return (
    <dialog
      className={"desk-dialog " + mode}
      ref={ref}
      aria-label={heading}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="desk-sheet">
        <div className="desk-line dialog-top">
          <h2>{heading}</h2>
          <button className="d-icon" aria-label="Затвори" onClick={close}>
            <X size={21} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function tasks(d: Desk) {
  const { list, can } = d;
  const todo: { page: string; text: string; count: number; filter: string }[] =
    [];
  function push(page: string, text: string, count: number, filter = "") {
    if (count && can(page)) todo.push({ page, text, count, filter });
  }
  push(
    "booking",
    "За потвърждение",
    list("booking").filter((x) => x.status === "Нова" && x.date >= day())
      .length,
    "Нова",
  );
  push(
    "active",
    "Изтекло време",
    list("visit").filter((x) => stateOf(x, d.time) === "Изтекло").length,
    "Изтекло",
  );
  push(
    can("order") ? "order" : "kitchen",
    "Нови поръчки",
    list("order").filter((x) => !x.stage).length,
    "Нова",
  );
  push(
    "stock",
    "Ниски наличности",
    list("stock").filter((x) => stateOf(x, d.time) === "За доставка").length,
    "За доставка",
  );
  push(
    "stock",
    "Проверка на срока",
    list("stock").filter((x) => stateOf(x, d.time) === "Провери срока").length,
    "Провери срока",
  );
  push(
    "user",
    "Заявки за изтриване",
    list("user").filter((x) => x.deletion).length,
    "За изтриване",
  );
  return todo;
}
export function Alerts({ desk }: { desk: Desk }) {
  const all = tasks(desk);
  return all.length ? (
    <>
      {all.map((x) => (
        <button
          key={x.text}
          className="d-choice"
          onClick={() => desk.go(x.page, x.filter)}
        >
          <Icon id={x.page} />
          <span>{x.text}</span>
          <b>{x.count}</b>
          <ChevronRight size={16} />
        </button>
      ))}
    </>
  ) : (
    <p className="d-hint">Няма чакащи задачи.</p>
  );
}
export function Finder({
  desk: d,
  query,
  set,
}: {
  desk: Desk;
  query: string;
  set: (q: string) => void;
}) {
  const modules = Object.keys(labels).filter(
    (k) =>
      d.can(k) && labels[k].toLowerCase().includes(query.trim().toLowerCase()),
  );
  const found = query.trim()
    ? d.rows
        .filter(
          (r) =>
            (d.can(r.kind) ||
              (r.kind === "order" && d.can("kitchen")) ||
              (r.kind === "visit" && d.can("active"))) &&
            matches(r, query),
        )
        .slice(0, 30)
    : [];
  return (
    <div className="d-find">
      <input
        data-focus
        type="search"
        aria-label="Търсене"
        placeholder="Модул, име, телефон или код…"
        value={query}
        onChange={(e) => set(e.target.value)}
      />
      {found.map((r) => (
        <button
          key={r.kind + r.id}
          className="d-choice"
          onClick={() => d.open(r)}
        >
          <Icon id={r.kind} />
          <span>
            {title(r, d.rows)}
            <small>
              {[labels[r.kind], r.date, r.time].filter(Boolean).join(" · ")}
            </small>
          </span>
          <ChevronRight size={16} />
        </button>
      ))}
      {modules.map((k) => (
        <button className="d-choice" key={k} onClick={() => d.go(k)}>
          <Icon id={k} />
          <span>{labels[k]}</span>
          <ArrowRight size={16} />
        </button>
      ))}
      {!found.length && !modules.length && (
        <p className="d-hint">Няма съвпадения.</p>
      )}
    </div>
  );
}
type ShellProps = {
  desk: Desk;
  current: Row;
  mobile: boolean;
  toggle: (v: boolean) => void;
  show: (key: string) => void;
  logout: () => void;
};
export function Navigation({
  desk: d,
  current,
  mobile,
  toggle,
  show,
  logout,
}: ShellProps) {
  const { page, go, can, list } = d;
  const site = list("site")[0] || d.pub.find((r) => r.kind === "site");
  const who = current.name || current.email || current.role;
  const counts: Record<string, number> = {
    booking: list("booking").filter(
      (r) => r.status === "Нова" && r.date >= day(),
    ).length,
    order: list("order").filter((r) => r.stage === 0).length,
  };
  const shortcuts = [
    "home",
    "active",
    "booking",
    "calendar",
    "order",
    "kitchen",
    "table",
  ]
    .filter(can)
    .slice(0, 4);
  return (
    <>
      {mobile && (
        <button
          className="d-shade"
          onClick={() => toggle(false)}
          aria-label="Скрий менюто"
        />
      )}
      <aside className={"d-nav" + (mobile ? " opened" : "")}>
        <div className="d-logo">
          <img src={imagePath(site?.logo || "/bear.svg")} alt="" />
          <div>
            {site?.name || "Детски център"}
            <small>Кюстендил</small>
          </div>
          <button
            className="d-icon d-mobile"
            aria-label="Затвори менюто"
            onClick={() => toggle(false)}
          >
            <X />
          </button>
        </div>
        <div className="d-scroll">
          {groups.map(([group, ...keys], index) => {
            const allowed = keys.filter(can);
            if (!allowed.length) return null;
            const links = allowed.map((k) => (
              <button
                data-module={k}
                key={k}
                aria-label={labels[k]}
                aria-current={page === k ? "page" : undefined}
                onClick={() => go(k)}
              >
                <Icon id={k} />
                {labels[k]}
                {!!counts[k] && <b>{counts[k]}</b>}
              </button>
            ));
            return index === 0 ? (
              <section key={group}>{links}</section>
            ) : (
              <details key={group} open={allowed.includes(page)}>
                <summary>
                  {group}
                  <ChevronRight size={16} />
                </summary>
                {links}
              </details>
            );
          })}
        </div>
        <div className="d-profile">
          <span>
            {who
              .split(" ")
              .slice(0, 2)
              .map((w: string) => w[0])
              .join("")
              .toUpperCase()}
          </span>
          <div>
            {who}
            <small>{current.role}</small>
          </div>
          <button
            className="d-icon"
            title="Изход"
            aria-label="Изход"
            onClick={logout}
          >
            <LogOut size={18} />
          </button>
        </div>
      </aside>
      <div className="d-bar">
        <button
          className="d-search"
          aria-label="Глобално търсене"
          onClick={() => show("search")}
        >
          <Search size={18} />
          <span>Търсене в панела</span>
          <kbd>Ctrl K</kbd>
        </button>
        <div className="d-mobile">
          <img alt="" src={imagePath(site?.logo || "/bear.svg")} />
          {site?.name || "Детски център"}
        </div>
        <a
          href={sitePath("/")}
          target="_blank"
          rel="noopener"
          aria-label="Към сайта"
        >
          <span>Към сайта</span>
          <ArrowUpRight size={19} />
        </a>
        <button
          className="d-icon"
          onClick={() => show("alerts")}
          aria-label="Известия"
        >
          <Bell size={20} />
          {tasks(d).length > 0 && <i />}
        </button>
      </div>
      <div className="d-bottom">
        {shortcuts.map((x) => (
          <button
            key={x}
            aria-current={page === x ? "page" : undefined}
            onClick={() => go(x)}
          >
            <Icon id={x} size={21} />
            {(
              {
                visit: "Прием",
                active: "В центъра",
                booking: "Рождени дни",
                table: "Маси",
              } as Record<string, string>
            )[x] || labels[x]}
          </button>
        ))}
        <button aria-label="Още" onClick={() => toggle(true)}>
          <Menu size={21} />
          Още
        </button>
      </div>
    </>
  );
}
export function Actions({ desk: d }: { desk: Desk }) {
  const { page, can, add } = d,
    k = kind(page);
  if (page === "home" || !addLabels[k] || !can(k)) return null;
  return (
    <div className="d-actions">
      <button className="d-button" onClick={() => add(page)}>
        <Plus size={19} />
        {k === "booking"
          ? "Запиши по телефона"
          : addLabels[page] || addLabels[k]}
      </button>
    </div>
  );
}
