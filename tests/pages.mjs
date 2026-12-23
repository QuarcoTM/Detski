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
  await p.addInitScript(() => {
    document.addEventListener("readystatechange", () => {
      if (document.readyState === "interactive")
        window.initialPhoto = document.querySelector(".scene img");
    });
  });
  const errors = [];
  let catalogs = 0,
    documents = 0;
  p.on("request", (r) => {
    if (r.url().endsWith("?catalog")) catalogs++;
    if (r.resourceType() === "document") documents++;
  });
  async function checkReveal() {
    assert.ok(
      await p.evaluate(
        () =>
          window.initialPhoto &&
          window.initialPhoto === document.querySelector(".scene img"),
      ),
      "Keep the original photo during hydration",
    );
    assert.equal(
      await p.locator(".entered").count(),
      0,
      "No entrances before scrolling",
    );
    await p.mouse.move(0, 0);
    const card = p.locator(".portal").last();
    await p.evaluate(() => document.fonts.ready);
    await card.evaluate((el) => {
      window.scrollTo(0, 0);
      if (el.getBoundingClientRect().top < innerHeight)
        throw Error("Expected an offscreen card");
    });
    assert.equal(
      await card.evaluate((el) => getComputedStyle(el).opacity),
      "0",
    );
    // Stop just before the reveal line. Nothing should start on a timer.
    await card.evaluate((el) =>
      scrollBy(0, el.getBoundingClientRect().top - innerHeight + 8),
    );
    await p.waitForTimeout(200);
    assert.ok(
      await card.evaluate(
        (el) =>
          el.classList.contains("awaiting") &&
          getComputedStyle(el).opacity === "0",
      ),
    );
    const samples = await card.evaluate(
      (el) =>
        new Promise((resolve) => {
          const values = [],
            start = performance.now();
          scrollBy(0, 150);
          function tick(now) {
            values.push(Number(getComputedStyle(el).opacity));
            if (now - start < 1200) requestAnimationFrame(tick);
            else resolve(values);
          }
          requestAnimationFrame(tick);
        }),
    );
    assert.equal(samples[0], 0);
    assert.equal(samples.at(-1), 1);
    assert.ok(samples.filter((o) => o > 0 && o < 1).length >= 4);
    assert.ok(
      samples.every((v, i) => !i || v >= samples[i - 1]),
      "A section must never flash back to transparent",
    );
    await p.evaluate(() => scrollTo(0, 0));
    await card.scrollIntoViewIfNeeded();
    assert.ok(
      await card.evaluate(
        (el) =>
          !el
            .getAnimations()
            .some((animation) => animation.animationName === "arrive") &&
          getComputedStyle(el).opacity === "1",
      ),
    );
    await p.evaluate(() => scrollTo(0, 0));
    console.log("Reveal", samples.length, "frames, opacity 0 → 1, no replay");
  }
  async function checkCall() {
    const button = p.locator(".mast .call");
    assert.equal(await button.innerText(), "Набери");
    const link = await button.getAttribute("href");
    if (link) {
      assert.match(link, /^tel:\+?\d{7,15}$/);
      assert.equal(await p.locator(".foot .call").getAttribute("href"), link);
    } else {
      await button.click();
      const notice = p.locator(".call-note");
      await notice.waitFor({ timeout: 3000 });
      assert.match(await notice.innerText(), /няма обявен телефонен номер/);
      await notice.getByRole("button").click();
      await notice.waitFor({ state: "hidden" });
    }
  }
  async function checkVisit() {
    await p.setViewportSize({ width: 390, height: 900 });
    await p.goto(site);
    await p.locator('main[aria-busy="false"]').waitFor();
    await p.locator(".finder").scrollIntoViewIfNeeded();
    const ages = p.locator(".age-choice button");
    assert.equal(await ages.count(), 3);
    for (const i of [1, 2, 0]) {
      await ages.nth(i).click();
      assert.equal(await ages.nth(i).getAttribute("aria-pressed"), "true");
      assert.equal(
        await p.locator(".finder .btn").getAttribute("href"),
        `/Detski/zone/z${i}/`,
      );
      const photo = p.locator('.photo-arch img[aria-hidden="false"]');
      await photo.evaluate((img) => img.decode());
      assert.equal(
        await photo.getAttribute("alt"),
        await p.locator(".age-copy h3").innerText(),
      );
    }
    const invite = p.locator(".invitation");
    await invite.scrollIntoViewIfNeeded();
    assert.match(
      await invite.innerText(),
      /За 1–4 деца резервирайте по телефона/,
    );
    assert.equal(await invite.locator("form").count(), 0);
    assert.equal(
      await invite.locator(".more").getAttribute("href"),
      "/Detski/parties/",
    );
    await invite.locator(".btn").click();
    await p.waitForURL(site + "birthday/");
    await p.locator('[data-date][aria-pressed="true"]').waitFor();
    const proceed = p.getByRole("button", { name: "Продължи" });
    for (const width of [320, 390]) {
      await p.setViewportSize({ width, height: 840 });
      assert.ok(
        await p
          .locator(".booking-calendar,.month-bar,.same-day,.same-day strong")
          .evaluateAll(
            (els) =>
              els.length === 4 &&
              els.every((el) => el.scrollWidth <= el.clientWidth + 1),
          ),
      );
    }
    const month = p.locator(".month-bar span");
    const original = await month.innerText();
    assert.match(original, /[а-я]/i);
    await p.getByRole("button", { name: "Следващ месец" }).click();
    assert.notEqual(await month.innerText(), original);
    assert.ok(await proceed.isDisabled());
    await p.getByRole("button", { name: "Предишен месец" }).click();
    assert.equal(await month.innerText(), original);
    await p.goto(site + "birthday/?date=2099-02-02&duration=5");
    await p.locator(".chosen-date").waitFor();
    assert.equal(
      await p.locator('.durations [aria-pressed="true"]').innerText(),
      "5 ч.",
    );
    const slot = p.locator('[data-time="10:00"]');
    await slot.waitFor({ timeout: 15000 });
    assert.equal(await slot.innerText(), "10:00");
    assert.doesNotMatch(
      await p.locator(".party-slots").innerText(),
      /места|място/,
    );
    await slot.click();
    assert.equal(
      await p.locator(".time-result strong").innerText(),
      "10:00–15:00",
    );
    assert.match(
      await p.locator(".time-result").innerText(),
      /Остават \d+ места/,
    );
    await p.locator(".durations button").first().click();
    await p.locator('.party-slots[aria-busy="false"] button').first().waitFor();
    assert.equal(await slot.getAttribute("aria-pressed"), "true");
    assert.equal(
      await p.locator(".time-result strong").innerText(),
      "10:00–12:00",
    );
    await p.locator('[data-time="18:00"]').click();
    await p.locator(".durations button").last().click();
    await p.locator('.party-slots[aria-busy="false"] button').first().waitFor();
    assert.ok(await proceed.isDisabled());
    assert.match(await p.locator(".time-result").innerText(), /18:00/);
    await p.locator(".durations button").first().click();
    await p.locator('[data-time="18:00"][aria-pressed="true"]').waitFor();
    await slot.click();
    await p.locator(".chosen-date").click();
    await p.locator('[data-date="2099-02-03"]').click();
    await proceed.click();
    await p.locator('[data-time="10:00"][aria-pressed="true"]').waitFor();
    await proceed.click();
    const kids = p.getByRole("spinbutton", { name: "Брой деца" });
    await kids.fill("4");
    const message = p.locator('.same-day[role="alert"]');
    assert.match(
      await message.innerText(),
      /За 4 деца можете да резервирате по телефона/,
    );
    assert.ok(await message.locator(".call").isVisible());
    assert.ok(await proceed.isDisabled());
    await kids.fill("5");
    await message.waitFor({ state: "hidden" });
    await proceed.click();
    const back = p.getByRole("button", { name: "Назад", exact: true });
    const meals = p.locator(".party-meal");
    await meals.first().waitFor();
    assert.ok(await proceed.isEnabled());
    await back.click();
    await kids.fill("10");
    await proceed.click();
    await meals.first().waitFor();
    assert.ok(await proceed.isDisabled());
    await meals.first().locator(".fill-meals").click();
    assert.equal(await meals.first().locator("input").inputValue(), "10");
    await meals.first().locator('[aria-label^="Намали"]').click();
    assert.ok(await proceed.isDisabled());
    await meals.nth(1).locator('[aria-label^="Добави"]').click();
    await proceed.click();
    await p.getByLabel("Име на възрастен").waitFor();
    await back.click();
    assert.equal(await meals.first().locator("input").inputValue(), "9");
    assert.equal(await meals.nth(1).locator("input").inputValue(), "1");
    await back.click();
    await back.click();
    await p.locator(".chosen-date").click();
    await p.locator('[data-date="2099-02-03"][aria-pressed="true"]').waitFor();
    console.log("Zone selection, calendar, slot retention and meal mix passed");
    await p.setViewportSize({ width: 1440, height: 950 });
  }
  async function checkSwipe() {
    for (const [direction, index] of [
      [-1, 1],
      [1, 0],
    ]) {
      await p.emulateMedia({
        reducedMotion: index ? "no-preference" : "reduce",
      });
      await p.locator(".photos").evaluate((target, direction) => {
        for (const [type, x] of [
          ["touchstart", 180],
          ["touchend", 180 + direction * 100],
        ]) {
          const point = new Touch({
            identifier: 1,
            target,
            clientX: x,
            clientY: 150,
          });
          target.dispatchEvent(
            new TouchEvent(type, {
              bubbles: true,
              touches: type === "touchstart" ? [point] : [],
              changedTouches: [point],
            }),
          );
        }
      }, direction);
      await p.waitForFunction(
        (i) =>
          document
            .querySelectorAll(".photos img")
            [i].getAttribute("aria-hidden") === "false",
        index,
        { timeout: 3500 },
      );
      assert.equal(
        await p
          .locator(".art .plane")
          .evaluate((el) => getComputedStyle(el).animationName),
        index ? "glide" : "none",
      );
    }
    await p.emulateMedia({ reducedMotion: "no-preference" });
  }
  async function checkHero() {
    assert.equal(
      await p.locator("#invitation-title").innerText(),
      "Детски рожден ден",
    );
    assert.equal(await p.locator(".photos img[alt*='пързалка']").count(), 1);
    assert.equal(await p.locator('img[src*="rooms.webp"]').count(), 0);
    await p
      .locator(".scene img")
      .evaluateAll((images) => Promise.all(images.map((img) => img.decode())));
    const positions = () =>
      p
        .locator(".cover h1,.hero-links,.controls,.portals")
        .evaluateAll((nodes) =>
          nodes.map((el) => el.getBoundingClientRect().toJSON()),
        );
    const fixed = await positions();
    for (let i = 1; i <= 4; i++) {
      await p.getByRole("button", { name: "Следваща снимка" }).click();
      await p
        .locator(".photos img")
        .nth(i % 4)
        .evaluate((img) => img.decode());
      await p.locator('.photos img[aria-hidden="false"]').nth(0).waitFor();
      await p.waitForFunction(
        (n) =>
          document
            .querySelectorAll(".photos img")
            [n]?.getAttribute("aria-hidden") === "false",
        i % 4,
      );
      assert.deepEqual(await positions(), fixed);
      if (i === 3 && p.viewportSize().width === 390) {
        await p.waitForTimeout(760);
        await p.screenshot({ path: ".data-slide.png" });
      }
    }
  }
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
    if (path === "admin/") await p.waitForURL(/profile/);
    await p.locator('main[aria-busy="false"]').waitFor({ timeout: 15000 });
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
    const widthBefore = p.viewportSize();
    for (const width of [320, 390, 430]) {
      await p.setViewportSize({ width, height: 840 });
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        path + " at " + width,
      );
    }
    await p.setViewportSize(widthBefore);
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
      await checkCall();
      await checkReveal();
      await checkSwipe();
      for (const feature of await p.locator(".visit-feature").all()) {
        await feature.scrollIntoViewIfNeeded();
        await feature
          .locator("img")
          .first()
          .evaluate((img) => img.decode());
      }
      await p.locator(".valley").scrollIntoViewIfNeeded();
      await p.locator(".valley.entered").waitFor({ timeout: 3500 });
      await p.locator(".foot .fine button").click();
      await p.getByRole("button", { name: "Запази", exact: true }).click();
      await p.evaluate(() => window.scrollTo(0, 0));
      await checkHero();
      await p.waitForTimeout(760);
      await p.screenshot({ path: ".data-pages-mobile.png", fullPage: true });
      await p.locator(".toggle svg").click();
      await p
        .locator('nav.show a[href="/Detski/zones/"]')
        .waitFor({ timeout: 5000 });
      await p.locator(".toggle svg").click();
      await p.locator("nav").waitFor({ state: "hidden" });
      await p.setViewportSize({ width: 1440, height: 950 });
      await checkCall();
      assert.ok(
        await p.locator(".mast").evaluate((el) => {
          const [brand, nav, end] = [".brand", "nav", ".end-nav"].map(
            (selector) => el.querySelector(selector).getBoundingClientRect(),
          );
          return nav.left - brand.right > 14 && end.left - nav.right > 14;
        }),
      );
      await checkHero();
      await p.waitForTimeout(760);
      await p.screenshot({ path: ".data-pages-desktop.png", fullPage: true });
      const startCount = catalogs;
      await p.locator('nav a[href="/Detski/zones/"]').click();
      await p.locator(".zone").first().click();
      await p.locator("article").waitFor();
      await p.goBack();
      await p.locator(".zone").first().waitFor();
      await p.locator('nav a[href="/Detski/parties/"]').click();
      await p.locator(".package a").first().click();
      await p.locator(".party-summary").waitFor();
      assert.equal(documents, 1);
      assert.equal(catalogs, startCount);
      console.log(
        "Hero stable at 390 and 1440. In-page routes",
        documents,
        "document,",
        catalogs,
        "catalog request(s)",
      );
      await checkVisit();
      await p.goto(site + "birthday/");
      await p.getByRole("button", { name: "Започни отначало" }).click();
      await p.locator(".booking-calendar").waitFor();
    }
    if (path === "admin/") assert.match(p.url(), /profile/);
    if (path === "parties/" || path === "birthday/")
      assert.match(
        await p.locator(".same-day").innerText(),
        /За 1–4 деца резервирайте по телефона/,
      );
    if (path === "contacts/") {
      await p.evaluate(() =>
        Object.defineProperty(navigator, "share", { value: undefined }),
      );
      await p.getByRole("button", { name: "Сподели сайта" }).click();
      const share = p.locator(".share-window");
      await share.waitFor();
      assert.equal(await share.locator("input").inputValue(), site);
      await share.locator("img").evaluate((el) => el.decode());
      assert.equal(
        await share.locator("img").evaluate((el) => el.naturalWidth),
        1200,
      );
      await p.keyboard.press("Escape");
      await share.waitFor({ state: "hidden" });
    }
    if (path === "faq/") {
      const question = p
        .locator("details")
        .filter({ hasText: "по-малко от 5 деца" });
      await question.locator("summary").click();
      assert.match(await question.innerText(), /само за онлайн резервации/);
    }
    if (path === "birthday/") {
      await p.locator(".party-summary").waitFor();
      await p
        .getByText("Резервации за днес приемаме само по телефона.", {
          exact: false,
        })
        .first()
        .waitFor();
      const today = await p.evaluate(() =>
        new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Sofia" }),
      );
      const todayCell = p.locator('[data-date="' + today + '"]');
      if (await todayCell.count()) assert.ok(await todayCell.isDisabled());
      assert.ok(
        (await p
          .locator('[data-date][aria-pressed="true"]')
          .getAttribute("data-date")) > today,
      );
      await p
        .getByRole("button", { name: "Продължи" })
        .click({ timeout: 15000 });
      await p.getByRole("heading", { name: "Избери час" }).waitFor();
      const slots = p.locator(".party-slots");
      await p
        .locator('.party-slots[aria-busy="false"]')
        .waitFor({ timeout: 15000 });
      if (await slots.locator("button").count()) {
        assert.match(
          await slots.locator("button").first().innerText(),
          /^\d\d:\d\d$/,
        );
        assert.doesNotMatch(await slots.innerText(), /места|място/);
        assert.ok(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        );
      }
    }
    if (path === "prices/")
      await p.locator(".tariff .age-link").first().waitFor();
    if (path === "gallery/") {
      const photos = await p
        .locator(".photo img")
        .evaluateAll((imgs) => imgs.map((img) => img.src));
      assert.equal(new Set(photos).size, photos.length);
      assert.ok(photos.some((src) => src.endsWith("/2.webp?rope-bridge")));
      assert.ok(!photos.some((src) => src.includes("rooms.webp")));
    }
    if (path === "menu/") {
      assert.doesNotMatch(await p.locator("main").innerText(), /палачинка/i);
      assert.equal(await p.locator('img[src*="menu8.webp"]').count(), 0);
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
