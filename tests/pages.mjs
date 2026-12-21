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
    "zone/z1/",
    "menu/",
    "birthday/",
    "events/",
    "admin/",
    "legal/l0/",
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
    if (!path) {
      await p.locator(".scene img").evaluate((img) => img.decode());
      await p.screenshot({ path: ".data-pages-mobile.png" });
      await p.locator(".toggle svg").click();
      await p
        .locator('nav.show a[href="/Detski/zones/"]')
        .waitFor({ timeout: 5000 });
      await p.locator(".toggle svg").click();
      await p.locator("nav").waitFor({ state: "hidden" });
      await p.setViewportSize({ width: 1440, height: 950 });
      await p.screenshot({ path: ".data-pages-desktop.png" });
    }
    if (path === "admin/") assert.match(p.url(), /profile/);
    if (path === "birthday/") await p.getByText("Продължи").waitFor();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
