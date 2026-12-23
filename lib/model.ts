export type Row = { id: string; kind: string; [key: string]: any };
export type Rows = Row[];
export const PLAY_PRICE = 2;
export const REQUIRED_MENU_FROM = 10;
export const money = (x: number) => Number(x).toFixed(2) + " €";
export const day = (d = new Date()) =>
  d.toLocaleDateString("sv-SE", { timeZone: "Europe/Sofia" });
// Add a calendar day in Sofia even on 23/25-hour days.
export function tomorrow(today = day()) {
  const d = new Date(today + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}
export const phoneOnly = "Резервации за днес приемаме само по телефона.";
export const clock = (d = new Date()) =>
  d
    .toLocaleTimeString("bg-BG", {
      timeZone: "Europe/Sofia",
      hourCycle: "h23",
      hour: "2-digit",
      minute: "2-digit",
    })
    .padStart(5, "0");
export const now = () => day() + "T" + clock();
export const roles = [
  "Собственик",
  "Управител",
  "Рецепционист",
  "Детски зони",
  "Сервитьор",
  "Кухня",
];
export const stages = [
  "Нова",
  "Приета",
  "Приготвя се",
  "Готова",
  "Сервирана",
  "Приключена",
];
export const cardTypes = [
  "Посещения",
  "Часове",
  "Месечна",
  "Семейна",
  "Ваучер",
];
export const labels: Record<string, string> = {
  site: "Управление на сайта",
  zone: "Детски зони",
  rate: "Тарифи",
  event: "Събития",
  gallery: "Галерия",
  faq: "Въпроси",
  legal: "Правни страници",
  holiday: "Празничен график",
  promo: "Промокод",
  category: "Категории",
  item: "Меню",
  settings: "Настройки",
  booking: "Резервации",
  visit: "Посещения",
  order: "Поръчки",
  table: "Маси и заетост",
  card: "Абонаментни карти",
  stock: "Склад",
  supplier: "Доставчици",
  recipe: "Рецепти",
  movement: "Движения",
  income: "Приходи",
  expense: "Разходи",
  user: "Клиенти",
  staff: "Служители",
  shift: "Смени",
  audit: "История на действията",
  signup: "Записвания",
  home: "Табло",
  active: "Активни деца",
  birthday: "Рождени дни",
  calendar: "Календар",
  kitchen: "Кухня",
  voucher: "Ваучери",
  stats: "Статистика",
};
export const fields: Record<string, Record<string, string>> = {
  site: {
    name: "Име",
    logo: "Лого",
    green: "Основен цвят",
    accent: "Акцент",
    heading: "Заглавие",
    text: "Въведение",
    image: "Основна снимка",
    hall: "Обща зала",
    food: "Кухня",
    address: "Адрес",
    phone: "Телефон",
    email: "Имейл",
    hours: "Работно време",
    closed: "Временно затворено",
    sample: "Примерни данни",
  },
  settings: {
    capacity: "Места",
    tables: "Брой маси",
    reserve: "Места за свободни посетители",
    parallel: "Празненства едновременно",
    partyPrice: "Цена за игра на дете при рожден ден (€)",
    minKids: "Минимум деца за онлайн резервация",
    prep: "Подготовка (мин)",
    clean: "Почистване (мин)",
    open: "Начало (час)",
    close: "Край (час)",
    notice: "Промени до (часа преди)",
    discount: "Отстъпка след първо дете %",
    points: "Точки за евро",
  },
  zone: {
    name: "Име",
    age: "Възраст",
    text: "Описание и съоръжения",
    rules: "Правила",
    image: "Снимка",
    color: "Цвят",
    capacity: "Капацитет",
    confirmed: "Потвърдено оборудване",
  },
  rate: {
    name: "Тарифа",
    zone: "Зона",
    minutes: "Включени минути",
    price: "Цена",
    step: "Допълнителни минути",
    fee: "Цена за доп. интервал",
  },
  package: {
    name: "Пакет",
    text: "Описание",
    price: "База за 2 часа",
    fee: "Допълнителен час",
    child: "На дете",
  },
  extra: { name: "Услуга", type: "Вид", price: "Цена" },
  event: {
    name: "Събитие",
    date: "Дата",
    time: "Час",
    text: "Описание",
    capacity: "Места",
    price: "Цена",
    image: "Снимка",
  },
  gallery: { name: "Заглавие", zone: "Зона", image: "Снимка" },
  faq: { name: "Въпрос", text: "Отговор" },
  legal: { name: "Заглавие", text: "Съдържание" },
  holiday: { date: "Дата", open: "Начало", close: "Край", closed: "Затворено" },
  promo: { name: "Заглавие", code: "Промокод", discountUnit: "Вид отстъпка", discount: "Отстъпка", date: "Валиден до" },
  category: { name: "Категория", type: "Тип" },
  item: {
    name: "Продукт",
    category: "Категория",
    image: "Снимка",
    text: "Описание",
    size: "Грамаж / обем",
    allergy: "Алергени",
    price: "Цена",
    sold: "Изчерпан",
    kids: "Детско меню",
  },
  table: { name: "Маса", capacity: "Места", active: "Активна сесия" },
  card: {
    name: "Титуляр",
    owner: "ID клиент",
    type: "Вид карта",
    balance: "Баланс (посещения, минути или €)",
    date: "Валидна до",
    price: "Платено",
  },
  visit: {
    name: "Идентификатор",
    zone: "Зона",
    count: "Деца",
    rate: "Тарифа",
    start: "Начало",
    code: "Номер на карта",
  },
  stock: {
    name: "Суровина",
    unit: "Единица",
    price: "Покупна цена",
    qty: "Количество",
    min: "Минимум",
    date: "Годност",
  },
  supplier: { name: "Име", phone: "Телефон", text: "Бележка" },
  recipe: { item: "Ястие", stock: "Суровина", qty: "Количество" },
  movement: {
    stock: "Суровина",
    type: "Операция",
    qty: "Количество",
    supplier: "Доставчик",
    date: "Годност",
    price: "Единична цена",
  },
  income: { name: "Основание", type: "Източник", price: "Сума", date: "Дата" },
  expense: { name: "Основание", type: "Вид", price: "Сума", date: "Дата" },
  staff: {
    name: "Име",
    owner: "ID потребител",
    role: "Роля",
    disabled: "Деактивиран",
  },
  shift: { staff: "Служител", start: "Начало", end: "Край" },
};
export const numeric =
  "capacity tables reserve parallel minKids partyPrice prep clean open close notice discount deposit points minutes price step fee child order balance count qty min".split(
    " ",
  );
export const bool =
  "closed sample confirmed hidden sold kids active disabled".split(" ");
export const options: Record<string, string[]> = {
  extra: ["Украса", "Аниматор", "Услуга"],
  category: ["Кухня", "Напитки"],
  card: cardTypes,
  movement: ["Доставка", "Брак", "Инвентаризация"],
  income: ["Игра", "Рожден ден", "Кухня", "Напитки", "Абонамент", "Друго"],
  expense: ["Персонал", "Наем", "Комунални", "Доставки", "Други"],
};
export const exposed =
  "site zone rate event gallery faq legal holiday promo category item".split(
    " ",
  );
for (const k of exposed.slice(1))
  Object.assign(fields[k], { order: "Ред", hidden: "Скрито" });
export function rights(role: string) {
  const base = "home ";
  return role === roles[0] || role === roles[1]
    ? Object.keys(labels).filter(
        (k) => role === roles[0] || !["staff", "audit"].includes(k),
      )
    : role === roles[2]
      ? (
          base +
          "visit active booking birthday calendar table card voucher signup"
        ).split(" ")
      : role === roles[3]
        ? ["home", "active"]
        : role === roles[4]
          ? ["home", "order", "table"]
          : role === roles[5]
            ? ["home", "kitchen"]
            : [];
}
export function cost(v: Row, end = Date.now()) {
  const t = v.tariff,
    elapsed = Math.max(0, Math.ceil((end - v.ts) / 60000)),
    factor = 1 + (v.count - 1) * (1 - v.discount / 100);
  const base =
    v.cover === "Месечна" || v.cover === "Семейна" || v.cover === "Посещения"
      ? 0
      : t.price;
  const minutes = Math.max(0, elapsed - (v.credit || 0));
  const sum =
    minutes === 0 && v.credit
      ? 0
      : (base + Math.ceil(Math.max(0, minutes - t.minutes) / t.step) * t.fee) *
        factor;
  return {
    elapsed,
    total: +Math.max(0, sum - (v.voucher || 0)).toFixed(2),
    raw: sum,
    left: (v.credit || t.minutes) - elapsed,
  };
}

export const promoLabel = (r:Row) => r.discountUnit==="eur" ? Number(r.discount).toLocaleString("bg-BG",{maximumFractionDigits:2})+" €" : r.discount+"%";
