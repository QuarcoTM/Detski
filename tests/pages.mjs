import { chromium } from "playwright";
import assert from "node:assert/strict";

const site = "https://quarcotm.github.io/Detski/";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  ...(process.env.HTTPS_PROXY
    ? { proxy: { server: process.env.HTTPS_PROXY } }
    : {}),
});
try {
  const p = await browser.newPage({ viewport: { width: 390, height: 900 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 200));
  });
  p.on("requestfailed", (r) =>
    console.log(r.url().slice(0, 85), r.failure().errorText),
  );
  if (!process.env.LIVE)
    await p.route(site + "**", async (r) => {
      let path = new URL(r.request().url()).pathname.slice("/Detski/".length);
      if (path.endsWith("/") || !path) path += "index.html";
      if (path.includes("..")) return r.abort();
      try {
        await r.fulfill({ path: "./" + path });
      } catch {
        await r.abort();
      }
    });
  for (const path of [
    "",
    "zones/",
    "prices/",
    "hall/",
    "faq/",
    "contacts/",
    "parties/",
    "gallery/",
    "zone/z0/",
    "zone/z1/",
    "zone/z2/",
    "menu/",
    "birthday/",
    "events/",
    "admin/",
    "legal/l0/",
    "legal/l1/",
    "legal/l2/",
    "legal/l3/",
    "profile/",
    "track/",
  ]) {
    const res = await p.goto(site + path, { waitUntil: "domcontentloaded" });
    console.log(path, res.status());
    await p.locator("header").waitFor({ timeout: 15000 });
    await p.waitForTimeout(300);
    assert.equal(
      await p.locator('a[href^="/"]:not([href^="/Detski/"])').count(),
      0,
    );
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    const footer = p.locator("footer.foot");
    await footer.waitFor();
    assert.equal(await footer.locator(".directory").count(), 3);
    assert.notEqual(
      await footer.evaluate((el) => getComputedStyle(el).backgroundColor),
      await p
        .locator("body")
        .evaluate((el) => getComputedStyle(el).backgroundColor),
    );
    if (!path) {
      await p.evaluate(() => document.fonts.ready);
      assert.ok(
        await p
          .locator(".mast .brand")
          .evaluate(
            (el) =>
              el.getBoundingClientRect().right <
              document.querySelector(".end-nav").getBoundingClientRect().left,
          ),
      );
      await p.locator(".foot .fine button").click();
      await p.getByRole("button", { name: "Запази", exact: true }).click();
      await p.evaluate(() => window.scrollTo(0, 0));
      await p.locator(".scene img").evaluate((img) => img.decode());
      await p.screenshot({ path: ".data-pages-mobile.png", fullPage: true });
      await p.locator(".toggle svg").click();
      await p
        .locator('nav.show a[href="/Detski/zones/"]')
        .waitFor({ timeout: 5000 });
      await p.locator(".toggle svg").click();
      await p.locator("nav").waitFor({ state: "hidden" });
      await p.setViewportSize({ width: 1440, height: 950 });
      await p.screenshot({ path: ".data-pages-desktop.png", fullPage: true });
    }
    if (path === "admin/") assert.match(p.url(), /profile/);
    if (path === "birthday/") {
      await p.locator(".party-summary").waitFor();
      await p
        .getByRole("button", { name: "Продължи" })
        .click({ timeout: 15000 });
      await p.getByRole("heading", { name: "Свободен час" }).waitFor();
    }
    if (path === "prices/")
      await p.locator(".tariff .age-link").first().waitFor();
    if (path === "menu/") {
      await p.locator(".chips button").nth(1).click();
      assert.equal(
        await p.locator(".chips button").nth(1).getAttribute("aria-pressed"),
        "true",
      );
    }
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
