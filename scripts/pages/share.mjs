import { chromium } from "playwright";

import { readFile } from "node:fs/promises";

// Compose the link preview from the same local type, logo, hero and landscape.
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
});
try {
  const page = await browser.newPage({
    viewport: { width: 1200, height: 630 },
  });
  const html = (await readFile("index.html", "utf8"))
    .replaceAll("/Detski/", "/")
    .replace(/<link[^>]+as="fetch"[^>]+>/g, "")
    .replace(/<script[^>]*><\/script>/g, "")
    .replace(
      '<link rel="preconnect" href="https://ufppcglkodrrgsiwcekh.supabase.co">',
      "",
    );
  const origin = "https://example.test/";
  await page.route("**/*", (r) => {
    const url = new URL(r.request().url());
    url.search = "";
    if (url.href === origin)
      return r.fulfill({ contentType: "text/html", body: html });
    if (
      url.href.startsWith(origin) &&
      /^\/(web-assets|public)\/[a-zA-Z0-9._-]+$/.test(url.pathname)
    )
      return r.fulfill({ path: "." + url.pathname });
    return r.abort();
  });
  await page.goto(origin, { timeout: 8500 });
  await page.addStyleTag({
    content: `
    .public{--page:90%}
    .mast{position:absolute;top:64px;left:62px;}
    .mast:after,.mast nav,.end-nav,.hero-links,.controls,.portals,.visit-feature,.celebration,.foot-inner,.local{display:none}
    .brand{font-size:33px;}
    .cover{padding:42px 0 0;grid-template-columns:45% 55%}
    .cover-copy{padding-top:158px}
    .cover h1{font-size:73px}
    .cover p{font-size:21px;margin-right:2%;max-width:22em}
    .foot{position:absolute;inset:auto 0 0;padding-bottom:22px}
    .valley{height:115px}
  `,
  });
  await page.evaluate(async () => {
    await document.fonts.ready;
    await document.querySelector(".scene img").decode();
  });
  await page.screenshot({ path: "public/kyustendil.jpg", quality: 91 });
} finally {
  await browser.close();
}
