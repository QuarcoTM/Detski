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
  p.on("dialog", (d) => d.accept());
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
                ...seed,
                ...(await records()).filter((r) => r.kind === "promo"),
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
  const dialog = p.locator("dialog[open]");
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
  await dialog.waitFor({ state: "hidden" });
  assert.equal(
    (await records()).find((r) => r.kind === "booking").status,
    "Потвърдена",
  );
  await go("calendar");
  await button("Следващ ден").click();
  await p.locator(".d-slots button").filter({ hasText: "11:00" }).click();
  await p.locator(".d-slot-note").getByText("DK-0001").waitFor();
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
  session = 0;
  await p.goto(origin + "admin/?test=promo#promo");
  await p.getByRole("heading", { name: "Промокод", exact: true }).waitFor();
  await button("Нов промокод").click();
  for (const [key, value] of Object.entries({
    name: "Тестов код",
    code: "TEST10",
    discount: "10",
    date: day(),
  })) {
    await dialog.locator('[name="' + key + '"]').fill(value);
  }
  await button("Запази").click();
  await dialog.waitFor({ state: "hidden" });
  await button("Нов промокод").click();
  await button("Сума в евро (€)").click();
  await dialog.locator("[name=code]").fill("EURO10");
  await dialog.locator("[name=discount]").fill("10");
  await dialog.locator("[name=date]").fill(day());
  await fit();
  await button("Запази").click();
  await dialog.waitFor({ state: "hidden" });
  const fixed = (await records()).find(
    (r) => r.kind === "promo" && r.code === "EURO10",
  );
  assert.equal(fixed.discountUnit, "eur");
  const promo = (await records()).find(
    (r) => r.kind === "promo" && r.code === "TEST10",
  );
  assert.equal(promo.discount, 10);
  const quote = {
    action: "slots",
    date: "2099-04-12",
    duration: 2,
    kids: 5,
    adults: 1,
    code: "TEST10",
  };
  const euro = { ...quote, code: "EURO10", date: "2099-06-11" };
  const subtotal = await dispatch({
    ...euro,
    kids: 10,
    cart: { i4: 5, i13: 5 },
  });
  assert.equal(subtotal.total, 67.5);
  assert.equal(subtotal.savings, 10);
  assert.equal((await dispatch(euro)).total, 0);
  assert.equal(
    (await dispatch({ ...euro, byPhone: true, kids: 4 }, "s2")).total,
    0,
  );
  const saved = await dispatch({
    ...euro,
    action: "book",
    name: "Test User",
    phone: "0881234567",
    email: "test@example.test",
    request: randomUUID(),
    kids: 8,
    time: "10:00",
    total: 6,
  });
  assert.equal(saved.total, 6);
  const updatePromo = (patch) =>
    dispatch(
      { action: "save", kind: "promo", data: { ...promo, ...patch } },
      "s0",
    );
  for (const patch of [{ date: "2020-01-01" }, { hidden: true }]) {
    await updatePromo(patch);
    await assert.rejects(dispatch(quote), /Невалиден промокод/);
  }
  await updatePromo({ hidden: false });
  await assert.rejects(
    dispatch({
      ...quote,
      action: "book",
      name: "Test User",
      phone: "0881234567",
      email: "test@example.test",
      request: randomUUID(),
      time: "10:00",
      total: 1,
    }),
    /Проверете сумата/,
  );
  session = -1;
  await p.goto(origin + "prices/");
  await p.getByText(/Тестов код.*TEST10/).waitFor();
  await p.goto(origin + "birthday/?date=2099-04-12&duration=2");
  await p.locator('[data-time="10:00"]').click();
  for (let i = 0; i < 3; i++) await button("Продължи").click();
  await p.locator("#contact-name").fill("Test User");
  await p.locator("#contact-email").fill("test@example.test");
  await p.locator("#contact-phone").fill("0881234567");
  const input = p.locator("#contact-code");
  await input.fill("WRONG");
  await p.getByText("Невалиден промокод.").first().waitFor();
  assert.ok(await button("Продължи").isDisabled());
  await input.fill("EURO10");
  await p.getByText("Спестявате 10.00 €").waitFor();
  await input.fill("TEST10");
  await p.locator(".mobile-total").getByText("9.00 €").waitFor();
  await button("Продължи").click();
  await button("Изпрати заявка").click();
  await p.getByText("Резервация · Нова").waitFor();
  assert.equal(
    (await records()).find((r) => r.kind === "booking" && r.code === "TEST10")
      .total,
    9,
  );
  console.log("promo ok");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
