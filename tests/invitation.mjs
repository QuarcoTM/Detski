import { chromium, webkit } from "playwright";
import { readFile } from "node:fs/promises";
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
  await p.addInitScript(() => {
    Object.defineProperty(navigator, "canShare", {
      value: ({ files }) => files.length === 1,
    });
    Object.defineProperty(navigator, "share", {
      value: async (data) => {
        if (data.url) {
          window.sharedSite = data.url;
          return;
        }
        window.shareResult = [
          Object.keys(data),
          data.files[0].name,
          data.files[0].size,
        ];
      },
    });
  });
  const errors = [];
  let submissions = 0,
    release;
  const slow = new Promise((resolve) => {
    release = resolve;
  });
  const origin = "https://quarcotm.github.io/Detski/";
  if (!process.env.WEBKIT)
    await p.context().grantPermissions(["clipboard-read", "clipboard-write"], {
      origin: new URL(origin).origin,
    });
  else
    await p.addInitScript(() =>
      Object.defineProperty(navigator, "clipboard", {
        value: {
          writeText: async (text) => {
            window.copiedText = text;
          },
          readText: async () => window.copiedText,
        },
      }),
    );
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
        if (data?.action === "book") submissions++;
        if (
          data &&
          ["month", "slots"].includes(data.action) &&
          (data.invitation || data.email || data.phone || data.name)
        )
          errors.push("Leaked invitation");
        if (!data) await slow;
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
  await p.setViewportSize({ width: 320, height: 780 });
  await p.goto(origin + "birthday/", { waitUntil: "commit" });
  await p.waitForFunction(
    () =>
      getComputedStyle(document.querySelector(".sk-birthday")).opacity === "1",
  );
  await fit();
  // WebKit waits for document load before taking a screenshot.
  if (!process.env.WEBKIT) await shot("pending");
  release();
  await p.locator(".month-grid").waitFor();
  assert.equal(await p.locator(".sk").count(), 0);
  for (const width of [390, 320, 1440]) {
    await p.emulateMedia({
      reducedMotion: width === 320 ? "reduce" : "no-preference",
    });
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
    await p.goto(origin + "birthday/");
    await p.getByText("Продължи резервацията", { exact: true }).click();
    await p.getByLabel("Искам дигитална покана").check();
    await advance();
    assert.equal(
      await p
        .locator(".booking-path [aria-current]")
        .innerText()
        .then((x) => x.includes("Гости")),
      true,
    );
    assert.equal(
      await p.locator(".invite-fields [aria-invalid=true]").count(),
      2,
    );
    assert.equal(
      await p.evaluate(() => document.activeElement.id),
      "invite-name",
    );
    await p.getByLabel("Малко име или прякор").fill("Дара");
    await p.getByLabel("Колко години").fill("7");
    await fit();
    await shot("invite" + width);
    await advance();
    await advance();
    assert.doesNotMatch(
      await p.evaluate(() => localStorage.getItem("detski.birthday.draft.v1")),
      /Дара|invitation|secret/,
    );
    const sent = submissions;
    assert.deepEqual(
      await p
        .locator(".booking-layout input:required")
        .evaluateAll((els) => els.map((el) => el.id)),
      ["contact-name", "contact-email", "contact-phone"],
    );
    assert.ok(
      await p
        .locator("label[for=contact-email]")
        .evaluate((el) =>
          getComputedStyle(el, "::before").content.includes("*"),
        ),
    );
    assert.equal(
      await p
        .locator("label[for=contact-note]")
        .evaluate((el) =>
          getComputedStyle(el, "::before").content.includes("*"),
        ),
      false,
    );
    await p.getByLabel("Име на възрастен").fill("Родител");
    await p.getByLabel("Имейл", { exact: true }).fill("гост@абв.бг");
    await p.getByLabel("Телефон").fill("089123456789");
    await advance();
    assert.equal(
      await p.locator(".booking-layout [aria-invalid=true]").count(),
      2,
    );
    assert.equal(
      await p.evaluate(() => document.activeElement.id),
      "contact-email",
    );
    assert.match(
      await p.locator("#contact-email-error").textContent(),
      /латиница/,
    );
    assert.match(
      await p.locator("#contact-phone-error").textContent(),
      /10 цифри/,
    );
    await fit();
    await shot("validation" + width);
    assert.equal(await p.getByText("Изпрати заявка").count(), 0);
    assert.equal(submissions, sent);
    await p.getByLabel("Имейл", { exact: true }).fill("test@");
    assert.match(
      await p.locator("#contact-email-error").textContent(),
      /пълен имейл/,
    );
    await p.getByLabel("Имейл", { exact: true }).fill("test@example.test");
    assert.equal(await p.locator("#contact-email-error").count(), 0);
    await advance();
    assert.equal(
      await p.evaluate(() => document.activeElement.id),
      "contact-phone",
    );
    assert.equal(
      await p.getByLabel("Име на възрастен").inputValue(),
      "Родител",
    );
    await p.getByLabel("Телефон").fill("+359881234567");
    assert.equal(
      await p.locator(".booking-layout [aria-invalid=true]").count(),
      0,
    );
    assert.equal(submissions, sent);
    await advance();
    await p.getByText("Изпрати заявка").click();
    await p.getByText("Резервация · Нова").waitFor();
    await fit();
    assert.equal(await p.locator(".invitation-preview").count(), 0);
    const secret = new URL(p.url()).hash.slice(1);
    assert.ok(secret);
    const record = await dispatch({ action: "track", secret });
    const short = record.personalCode;
    const visibleCode = p.locator(".personal-code");
    await visibleCode.waitFor();
    assert.match(await visibleCode.innerText(), /^DK-\d{4,}$/);
    assert.equal((await visibleCode.innerText()).replace(" ", ""), short);
    await p.getByText("Получихме заявката ви!").waitFor();
    assert.equal(
      await p.locator(".ticket").evaluate((e) => e === document.activeElement),
      true,
    );
    assert.equal(
      await p
        .locator(".celebrate > rect")
        .first()
        .evaluate((e) => getComputedStyle(e).animationName),
      width === 320 ? "none" : "party-burst",
    );
    await shot("copy" + width);
    await p.getByRole("button", { name: "Копирай кода" }).click();
    await p.getByText("Кодът е копиран.").waitFor();
    assert.equal(await p.evaluate(() => navigator.clipboard.readText()), short);
    await p.getByRole("button", { name: "Копирай линка" }).click();
    await p.getByText("Линкът е копиран.").waitFor();
    assert.equal(
      await p.evaluate(() => navigator.clipboard.readText()),
      origin + "track/#" + secret,
    );
    await p.reload();
    await visibleCode.waitFor();
    assert.equal(await p.locator(".celebrate").count(), 0);
    await p.goto(origin + "track/");
    await p
      .locator("#personal-code")
      .fill(width === 320 ? short.slice(3) : short);
    await p.locator("#lookup-phone").fill("088 123 4567");
    await p.getByRole("button", { name: "Провери" }).click();
    await visibleCode.waitFor();
    assert.equal(new URL(p.url()).hash, "");
    assert.equal(await visibleCode.innerText(), short);
    assert.equal(await p.getByText("Копирай линка").count(), 0);
    assert.equal(await p.getByText("Промени", { exact: true }).count(), 0);
    await fit();
    await shot("limited" + width);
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
    await p.goto(origin + "track/#" + secret);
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
    assert.equal(
      await p.evaluate(() => localStorage.getItem("detski.birthday.draft.v1")),
      null,
    );
    const dl = p.waitForEvent("download");
    await p.locator('a[download="pokana.png"]').click();
    const file = await dl;
    assert.equal(file.suggestedFilename(), "pokana.png");
    const png = await readFile(await file.path());
    assert.equal(png.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
    assert.equal(png.readUInt32BE(16), 1080);
    await p.locator(".invitation-preview button").click();
    assert.deepEqual(await p.evaluate(() => window.shareResult), [
      ["files"],
      "pokana.png",
      png.length,
    ]);
    await p.getByRole("button", { name: "Сподели сайта" }).click();
    assert.equal(await p.evaluate(() => window.sharedSite), origin);
    await p.getByRole("button", { name: "Откажи", exact: true }).click();
    await p.locator("dialog.decision").waitFor();
    await fit();
    await p.locator("dialog.decision .decision-yes").click();
    await p.getByText("Резервация · Отказана").waitFor();
    assert.equal(
      (await dispatch({ action: "track", secret })).invitation,
      undefined,
    );
    console.log(
      width,
      "404, opening, recovery form, calendar, field validation, booking, copy code/link, phone lookup, confirmation, PNG, cancellation OK",
    );
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
