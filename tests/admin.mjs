// Exercise the Pages build and real server actions without touching a remote site or database.
import { chromium, webkit } from "playwright";
import { dispatch } from "../lib/service.ts";
import { transact } from "../lib/db.ts";
import { catalog } from "../lib/catalog.ts";
import { seed } from "../lib/seed.ts";
import { rights, roles, labels, tomorrow, day } from "../lib/model.ts";
import { randomUUID, createHash } from "node:crypto";
import assert from "node:assert/strict";
assert.ok(
  !process.env.DATABASE_URL &&
    !process.env.CENTER_GATEWAY_KEY &&
    !process.env.RESEND_API_KEY,
);
process.env.DATA_PATH = "memory://";
process.env.OWNER_EMAIL = "owner@example.test";
await transact(async ({ save }) => {
  for (const [i, role] of roles.entries()) {
    await save({
      kind: "user",
      id: "u" + i,
      email: i ? "staff" + i + "@example.test" : process.env.OWNER_EMAIL,
    });
    await save({
      kind: "session",
      owner: "u" + i,
      id: createHash("sha256")
        .update("s" + i)
        .digest("hex"),
      until: Date.now() + 600000,
    });
    if (i)
      await save({
        kind: "staff",
        id: "st" + i,
        owner: "u" + i,
        role,
        name: "Екип " + i,
      });
  }
});
const records = async () => (await dispatch({ action: "admin" }, "s0")).records;
const table = await dispatch(
  {
    action: "save",
    kind: "table",
    data: { name: "Маса 1", capacity: 6, active: true },
  },
  "s0",
);
const { token, pin } = (await records()).find((r) => r.id === table.id);
await dispatch({
  action: "order",
  token,
  pin,
  total: 12,
  cart: { i1: 2 },
  request: randomUUID(),
});
await dispatch(
  {
    action: "book",
    name: "Тестова резервация",
    phone: "0881234567",
    byPhone: true,
    date: tomorrow(),
    time: "11:00",
    duration: 2,
    kids: 4,
    adults: 2,
    total: 8,
    request: randomUUID(),
  },
  "s2",
);
const origin = "https://quarcotm.github.io/Detski/";
const browser = process.env.WEBKIT
  ? await webkit.launch({ executablePath: process.env.WEBKIT })
  : await chromium.launch({
      executablePath: process.env.CHROME || "/usr/bin/chromium",
    });
try {
  const p = await browser.newPage({ reducedMotion: "reduce" });
  const errors = [];
  let session = 0;
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  const accept = () => p.locator("dialog.decision .decision-yes").click();
  await p.route("**/*", async (r) => {
    const path = new URL(r.request().url()).pathname;
    if (path.includes("detski-web")) {
      const headers = {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "*",
      };
      try {
        const data =
          r.request().method() === "POST" ? r.request().postDataJSON() : null;
        return await r.fulfill({
          json: data
            ? await dispatch(data, "s" + session)
            : catalog([
                ...seed.filter((x) => x.kind !== "site"),
                (await records()).find((x) => x.kind === "site"),
                {
                  kind: "promo",
                  id: "old",
                  code: "RETIRED",
                  date: tomorrow(),
                  name: "Retired",
                  discount: 10,
                },
              ]),
          headers,
        });
      } catch (e) {
        console.error(e.message);
        return r.fulfill({ json: { error: e.message }, headers, status: 400 });
      }
    }
    if (!path.startsWith("/Detski/")) return r.abort();
    return r.fulfill({
      path: "./" + path.slice(8) + (path.endsWith("/") ? "index.html" : ""),
    });
  });
  p.setDefaultTimeout(7500);
  const button = (name) => p.getByRole("button", { name, exact: true });
  const fit = async () =>
    assert.ok(
      await p.evaluate(() =>
        [
          document.documentElement,
          ...document.querySelectorAll("dialog[open],.d-work"),
        ].every((x) => x.scrollWidth <= x.clientWidth + 1),
      ),
      p.url(),
    );
  const modules = () =>
    p
      .locator("[data-module]")
      .evaluateAll((nodes) => nodes.map((x) => x.dataset.module).sort());
  const dialog = p.locator("dialog.desk-dialog[open]");
  const close = () =>
    dialog.getByRole("button", { name: "Затвори", exact: true }).click();
  const go = async (k) => {
    if (p.viewportSize().width < 980) await button("Още").click();
    const b = p.locator('[data-module="' + k + '"]');
    if (!(await b.isVisible()))
      await b.locator("..").locator("summary").click();
    await b.click();
    await p
      .getByRole("heading", { name: labels[k], exact: true })
      .first()
      .waitFor();
    await fit();
  };
  const visible = (role) =>
    rights(role).filter(
      (k) =>
        !rights(role).includes("booking") ||
        !"kitchen order visit active card voucher birthday stock movement recipe supplier stats income expense shift table"
          .split(" ")
          .includes(k),
    );
  await assert.rejects(dispatch({ action: "slots", date: day() }), /телефон/);
  await assert.rejects(
    dispatch({ action: "book", date: day(), byPhone: true }),
    /право/,
  );
  await dispatch(
    {
      action: "slots",
      date: day(),
      byPhone: true,
      kids: 4,
      adults: 2,
      time: "11:00",
      duration: 2,
    },
    "s2",
  );
  for (const width of [1440, 320]) {
    await p.setViewportSize({ width, height: 830 });
    await p.goto(origin + "admin/");
    await p.locator(".d-work").waitFor();
    assert.deepEqual(await modules(), visible(roles[0]).sort());
    for (const k of visible(roles[0])) {
      await go(k);
      if (width === 320 && (await p.locator(".d-actions button").count())) {
        await p.locator(".d-actions button").first().click();
        await dialog.waitFor();
        await fit();
        await close();
      }
    }
    console.log(width, "px", visible(roles[0]).length, "modules");
  }
  await p.setViewportSize({ width: 390, height: 810 });
  await go("home");
  await p.locator(".party-months summary").click();
  await p.locator(".party-months table").waitFor();
  await fit();
  assert.doesNotMatch(
    await p.locator(".desk").innerText(),
    /Приеми дете|Кухня|Поръчки|посещение/i,
  );
  await p.locator(".easy-start button").first().click();
  await dialog.waitFor();
  await fit();
  await close();
  await dispatch(
    {
      action: "save",
      kind: "visit",
      data: {
        name: "Група 9",
        zone: "z2",
        rate: "r2",
        count: 2,
        start: (await import("../lib/model.ts")).now(),
      },
    },
    "s2",
  );
  await button("Глобално търсене").click();
  await dialog.locator("input").fill("DK-0001");
  await dialog.getByText("DK-0001", { exact: false }).click();
  await dialog.locator("[name=status]").selectOption("Потвърдена");
  await fit();
  await button("Запази").click();
  await accept();
  await dialog.waitFor({ state: "hidden" });
  assert.equal(
    (await records()).find((r) => r.kind === "booking").status,
    "Потвърдена",
  );
  async function reopen() {
    await button("Глобално търсене").click();
    await dialog.locator("input").fill("DK-0001");
    await dialog.getByText("DK-0001", { exact: false }).click();
  }
  await reopen();
  await dialog.getByText("Добави вътрешна бележка").click();
  await dialog.locator("textarea").fill("До прозореца");

  await close();
  await p.locator("dialog.decision .decision-no").click();
  assert.equal(await dialog.locator("textarea").inputValue(), "До прозореца");

  await button("Добави бележка").click();
  await dialog.waitFor({ state: "hidden" });
  await reopen();
  await dialog
    .locator(".party-memo")
    .getByText(/прозореца/)
    .waitFor();
  await dialog.getByText("Отбележи капаро на място").click();
  await dialog.locator("[name=amount]").fill("3.50");
  await button("Потвърди капарото").click();
  await accept();
  await dialog.waitFor({ state: "hidden" });
  await reopen();
  await dialog.getByText(/Остатък · 4.50/).waitFor();
  await p.evaluate(() => {
    const append = document.body.append.bind(document.body);
    document.body.append = (...args) => {
      append(...args);
      const frame = args[0];
      if (frame instanceof HTMLIFrameElement)
        frame.contentWindow.print = () => {
          window.printed = frame.contentDocument.body.innerText;
          frame.remove();
        };
    };
  });
  await button("План за печат").click();
  const printed = await p.evaluate(() => window.printed);
  assert.match(printed, /прозореца/);
  assert.doesNotMatch(printed, /0881234567|@example/);
  await fit();
  await close();
  await go("calendar");
  await button("Следващ ден").click();
  await button("Отпечатай деня").click();
  assert.match(await p.evaluate(() => window.printed), /DK-0001/);
  await p.locator(".d-slots button").filter({ hasText: "11:00" }).click();
  await p.locator(".d-slot-note").getByText("DK-0001").waitFor();
  await p.locator(".hall-blocks summary").click();
  await p.locator(".hall-blocks [name=begin]").selectOption("900");
  await p.locator(".hall-blocks [name=finish]").selectOption("960");
  await button("Блокирай периода").click();
  await accept();
  await button("Освободи").waitFor();
  await p
    .locator(".d-slots button")
    .filter({ hasText: "15:00" })
    .getByText("Блокирано")
    .waitFor();
  await fit();
  await button("Освободи").click();
  await accept();
  await button("Освободи").waitFor({ state: "detached" });
  const workshop = await dispatch(
    {
      action: "save",
      kind: "event",
      data: {
        name: "Работилница",
        date: tomorrow(),
        time: "14:00",
        capacity: 12,
        price: 0,
      },
    },
    "s0",
  );
  await dispatch({
    action: "signup",
    id: workshop.id,
    email: "guest@example.test",
  });
  const disco = await dispatch(
    {
      action: "save",
      kind: "event",
      data: {
        name: "Дискотека",
        date: tomorrow(),
        time: "17:00",
        capacity: 20,
        price: 0,
      },
    },
    "s0",
  );
  await dispatch({
    action: "signup",
    id: disco.id,
    email: "second@example.test",
  });
  await p.reload();
  await p.locator(".d-work").waitFor();
  await go("event");
  await p.locator(".d-entry").filter({ hasText: "Работилница" }).click();
  await button("Виж записаните (1 от 12)").click();
  await p
    .locator(".d-entry")
    .filter({ hasText: "guest@example.test" })
    .waitFor();
  assert.equal(await p.getByLabel("Филтър").inputValue(), workshop.id);
  await fit();
  assert.equal(await p.locator(".d-entry").count(), 1);
  await p.getByLabel("Филтър").selectOption(disco.id);
  assert.equal(await p.locator(".d-entry").count(), 1);
  assert.match(await p.locator(".d-entry").innerText(), /second@example.test/);
  await p.getByLabel("Филтър").selectOption("");
  assert.equal(await p.locator(".d-entry").count(), 2);
  await go("booking");
  await button("Днес").click();
  assert.equal(await p.locator(".d-entry").count(), 0);
  await button("Утре").click();
  await p.locator(".d-entry").first().click();
  await button("Промени дата, гости или меню").click();
  await button("Продължи").click();
  await p.locator('[data-time="12:00"]').click();
  for (let n = 0; n < 4; n++) await button("Продължи").click();
  await fit();
  await button("Запази промените").click();
  await accept();
  await dialog.waitFor({ state: "hidden" });
  const revised = (await records()).find((r) => r.bookingCode === "DK-0001");
  assert.equal(revised.time, "12:00");
  assert.equal(revised.paid, 3.5);
  assert.equal(revised.status, "Потвърдена");
  await button("Този уикенд").click();
  assert.equal(
    await p.locator(".d-entry").count(),
    [0, 6].includes(new Date(tomorrow()).getUTCDay()) ? 1 : 0,
  );
  await go("item");
  await p.locator(".d-entry").first().click();
  await button("Редакция").click();
  await dialog.locator("[name=price]").fill("9.25");
  await button("Запази").click();
  await dialog.waitFor({ state: "hidden" });
  assert.ok(
    (await records()).some((r) => r.kind === "item" && r.price === 9.25),
  );
  console.log("visit creation, code search, booking update, hall and menu ok");
  for (const [i, role] of roles.entries()) {
    session = i;
    await p.goto(origin + "admin/?session=" + i + "#stats");
    await p.locator(".d-work").waitFor();
    assert.deepEqual(await modules(), visible(role).sort());
    if (i >= 2) assert.equal(await p.locator(".d-finance").count(), 0);
    await fit();
    if (i === 3) {
      await p.getByText("Група 9").click();
      assert.ok(!(await dialog.innerText()).includes("€"));
      await close();
    }
    if (i === 5) {
      assert.ok(!(await p.locator(".d-work").innerText()).includes("€"));
      await button("Приета").click();
      await button("Приготвя се").waitFor();
      assert.equal((await records()).find((r) => r.kind === "order").stage, 1);
    }
    console.log(role, "ok");
  }
  session = 2;
  await p.goto(origin + "admin/#active");
  await p.locator(".easy-start").waitFor();
  assert.equal(await p.locator('[data-module="active"]').count(), 0);
  console.log("booking-only desk ok");
  session = -1;
  await p.goto(origin + "profile/?admin=1");
  await p
    .getByRole("heading", { name: "Служебен вход", exact: true })
    .waitFor();
  assert.doesNotMatch(
    await p.locator("body").innerText(),
    /Моят профил|Регистрация|Създай профил/,
  );
  await p.goto(origin + "prices/");
  await p.locator(".tariffs").waitFor();
  assert.doesNotMatch(await p.locator("body").innerText(), /RETIRED/);
  assert.equal(await p.locator('a[href*="/profile"]').count(), 0);
  await p.goto(origin + "birthday/?date=2099-04-12&duration=2");
  await p.locator('[data-time="10:00"]').click();
  for (let i = 0; i < 3; i++) await button("Продължи").click();
  await p.locator("#contact-name").fill("Test User");
  await p.locator("#contact-email").fill("test@example.test");
  await p.locator("#contact-phone").fill("0881234567");
  assert.equal(await p.locator("#contact-code").count(), 0);
  await button("Продължи").click();
  await button("Изпрати заявка").click();
  await p.getByText("Резервация · Нова").waitFor();
  assert.equal(
    (await records()).find(
      (r) => r.kind === "booking" && r.date === "2099-04-12",
    ).total,
    10,
  );
  await dispatch({
    action: "book",
    date: "2099-04-12",
    time: "13:00",
    duration: 2,
    kids: 5,
    adults: 1,
    name: "Guest",
    phone: "+359881234567",
    email: "test2@example.test",
    total: 10,
    request: randomUUID(),
  });
  session = 0;
  await p.goto(origin + "admin/#booking");
  await p.locator(".dup-label").first().waitFor();
  assert.equal(await p.locator(".dup-label").count(), 2);
  await p
    .locator(".d-entry")
    .filter({ hasText: "Възможно повторение" })
    .first()
    .click();
  await dialog.locator(".duplicate-note").waitFor();
  await fit();
  await close();
  await p.locator(".d-work").waitFor();
  await reopen();
  await dialog.locator("[name=status]").selectOption("Отказана");
  await button("Запази").click();
  await accept();
  await dialog.waitFor({ state: "hidden" });
  await reopen();
  await button("Отбележи върнато капаро").click();
  await accept();
  await dialog.waitFor({ state: "hidden" });
  await reopen();
  await dialog.getByText("Върнато капаро · 3.50 €", { exact: true }).waitFor();
  assert.equal(await button("Отбележи върнато капаро").count(), 0);
  await close();
  await p.locator(".party-tabs button").last().click();
  await p.locator(".d-entry").filter({ hasText: "DK-0001" }).waitFor();
  assert.equal(await p.locator(".dup-label").count(), 0);
  await fit();
  await go("site");
  await button("Редакция").click();
  await dialog.locator("[name=pauseBookings]").check();
  await dialog
    .locator("[name=pauseText]")
    .fill("Временно приемаме само телефонни заявки.");
  await button("Запази").click();
  await dialog.waitFor({ state: "hidden" });
  session = -1;
  await p.goto(origin + "birthday/");
  await p
    .getByText("Временно приемаме само телефонни заявки.", { exact: true })
    .waitFor();
  assert.equal(await p.locator(".booking-calendar").count(), 0);
  console.log("refund and public pause message ok");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
