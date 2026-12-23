import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID, createHash } from "node:crypto";
import { dispatch, login } from "../lib/service";
import { transact } from "../lib/db";
import { cost, roles, now, day, tomorrow } from "../lib/model";
if (process.env.DATABASE_URL) {
  const u = new URL(process.env.DATABASE_URL);
  assert.equal(u.hostname, "127.0.0.1");
  assert.equal(u.pathname, "/detski_test");
}
delete process.env.CENTER_GATEWAY_KEY;
process.env.DATA_PATH = "memory://";
process.env.OWNER_EMAIL = "owner@example.test";
const owner = (action: string, data: object = {}) =>
  dispatch({ action, ...data }, "s0");
const add = (kind: string, data: object) => owner("save", { kind, data });
const records = async () => (await owner("admin")).records;
test("roles, sessions and least privilege", async () => {
  await transact(async ({ save }) => {
    for (const [i, role] of roles.entries()) {
      await save({
        kind: "user",
        id: "u" + i,
        email: i ? "staff" + i + "@example.test" : process.env.OWNER_EMAIL,
      });
      await save({
        kind: "session",
        id: createHash("sha256")
          .update("s" + i)
          .digest("hex"),
        owner: "u" + i,
        until: Date.now() + 360000,
      });
      if (i) await save({ kind: "staff", id: "st" + i, owner: "u" + i, role });
    }
  });
  await assert.rejects(dispatch({ action: "admin" }));
  for (const [i, role] of roles.entries()) {
    const d = await dispatch({ action: "admin" }, "s" + i);
    assert.equal(d.current.role, role);
    assert.equal(d.access.includes("income"), i < 2);
    assert.equal(d.access.includes("staff"), i === 0);
    if (i > 1)
      await assert.rejects(
        dispatch({ action: "save", kind: "settings", data: {} }, "s" + i),
      );
  }
});
test("Sofia calendar boundaries, including daylight saving time", () => {
  assert.equal(day(new Date("2026-03-28T22:01:00Z")), "2026-03-29");
  assert.equal(tomorrow("2026-10-25"), "2026-10-26");
  assert.equal(tomorrow("2026-12-31"), "2027-01-01");
  assert.equal(tomorrow("2028-02-28"), "2028-02-29");
});
test("same-day bookings are available only to authorised phone staff", async (t) => {
  const instant = new Date("2097-02-03T08:03:00Z");
  await transact(async ({ rows, save }) => {
    for (const r of rows.filter((x) => x.kind === "session"))
      await save({ ...r, until: instant.valueOf() + 86400000 });
  });
  t.mock.timers.enable({ apis: ["Date"], now: instant });
  const data = {
    date: day(),
    duration: 2,
    pack: "p0",
    kids: 3,
    adults: 4,
    time: "12:00",
    name: "Test",
    phone: "0881234567",
    total: 6,
    request: randomUUID(),
  };
  for (const action of ["slots", "book"]) {
    await assert.rejects(dispatch({ ...data, action }), /само по телефона/);
    await assert.rejects(
      dispatch({ ...data, action }, "s0"),
      /само по телефона/,
    );
    for (const sid of ["", "s3", "s4", "s5"])
      await assert.rejects(
        dispatch({ ...data, action, byPhone: true }, sid),
        /право/,
      );
  }
  const online = await dispatch({ ...data, date: tomorrow(), action: "slots" });
  assert.equal(
    online.slots.some((x: any) => x.free),
    false,
  );
  const result = await dispatch(
    { ...data, action: "slots", byPhone: true },
    "s2",
  );
  assert.equal(result.slots.find((x: any) => x.id === "10:00").free, false);
  const booked = await dispatch(
    { ...data, action: "book", byPhone: true },
    "s2",
  );
  assert.equal(booked.owner, undefined);
  assert.equal(booked.personalCode, "DK-0001");
  assert.equal(booked.byPhone, true);
  await assert.rejects(
    dispatch({ ...data, action: "book", secret: booked.secret }),
    /само по телефона/,
  );
  await owner("manage", {
    id: booked.id,
    tables: 2,
    private: false,
    status: "Отказана",
  });
});
test("reception can book four children by phone and charge for exactly four", async () => {
  const data = {
    action: "book",
    date: "2099-03-16",
    time: "11:00",
    duration: 2,
    kids: 4,
    adults: 2,
    name: "Test",
    phone: "0881234567",
    request: randomUUID(),
    total: 8,
  };
  await assert.rejects(dispatch(data), /5 деца/);
  const booking = await dispatch({ ...data, byPhone: true }, "s2");
  assert.equal(booking.byPhone, true);
  assert.equal(booking.personalCode, "DK-0002");
  assert.equal(booking.kids, 4);
  assert.equal(booking.seats, 6);
  assert.equal(booking.lines[0].qty, 4);
  assert.equal(booking.total, 8);
  await owner("manage", {
    id: booking.id,
    tables: 1,
    private: false,
    status: "Отказана",
  });
});
test("online minimum, half-open intervals and available seats across the whole party", async () => {
  const b = {
    date: "2099-01-08",
    time: "10:00",
    kids: 5,
    adults: 1,
    duration: 2,
    name: "Test",
    phone: "0881234567",
    email: "guest@example.test",
    total: 10,
  };
  const book = (extra = {}) =>
    dispatch({ ...b, action: "book", request: randomUUID(), ...extra });
  const at = async (time: string, extra = {}) =>
    (await dispatch({ ...b, action: "slots", ...extra })).slots.find(
      (x: any) => x.id === time,
    );
  for (const duration of [2, 3, 4, 5]) {
    const small = { kids: 4, duration, total: 8 };
    assert.equal((await at("10:00", small)).free, false);
    await assert.rejects(book(small), /5 деца/);
    assert.ok((await at("10:00", { duration })).free);
  }
  await assert.rejects(
    book({ kids: 1, duration: 5, total: 2, byPhone: true }),
    /право/,
  );
  const original = await book();
  assert.equal(original.begin, 600);
  assert.equal(original.finish, 720);
  assert.equal((await at("10:00")).availableSeats, 46);
  assert.equal((await at("11:30")).availableSeats, 46);
  assert.equal((await at("12:00")).availableSeats, 52);
  assert.equal(
    (await at("10:00", { secret: original.secret })).availableSeats,
    52,
  );
  await assert.rejects(
    book({ kids: 1, total: 2, secret: original.secret }),
    /5 деца/,
  );
  await assert.rejects(
    transact(async ({ save }) =>
      save({ ...original, id: randomUUID(), request: randomUUID(), kids: 1 }),
    ),
    /party_minimum/,
  );
  const adjacent = await book({ time: "12:00", adults: 7 });
  assert.equal((await at("10:00", { duration: 5 })).availableSeats, 40);
  assert.equal((await at("10:00", { duration: 5, adults: 36 })).free, false);
  await owner("manage", {
    id: original.id,
    tables: 10,
    private: false,
    status: "Потвърдена",
  });
  assert.equal((await at("10:00")).availableSeats, 12);
  await owner("manage", {
    id: original.id,
    tables: 1,
    private: true,
    status: "Потвърдена",
  });
  assert.equal((await at("11:30")).availableSeats, 0);
  assert.equal((await at("12:00")).availableSeats, 40);
  await dispatch({ action: "cancel", secret: adjacent.secret });
  assert.equal((await at("12:00")).availableSeats, 52);
  const second = await book({ time: "12:00" });
  const third = await book({ time: "12:00" });
  assert.equal((await at("12:00")).availableSeats, 0);
  for (const entry of [original, second, third])
    await dispatch({ action: "cancel", secret: entry.secret });
});
test("concurrent bookings, DB trigger, edits and cancellation", async () => {
  const b = {
    action: "book",
    date: "2099-01-03",
    time: "12:00",
    duration: 2,
    pack: "p0",
    kids: 5,
    adults: 4,
    name: "Test",
    phone: "0881234567",
    email: "guest@example.test",
    total: 10,
  };
  await assert.rejects(dispatch({ ...b, total: 1, request: randomUUID() }));
  const req = () => dispatch({ ...b, request: randomUUID() });
  const result = await Promise.allSettled([req(), req(), req()]);
  assert.equal(result.filter((x) => x.status === "fulfilled").length, 2);
  const committed = result.flatMap((x) =>
    x.status === "fulfilled" ? [x.value] : [],
  );
  const codes = committed
    .map((r) => Number(r.personalCode.slice(3)))
    .sort((a, b) => a - b);
  assert.equal(codes[1], codes[0] + 1);
  const r = committed[0];
  await assert.rejects(
    transact(async ({ save }) =>
      save({ ...r, id: randomUUID(), request: randomUUID() }),
    ),
    /capacity/,
  );
  await assert.rejects(
    owner("manage", {
      id: r.id,
      tables: 2,
      private: true,
      status: "Потвърдена",
    }),
  );
  await dispatch({ action: "cancel", secret: r.secret });
  const q = await req();
  const updated = await dispatch({
    ...b,
    secret: q.secret,
    time: "16:00",
    request: randomUUID(),
  });
  assert.equal(updated.id, q.id);
  await owner("manage", {
    id: q.id,
    tables: 2,
    private: true,
    status: "Потвърдена",
  });
  await assert.rejects(
    dispatch({ ...b, time: "15:00", request: randomUUID() }),
  );
});
test("birthday pricing and mandatory menus are enforced on the server", async () => {
  const b = { date: "2099-02-01", duration: 5, kids: 10, adults: 2, cart: {} };
  const q = await dispatch({ ...b, action: "slots" });
  assert.equal(q.total, 20);
  assert.equal(q.menuRequired, true);
  assert.equal(q.menuCount, 0);
  await assert.rejects(
    dispatch({ ...b, action: "book", total: 20 }),
    /детско меню/,
  );
  const withMenu = await dispatch({
    ...b,
    action: "slots",
    cart: { i4: 5, i13: 5 },
  });
  assert.equal(withMenu.menuCount, 10);
  assert.equal(withMenu.total, 77.5);
  await assert.rejects(
    dispatch({ ...b, action: "slots", cart: { i9: 1 } }),
    /само детско меню/,
  );
  const small = await dispatch({ ...b, action: "slots", kids: 9 });
  assert.equal(small.menuRequired, false);
  assert.equal(small.total, 18);
});
test("one visit per card and time pricing", async () => {
  const { id } = await add("card", {
    type: "Посещения",
    balance: 2,
    name: "Adult",
    date: "2099-01-01",
    price: 10,
  });
  const data = {
    name: "1",
    count: 1,
    zone: "z1",
    rate: "r1",
    code: id,
    start: now(),
  };
  const v = await add("visit", data);
  await assert.rejects(add("visit", data));
  await owner("finish", v);
  await assert.rejects(owner("finish", v));
  assert.equal((await records()).find((x: any) => x.id === id).balance, 1);
  assert.equal(
    cost(
      {
        id: "",
        kind: "visit",
        count: 2,
        discount: 20,
        ts: 0,
        tariff: { price: 10, minutes: 60, step: 15, fee: 2 },
      },
      61 * 60000,
    ).total,
    21.6,
  );
});
test("QR order, replay, kitchen, inventory, turnover", async () => {
  const t = await add("table", { name: "T1", capacity: 6, active: true });
  const stock = await add("stock", { name: "Cheese", qty: 5, price: 8 });
  await add("recipe", { stock: stock.id, item: "i1", qty: 0.2 });
  const { token, pin } = (await records()).find((x: any) => x.id === t.id);
  const o = {
    action: "order",
    token,
    pin,
    total: 12,
    cart: { i1: 2 },
    request: randomUUID(),
  };
  await assert.rejects(dispatch({ ...o, token: "fake" }));
  await assert.rejects(dispatch({ ...o, pin: "000000" }));
  await assert.rejects(dispatch({ ...o, total: 1 }));
  await dispatch(o);
  await assert.rejects(dispatch(o));
  const kitchen = (await dispatch({ action: "admin" }, "s5")).records;
  assert.ok(
    kitchen.every(
      (x: any) => x.kind === "order" && !x.total && !x.items[0].sum,
    ),
  );
  for (let stage = 0; stage < 5; stage++)
    await owner("stage", { id: kitchen[0].id, stage });
  const rows = await records();
  assert.equal(rows.find((x: any) => x.id === stock.id).qty, 4.6);
  assert.ok(
    rows.some(
      (x: any) => x.kind === "income" && x.price === 12 && x.date === day(),
    ),
  );
});
test("event capacity and profile separation", async () => {
  const e = await add("event", {
    name: "Workshop",
    date: "2099-01-02",
    time: "13:00",
    capacity: 1,
  });
  await owner("signup", { ...e, email: "x@example.test" });
  await assert.rejects(
    dispatch({ action: "signup", ...e, email: "y@example.test" }),
  );
  const p = await dispatch({ action: "profile" }, "s2");
  assert.equal(p.records, undefined);
  await assert.rejects(
    login({
      action: "register",
      email: "test@example.test",
      password: "unused-password",
    }),
  );
  await assert.rejects(dispatch({ action: "account", name: "Guest" }, "s2"));
  await assert.rejects(add("promo", { code: "OLD", discount: 10 }));
  await assert.rejects(
    dispatch({
      action: "slots",
      date: "2099-04-11",
      kids: 5,
      adults: 1,
      duration: 2,
      code: "OLD",
    }),
    /отстъпка/,
  );
});
test("staff deactivation applies to existing sessions", async () => {
  await owner("save", {
    kind: "staff",
    data: {
      id: "st5",
      owner: "u5",
      name: "Кухня",
      role: roles[5],
      disabled: true,
    },
  });
  await assert.rejects(dispatch({ action: "admin" }, "s5"));
});
test("RLS and foreign key constraints", async () => {
  await transact(
    async ({ q }) => {
      const tables = await q(
        "select tablename,rowsecurity from pg_tables where schemaname='center'",
      );
      assert.equal(tables.length, 10);
      assert.ok(tables.every((r) => r.rowsecurity));
      const [count] = await q(
        "select count(*) as n from pg_constraint where contype='f' and connamespace='center'::regnamespace",
      );
      assert.ok(Number(count.n) >= 4);
    },
    false,
    [],
  );
});

test("Sofia opening hours, inclusive opening, exclusive closing, holidays and temporary closure", async () => {
  const { opening } = await import("../lib/hours");
  const site = { kind: "site", id: "site", open: 10, close: 20 };
  const holiday = {
    kind: "holiday",
    id: "h",
    date: "2026-07-12",
    open: 12,
    close: 14,
  };
  const at = new Date("2026-07-12T07:00:00Z");
  assert.ok(opening(site, [], at)?.open);
  assert.equal(
    opening(site, [], new Date("2026-07-12T17:00:00Z"))?.open,
    false,
  );
  assert.equal(opening(site, [holiday], at)?.open, false);
  assert.equal(opening(site, [{ ...holiday, hidden: true }], at)?.open, true);
  assert.equal(
    opening(site, [{ ...holiday, closed: true }], at)?.label,
    "Днес е почивен ден",
  );
  assert.equal(opening({ ...site, closed: true }, [], at)?.open, false);
});
test("private invitations, validation, calendar at capacity, changes, removal and no deposit", async () => {
  const b = {
    date: "2099-06-05",
    duration: 2,
    time: "10:00",
    kids: 5,
    adults: 1,
    name: "Guest",
    phone: "0881234567",
    email: "guest@example.test",
    total: 10,
    invitation: { name: "Лили", age: "7" },
  };
  const book = (data = {}) =>
    dispatch({ ...b, request: randomUUID(), action: "book", ...data });
  const dates = async (data = {}) =>
    (await dispatch({ ...b, action: "month", date: "2099-06-01", ...data }))
      .dates;
  await add("holiday", { date: b.date, open: 10, close: 12 });
  await add("holiday", { date: "2099-06-06", closed: true });
  assert.equal((await dates())[b.date], "free");
  assert.equal((await dates())["2099-06-06"], "closed");
  assert.equal((await dates())["2099-06-30"], "free");
  assert.equal(Object.keys(await dates()).length, 30);
  await assert.rejects(dates({ byPhone: true }));
  for (const invitation of [
    { name: " ", age: 5 },
    { name: "<svg>", age: 6 },
    { name: "Ники", age: 0 },
    { name: "Ники", age: 19 },
    { name: "Ники", age: 3.1 },
    { name: "Ники", age: true },
    { name: "Ники", age: 3, dob: "x" },
  ])
    await assert.rejects(book({ invitation }));
  const first = await book();
  const secret = first.secret;
  assert.deepEqual(first.invitation, { name: "Лили", age: 7 });
  const admin = (await records()).find((r: any) => r.id === first.id);
  for (const key of ["secret", "invitation", "request"])
    assert.ok(!(key in admin));
  assert.equal((await dates())[b.date], "free");
  const second = await book({ invitation: undefined });
  assert.equal((await dates())[b.date], "full");
  assert.equal((await dates({ secret }))[b.date], "free");
  await assert.rejects(book());
  await dispatch({ action: "cancel", secret: second.secret });
  assert.equal((await dates())[b.date], "free");
  const updated = await book({ secret, invitation: { name: "Лили", age: 8 } });
  assert.equal(updated.invitation.age, 8);
  await owner("manage", {
    id: first.id,
    status: "Потвърдена",
    tables: 1,
    private: true,
  });
  assert.equal((await dates())[b.date], "full");
  const track = () => dispatch({ action: "track", secret });
  assert.equal((await track()).invitation.age, 8);
  assert.equal((await track()).payable, false);
  await assert.rejects(dispatch({ action: "deposit", secret }));
  await owner("manage", { id: first.id, status: "Приключена", tables: 1 });
  assert.equal((await track()).invitation, undefined);
  const cancelled = await book();
  await dispatch({ action: "cancel", secret: cancelled.secret });
  assert.equal(
    (await dispatch({ action: "track", secret: cancelled.secret })).invitation,
    undefined,
  );
});
test("configured party price, cents, tariff snapshots, sibling discount and revenue", async () => {
  const all = await records();
  const settings = all.find((r: any) => r.kind === "settings"),
    rate = all.find((r: any) => r.id === "r1");
  await assert.rejects(add("settings", { ...settings, partyPrice: 2.333 }));
  try {
    await add("settings", { ...settings, partyPrice: 3.25, discount: 20 });
    const data = { date: "2099-08-03", duration: 2, kids: 5, adults: 1 };
    assert.equal((await dispatch({ ...data, action: "slots" })).total, 16.25);
    await assert.rejects(
      dispatch({ ...data, action: "book", time: "10:00", total: 10 }),
      /Цените/,
    );
    await add("rate", { ...rate, price: 5, fee: 2 });
    const v = await add("visit", {
      name: "Price test",
      zone: "z1",
      count: 2,
      rate: "r1",
      start: now(),
    });
    await add("rate", rate);
    await owner("finish", v);
    const updated = await records();
    assert.equal(updated.find((r: any) => r.id === v.id).total, 9);
    assert.ok(
      updated.some(
        (r: any) =>
          r.kind === "income" && r.price === 9 && r.name === "Price test",
      ),
    );
  } finally {
    await add("settings", settings);
    await add("rate", rate);
  }
});

test("birthday contact data is checked on the server before saving", async () => {
  const b = {
    action: "book",
    date: "2099-10-12",
    time: "11:00",
    duration: 2,
    kids: 5,
    adults: 1,
    total: 10,
    name: "Мария Иванова",
    email: "  Guest+party@example.test  ",
    phone: "+359 88 123 4567",
  };
  const book = (input: object) =>
    dispatch({ ...b, ...input, request: randomUUID() });
  await assert.rejects(book({ email: "гост@абв.бг" }), /латиница/);
  await assert.rejects(book({ email: "guest@" }), /пълен имейл/);
  await assert.rejects(book({ email: "" }), /Въведете имейл/);
  await assert.rejects(book({ phone: "089123456789" }), /10 цифри/);
  await assert.rejects(book({ phone: "------  " }), /номер/);
  await assert.rejects(book({ name: "   " }), /име на възрастен/);
  await assert.rejects(book({ note: "a".repeat(501) }), /500 знака/);
  assert.equal(
    (await records()).filter(
      (r: any) => r.kind === "booking" && r.date === b.date,
    ).length,
    0,
  );
  const accepted = await book({});
  assert.equal(accepted.email, "guest+party@example.test");
  await dispatch({ action: "cancel", secret: accepted.secret });
});
test("Bulgarian and international phone formats and reception email exception", async () => {
  const { contactErrors } = await import("../lib/booking-fields");
  for (const phone of [
    "088 123 4567",
    "+359 88 123 4567",
    "00359 88 123 4567",
    "(078) 12-34-56",
    "02 123 4567",
    "+49 151 12345678",
  ]) {
    const fields = { name: "Анна-Мария", phone };
    assert.deepEqual(contactErrors(fields, true), {});
    assert.ok(contactErrors({ ...fields, email: "име@abv.bg" }, true).email);
    assert.ok(contactErrors(fields, false).email);
  }
  for (const phone of [
    "088 22",
    "0000000000",
    "+359 088 123 4567",
    "123+456789",
    "089123456789",
    "088123456",
    "---",
    "08912345аб",
  ]) {
    assert.ok(contactErrors({ phone }, true).phone, phone);
  }
});

test("sequential code and phone, private links, attempts, edit and privacy", async () => {
  const b = {
    action: "book",
    date: "2099-10-24",
    time: "11:00",
    duration: 2,
    kids: 5,
    adults: 1,
    total: 10,
    name: "Мария Иванова",
    email: "guest@example.test",
    phone: "+359 89 123 0000",
    request: randomUUID(),
  };
  const first = await dispatch(
    { ...b, bookingCode: "DK-9999", personalCode: "DK-7777" },
    "s0",
  );
  assert.match(first.personalCode, /^DK-\d{4}$/);
  assert.notEqual(first.personalCode, "DK-9999");
  assert.notEqual(first.personalCode, "DK-7777");
  await assert.rejects(dispatch({ ...b, time: "15:00" }), /duplicate/);
  const second = await dispatch({
    ...b,
    request: randomUUID(),
    phone: "0891230000",
  });
  assert.equal(
    Number(second.personalCode.slice(3)),
    Number(first.personalCode.slice(3)) + 1,
  );
  const saved = (await records()).find((r: any) => r.id === first.id);
  assert.equal(saved.bookingCode, first.personalCode);
  assert.equal(saved.personalCode, undefined);
  assert.equal(saved.secret, undefined);
  const secret = first.secret;
  const changed = await dispatch({
    ...b,
    time: "15:00",
    secret,
    request: randomUUID(),
  });
  assert.equal(changed.personalCode, first.personalCode);
  const lookup = (data = {}) =>
    dispatch({
      action: "lookup",
      phone: "0891230000",
      personalCode: first.personalCode,
      ...data,
    });
  await assert.rejects(lookup({ phone: "" }), /телефон/);
  await assert.rejects(lookup({ personalCode: "DK-X" }), /DK-0001/);
  await assert.rejects(lookup({ phone: "0891230099" }), /не съвпадат/);
  await assert.rejects(
    dispatch({ action: "cancel", secret: first.personalCode }),
    /Невалиден/,
  );
  const limited = await lookup({
    personalCode: first.personalCode.toLowerCase(),
  });
  assert.deepEqual(limited, {
    limited: true,
    personalCode: first.personalCode,
    status: "Нова",
  });
  const own = await dispatch(
    {
      action: "lookup",
      personalCode: first.personalCode.slice(3),
      phone: b.phone,
    },
    "s0",
  );
  assert.equal(own.secret, secret);
  assert.deepEqual(
    await lookup({
      phone: "00359 89 123 0000",
      personalCode: second.personalCode,
    }),
    { limited: true, personalCode: second.personalCode, status: "Нова" },
  );
  for (let i = 0; i < 2; i++)
    await assert.rejects(lookup({ personalCode: "000000" }), /не съвпадат/);
  await assert.rejects(lookup({ phone: b.phone }), /Твърде много/);
  assert.equal(
    (await dispatch({ action: "track", secret })).personalCode,
    first.personalCode,
  );
  for (const entry of [first, second])
    await dispatch({ action: "cancel", secret: entry.secret });
});

test("cancellation, resaving, rollback and DK-9999 rollover", async () => {
  const b = {
    action: "book",
    date: "2099-12-24",
    time: "11:00",
    duration: 2,
    kids: 5,
    adults: 1,
    total: 10,
    name: "Мария Иванова",
    email: "guest@example.test",
    phone: "088 100 0000",
  };
  const booked = await dispatch({ ...b, request: randomUUID() });
  const cancelled = await dispatch({ action: "cancel", secret: booked.secret });
  assert.equal(cancelled.personalCode, booked.personalCode);
  await assert.rejects(
    transact(async ({ q, save }) => {
      await q(
        "update center.version set last_booking_number=9998 where singleton",
      );
      for (const expected of ["DK-9999", "DK-10000"]) {
        const tmp = {
          ...cancelled,
          id: randomUUID(),
          request: randomUUID(),
          bookingCode: "DK-1234",
        };
        await save(tmp);
        assert.equal(tmp.bookingCode, expected);
        tmp.bookingCode = "DK-4321";
        await save(tmp);
        assert.equal(tmp.bookingCode, expected);
      }
      throw Error("rollback-number-test");
    }),
    /rollback-number-test/,
  );
  const next = await dispatch({ ...b, request: randomUUID() });
  assert.equal(
    Number(next.personalCode.slice(3)),
    Number(booked.personalCode.slice(3)) + 1,
  );
  await dispatch({ action: "cancel", secret: next.secret });
});
test("calendar holds cover whole overlapping intervals, are reversible and serialize with reservations", async () => {
  const date = "2099-07-14",
    b = {
      date,
      time: "10:00",
      duration: 2,
      kids: 5,
      adults: 1,
      name: "Guest",
      phone: "0881234567",
      email: "guest@example.test",
      total: 10,
      request: randomUUID(),
    };
  const hold = { date, begin: 720, finish: 840 };
  await assert.rejects(dispatch({ action: "block", ...hold }, "s2"), /право/);
  await owner("block", hold);
  const settings = async () =>
    (await records()).find((x: any) => x.kind === "settings");
  const block = (await settings()).blocks[0];
  await add("settings", await settings());
  const quote = await dispatch({ ...b, action: "slots" });
  for (const [id, free] of [
    ["10:00", true],
    ["10:30", false],
    ["12:00", false],
    ["14:00", true],
  ])
    assert.equal(quote.slots.find((x: any) => x.id === id).free, free);
  await assert.rejects(
    dispatch({ ...b, time: "11:00", action: "book" }),
    /не е наличен/,
  );
  await owner("unblock", { id: block.id });
  await owner("block", { date, begin: 0, finish: 1440 });
  assert.equal((await dispatch({ ...b, action: "month" })).dates[date], "full");
  await owner("unblock", { id: (await settings()).blocks[0].id });
  const race = await Promise.allSettled([
    dispatch({ ...b, action: "book" }),
    owner("block", { date, begin: 600, finish: 720 }),
  ]);
  assert.equal(race.filter((x) => x.status === "fulfilled").length, 1);
});
test("online requests queue separate guest and staff notifications only once", async (t) => {
  for (const [k, v] of Object.entries({
    RESEND_API_KEY: "test",
    MAIL_FROM: "sender@example.test",
    SITE_URL: "https://example.test",
    BOOKING_ALERT_EMAIL: "staff@example.test",
  })) {
    const old = process.env[k];
    t.after(() => {
      if (old === undefined) delete process.env[k];
      else process.env[k] = old;
    });
    process.env[k] = v;
  }
  const b = {
    action: "book",
    date: "2099-07-18",
    time: "10:00",
    duration: 2,
    kids: 5,
    adults: 1,
    name: "Guest",
    phone: "0881234567",
    email: "guest@example.test",
    total: 10,
    request: randomUUID(),
    reminder: true,
  };
  await dispatch(b);
  await assert.rejects(dispatch(b));
  await transact(async ({ rows }) => {
    const booking = rows.find((r) => r.request === b.request)!;
    assert.equal(booking.reminder, true);
    assert.deepEqual(
      rows
        .filter((r) => r.kind === "mail" && r.booking === booking.id)
        .map((r) => r.status)
        .sort(),
      ["Заявка за обработка", "Нова"],
    );
  });
});
test("staff-only notes, one on-site deposit and accurate settlement", async () => {
  const b = await dispatch({
    action: "book",
    name: "Guest",
    date: "2099-07-26",
    time: "11:00",
    duration: 2,
    kids: 5,
    adults: 2,
    total: 10,
    phone: "0881234567",
    email: "guest@example.test",
    request: randomUUID(),
  });
  const id = b.id;
  const deposit = { action: "cashDeposit", id, expected: 10, amount: 3.75 };
  const note = { action: "staffNote", id, memo: "До прозореца" };
  await assert.rejects(dispatch(note));
  await assert.rejects(dispatch(note, "s5"));
  await assert.rejects(dispatch(deposit, "s2"));
  await dispatch(note, "s2");
  const tracked = () => dispatch({ action: "track", secret: b.secret });
  assert.doesNotMatch(
    JSON.stringify(await tracked()),
    /прозореца|timeline|staffNote/,
  );
  const rec = (await records()).find((x: any) => x.id === id);
  assert.ok(rec.timeline.some((x: any) => x.memo === note.memo));
  const manage = (status: string) =>
    owner("manage", { id, status, tables: 2, private: false });
  await manage("Потвърдена");
  for (const amount of [0, -1, 12, 1.255])
    await assert.rejects(dispatch({ ...deposit, amount }, "s2"));
  await assert.rejects(dispatch(deposit, "s5"));
  const attempts = await Promise.allSettled([
    dispatch(deposit, "s2"),
    dispatch(deposit, "s2"),
  ]);
  assert.equal(attempts.filter((x) => x.status === "fulfilled").length, 1);
  assert.equal((await tracked()).paid, 3.75);
  await assert.rejects(dispatch({ action: "cancel", secret: b.secret }));
  await assert.rejects(manage("Отказана"));
  await manage("Приключена");
  await assert.rejects(manage("Приключена"));
  const income = (await records()).filter(
    (r: any) => r.kind === "income" && r.name === id,
  );
  assert.deepEqual(income.map((x: any) => x.price).sort(), [3.75, 6.25]);
});
test("online pause, staff rescheduling, no-show and one refund", async () => {
  const site = (await records()).find((r: any) => r.kind === "site");
  const b = {
    action: "book",
    name: "Guest",
    date: "2099-08-06",
    time: "11:00",
    duration: 2,
    kids: 5,
    adults: 1,
    total: 10,
    cart: {},
    phone: "0881234567",
    email: "guest@example.test",
    request: randomUUID(),
    invitation: { name: "Лили", age: 6 },
  };
  const original = await dispatch(b);
  const id = original.id;
  const track = () => dispatch({ action: "track", secret: original.secret });
  await add("site", {
    ...site,
    pauseBookings: true,
    pauseText: "Само по телефона",
  });
  await assert.rejects(
    dispatch({ ...b, request: randomUUID() }),
    /Само по телефона/,
  );
  const phone = await dispatch(
    { ...b, byPhone: true, time: "15:00", request: randomUUID() },
    "s2",
  );
  assert.ok(phone.id);
  const manage = (status: string) =>
    owner("manage", { id, status, tables: 1, private: false });
  await manage("Потвърдена");
  await assert.rejects(manage("Неявил се"), /след началния/);
  await owner("cashDeposit", { id, amount: 4, expected: 10 });
  const current = (await records()).find((r: any) => r.id === id);
  const change = {
    ...b,
    editId: id,
    revision: current.revision,
    byPhone: true,
    request: randomUUID(),
    time: "12:00",
    kids: 3,
    total: 6,
  };
  await assert.rejects(dispatch(change));
  await assert.rejects(dispatch(change, "s5"));
  await assert.rejects(dispatch({ ...change, byPhone: false }, "s2"));
  await assert.rejects(
    dispatch({ ...change, kids: 1, total: 2 }, "s2"),
    /капаро/,
  );
  await owner("block", { date: b.date, begin: 1020, finish: 1080 });
  await assert.rejects(dispatch({ ...change, time: "16:00" }, "s2"), /наличен/);
  assert.equal(
    (await dispatch(change, "s2")).personalCode,
    original.personalCode,
  );
  await assert.rejects(dispatch(change, "s2"), /по-нова/);
  const revised = await track();
  assert.equal(revised.time, "12:00");
  assert.equal(revised.status, "Потвърдена");
  assert.equal(revised.paid, 4);
  assert.deepEqual(revised.invitation, b.invitation);
  const refund = { action: "refundDeposit", id, expected: 4 };
  await assert.rejects(dispatch(refund, "s2"));
  await transact(async ({ rows, save }) => {
    await save({ ...rows.find((r) => r.id === id)!, date: "2020-08-06" });
  });
  await manage("Неявил се");
  assert.equal((await track()).status, "Неявил се");
  await assert.rejects(dispatch(refund, "s5"));
  const attempts = await Promise.allSettled([
    dispatch(refund, "s2"),
    dispatch(refund, "s2"),
  ]);
  assert.equal(attempts.filter((x) => x.status === "fulfilled").length, 1);
  assert.equal((await track()).refunded, 4);
  const sum = (await records())
    .filter((r: any) => r.kind === "income" && r.name === id)
    .reduce((s: number, r: any) => s + r.price, 0);
  assert.equal(sum, 0);
  await add("site", site);
});
