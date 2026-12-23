import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const p = await browser.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const origin = process.env.SITE_URL || "http://localhost:3000";
  for (const width of [1440, 390, 320]) {
    await p.setViewportSize({ width, height: 950 });
    for (const path of [
      "/",
      "/zone/z0",
      "/birthday",
      "/events",
      "/menu",
      "/profile",
      "/legal/l0",
      "/track",
    ]) {
      const res = await p.goto(origin + path, { timeout: 60000 });
      await p.waitForTimeout(320);
      console.log(
        width,
        path,
        res.status(),
        await p.evaluate(() => document.documentElement.scrollWidth),
      );
      if (path === "/")
        await p.screenshot({ path: ".data-screen" + width + ".png" });
      assert.equal(res.status(), 200);
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
    }
  }
  if (
    process.env.LOCAL_PASSWORD &&
    process.env.LOCAL_MODE &&
    !process.env.DATABASE_URL
  ) {
    await p.goto(origin + "/admin");
    await p.locator("[name=email]").fill(process.env.OWNER_EMAIL);
    await p.locator("[name=password]").fill(process.env.LOCAL_PASSWORD);
    await p.locator("form button").first().click();
    await p.getByRole("heading", { name: "Табло" }).waitFor({ timeout: 8000 });
    console.log("admin ok");
    await p.setViewportSize({ width: 1366, height: 840 });
    const buttons = p.locator("[data-module]");
    for (let i = 0; i < (await buttons.count()); i++) {
      const b = buttons.nth(i),
        name = await b.getAttribute("aria-label");
      if (!(await b.isVisible()))
        await b.locator("..").locator("summary").click();
      await b.click();
      await p
        .getByRole("heading", { name, exact: true })
        .first()
        .waitFor({ timeout: 3000 });
      console.log(name);
    }
    await p.goto(origin + "/birthday?date=2099-04-12&duration=2");
    await p.locator(".chosen-date").click();
    await p.getByRole("button", { name: "12", exact: true }).click();
    const advance = () =>
      p.getByRole("button", { name: "Продължи" }).click({ timeout: 4000 });
    await advance();
    await p.locator('[data-time="10:00"]').click();
    await advance();
    const kids = p.getByLabel("Брой деца");
    await kids.fill("4");
    assert.ok(await p.getByRole("button", { name: "Продължи" }).isDisabled());
    await kids.fill("5");
    await advance();
    await advance();
    await p.getByLabel("Име на възрастен").fill("Browser Test");
    await p.getByLabel("Имейл", { exact: true }).fill("test@example.test");
    await p.getByLabel("Телефон").fill("+359881234567");
    await advance();
    await p.getByText("Изпрати заявка").click();
    await p.getByText("Резервация · Нова").waitFor({ timeout: 5000 });
    await p.getByRole("button", { name: "Откажи" }).click();
    await p.locator("dialog.decision .decision-yes").click();
    await p.getByText("Резервация · Отказана").waitFor({ timeout: 5000 });
    console.log("booking ok");
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
