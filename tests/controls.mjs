import { chromium, webkit } from "playwright";
import { seed } from "../lib/seed.ts";
import { catalog } from "../lib/catalog.ts";
import { day, roles, rights } from "../lib/model.ts";
import assert from "node:assert/strict";
const browser = process.env.WEBKIT
  ? await webkit.launch({ executablePath: process.env.WEBKIT })
  : await chromium.launch({
      executablePath: process.env.CHROME || "/usr/bin/chromium",
    });
const origin = "https://quarcotm.github.io/Detski/";
try {
  const p = await browser.newPage({ reducedMotion: "reduce" });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(7500);
  const current = {
    email: "example@example.test",
    role: roles[0],
    name: "Test",
  };
  const folder = process.env.SHOTS;
  const snap = async (name, el) => {
    if (folder) await el.screenshot({ path: folder + name + ".png" });
  };
  await p.route("**/*", (r) => {
    const path = new URL(r.request().url()).pathname;
    if (path.includes("detski-web")) {
      const data =
        r.request().method() === "POST" ? r.request().postDataJSON() : null;
      const json = !data
        ? catalog(seed)
        : data.action === "month"
          ? { dates: { [data.date]: "free" } }
          : data.action === "slots"
            ? { slots: [], total: 10, lines: [] }
            : { current, records: seed, access: rights(current.role) };
      return r.fulfill({
        json,
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Headers": "*",
        },
      });
    }
    if (!path.startsWith("/Detski/")) return r.abort();
    return r.fulfill({
      path: "./" + path.slice(8) + (path.endsWith("/") ? "index.html" : ""),
    });
  });
  const style = (el) =>
    el.evaluate((n) => {
      const s = getComputedStyle(n);
      return [
        s.borderRadius,
        s.fontSize,
        s.minHeight,
        s.color,
        s.backgroundColor,
      ];
    });
  const fit = async () =>
    assert.ok(
      await p.evaluate(
        () =>
          document.documentElement.scrollWidth <= innerWidth &&
          [
            ...document.querySelectorAll(".month-grid,.d-controls,.d-picker"),
          ].every((e) => e.scrollWidth <= e.clientWidth + 1),
      ),
    );
  for (const width of [320, 390, 1280]) {
    if (p.url().startsWith(origin)) await p.evaluate(() => localStorage.clear());
    await p.setViewportSize({ width, height: 900 });
    await p.goto(origin + "birthday/");
    const grid = p.locator(".month-grid");
    await grid.locator(".calendar-key").waitFor();
    await p.evaluate(() => document.fonts.ready);
    await grid.getByLabel("Следващ месец").click();
    const dayOne = grid.locator("[data-date$='-01']");
    await dayOne.click();
    const chosen = await dayOne.getAttribute("data-date");
    const selectedStyle = await style(dayOne);
    await fit();
    await snap("public" + width, grid);
    await p.goto(origin + "events/");
    const month = p.locator('input[type="month"]');
    await month.waitFor();
    const field = await style(month);
    await p.goto(origin + "admin/#calendar");
    await grid.waitFor();
    const date = p.locator(".d-picker input");
    assert.equal(await date.inputValue(), day());
    await grid.getByLabel("Следващ месец").click();
    assert.equal(await date.inputValue(), chosen);
    assert.deepEqual(
      await style(grid.locator("[aria-pressed=true]")),
      selectedStyle,
    );
    assert.deepEqual(await style(date), field);
    await fit();
    await snap("desk" + width, grid);
    await p.goto(origin + "admin/#booking");
    const select = p.getByLabel("Филтър");
    await select.waitFor();
    assert.deepEqual(await style(select), field);
    await select.selectOption("Нова");
    assert.equal(await select.inputValue(), "Нова");
    const search = p.locator(".d-insearch input");
    await search.focus();
    await fit();
    await snap("filters" + width, p.locator(".d-register"));
    console.log(width, "OK", field);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
