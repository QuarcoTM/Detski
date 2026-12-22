import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
import { dispatch } from "../lib/service.ts";
import { catalog } from "../lib/catalog.ts";
import { seed } from "../lib/seed.ts";
import { transact } from "../lib/db.ts";
import { createHash } from "node:crypto";
process.env.DATA_PATH = "memory://";
assert.ok(!process.env.DATABASE_URL && !process.env.CENTER_GATEWAY_KEY);
process.env.OWNER_EMAIL = "owner@example.test";
await transact(async ({ save }) => {
  await save({ kind: "user", id: "u0", email: process.env.OWNER_EMAIL });
  await save({
    kind: "session",
    id: createHash("sha256").update("test-session").digest("hex"),
    owner: "u0",
    until: Date.now() + 360000,
  });
});
const browser = process.env.WEBKIT
  ? await webkit.launch({ executablePath: process.env.WEBKIT })
  : await chromium.launch({
      executablePath: process.env.CHROME || "/usr/bin/chromium",
    });
try {
  const p = await browser.newPage();
  const errors = [];
  const origin = "https://quarcotm.github.io/Detski/";
  p.on("pageerror", (e) => errors.push(e.message));
  await p.route("**/*", async (r) => {
    if (r.request().url().startsWith("blob:")) return r.continue();
    let path = new URL(r.request().url()).pathname;
    if (path.includes("detski-web")) {
      const headers = {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "*",
      };
      try {
        const data =
          r.request().method() === "POST" ? r.request().postDataJSON() : null;
        if (data && ["month", "slots"].includes(data.action) && data.invitation)
          errors.push("Leaked invitation");
        const json = data ? await dispatch(data) : catalog(seed);
        return await r.fulfill({ json, headers });
      } catch (e) {
        return r.fulfill({ json: { error: e.message }, headers, status: 400 });
      }
    }
    if (!path.startsWith("/Detski/")) return r.abort();
    if (path.includes("lost-page"))
      return r.fulfill({ path: "./404.html", status: 404 });
    return r.fulfill({
      path: "./" + path.slice(8) + (path.endsWith("/") ? "index.html" : ""),
    });
  });
  p.setDefaultTimeout(13000);
  const fit = async () =>
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  const shot = async (label) => {
    if (process.env.SHOTS)
      await p.screenshot({ path: process.env.SHOTS + label + ".png" });
  };
  for (const width of [390, 320, 1440]) {
    await p.setViewportSize({ width, height: width > 500 ? 960 : 840 });
    const res = await p.goto(origin + "lost-page/");
    assert.equal(res.status(), 404);
    await p.locator(".lost h1").waitFor();
    await fit();
    await shot("lost" + width);
    await p.goto(origin + "contacts/");
    await p.locator("article .open-now").waitFor();
    await p.goto(origin + "profile/");
    await p.getByText("Забравена парола?").click();
    await p.getByText("Поискай линк").waitFor();
    await p.goto(origin + "birthday/");
    await p.locator("[data-state=free]").first().waitFor();
    await fit();
    await shot("date" + width);
    await p.goto(origin + "birthday/?date=2099-04-12&duration=2");
    await p.locator('[data-time="10:00"]').click();
    const advance = () => p.getByRole("button", { name: "Продължи" }).click();
    await advance();
    await p.getByLabel("Искам дигитална покана").check();
    await p.getByLabel("Малко име или прякор").fill("Дара");
    await p.getByLabel("Колко години").fill("7");
    await fit();
    await shot("invite" + width);
    await advance();
    await advance();
    await p.getByLabel("Име на възрастен").fill("Browser Test");
    await p.getByLabel("Имейл", { exact: true }).fill("test@example.test");
    await p.getByLabel("Телефон").fill("+359000000000");
    await advance();
    await p.getByText("Изпрати заявка").click();
    await p.getByText("Резервация · Нова").waitFor();
    await fit();
    assert.equal(await p.locator(".invitation-preview").count(), 0);
    const secret = new URL(p.url()).hash.slice(1);
    assert.ok(secret);
    const record = await dispatch({ action: "track", secret });
    await dispatch(
      {
        action: "manage",
        id: record.id,
        status: "Потвърдена",
        tables: 1,
        private: false,
      },
      "test-session",
    );
    await p.reload();
    const image = p.locator(".invitation-preview img");
    await image.waitFor();
    await image.evaluate((el) => el.decode());
    assert.equal(await image.evaluate((el) => el.naturalWidth), 1080);
    await fit();
    if (process.env.SHOTS)
      await image.screenshot({
        path: process.env.SHOTS + "pokana" + width + ".png",
      });
    await shot("receipt" + width);
    assert.equal(await p.locator('a[download="pokana.png"]').count(), 1);
    assert.ok((await image.getAttribute("src")).startsWith("blob:"));
    p.once("dialog", (d) => d.accept());
    await p.getByRole("button", { name: "Откажи", exact: true }).click();
    await p.getByText("Резервация · Отказана").waitFor();
    assert.equal(
      (await dispatch({ action: "track", secret })).invitation,
      undefined,
    );
    console.log(
      width,
      "404, opening, recovery form, calendar, booking, confirmation, PNG, cancellation OK",
    );
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
