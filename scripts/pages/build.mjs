import { build } from "esbuild";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
import postcss from "postcss";
import tailwind from "@tailwindcss/postcss";
import path from "node:path";
const out = ".",
  assets = "web-assets",
  base = "/Detski",
  host = "https://quarcotm.github.io" + base,
  endpoint = "https://ufppcglkodrrgsiwcekh.supabase.co/functions/v1/detski-web";
mkdirSync(out, { recursive: true });
mkdirSync(assets, { recursive: true });
const sharedOptions = {
  alias: {
    "next/link": "./scripts/pages/next.jsx",
    "next/navigation": "./scripts/pages/next.jsx",
  },
  bundle: true,
  jsx: "automatic",
  minify: true,
  target: "es2020",
  define: {
    "process.env.NEXT_PUBLIC_BASE_PATH": JSON.stringify(base),
    "process.env.NEXT_PUBLIC_DETSKI_API": JSON.stringify(endpoint),
    "process.env.NODE_ENV": '"production"',
  },
};
await build({
  ...sharedOptions,
  entryPoints: ["scripts/pages/landing.jsx"],
  platform: "node",
  packages: "external",
  outfile: ".data-build/home.cjs",
});
const routes = {
  "": "Детски кът Кюстендил",
  zones: "Детски зони",
  parties: "Рождени дни",
  prices: "Цени",
  gallery: "Галерия",
  hall: "Обща зала",
  contacts: "Контакти",
  faq: "Често задавани въпроси",
  menu: "Меню",
  birthday: "Запази рожден ден",
  events: "Събития",
  profile: "Служебен вход",
  admin: "Управление",
  track: "Проследяване",
  "zone/z0": "0–3 години",
  "zone/z1": "3–8 години",
  "zone/z2": "8+ години",
  "legal/l0": "Поверителност",
  "legal/l1": "Общи условия",
  "legal/l2": "Правила за посещение",
  "legal/l3": "Условия за резервации",
};
const { prerender, landingRows, renderMissing } = (await import("../../.data-build/home.cjs"))
  .default;
const result = await build({
  ...sharedOptions,
  entryPoints: ["scripts/pages/main.jsx"],
  define: {
    ...sharedOptions.define,
    PAGE_TITLES: JSON.stringify(routes),
    LANDING_ROWS: JSON.stringify(landingRows),
  },
  outdir: assets,
  entryNames: "app-[hash]",
  metafile: true,
});
const js = path.basename(
  Object.keys(result.metafile.outputs).find((x) => x.endsWith(".js")),
);
const css = (
  await postcss([tailwind({ optimize: true })]).process(
    readFileSync("app/style.css", "utf8"),
    { from: "app/style.css" },
  )
).css;
await build({
  stdin: {
    contents:
      '@import "@fontsource-variable/manrope";@import "@fontsource-variable/nunito";',
    loader: "css",
    resolveDir: process.cwd(),
  },
  bundle: true,
  minify: true,
  loader: { ".woff2": "file" },
  outdir: assets,
  entryNames: "fonts",
  assetNames: "[name]-[hash]",
});
const cssName =
  "site-" +
  createHash("sha256").update(css).digest("hex").slice(0, 10) +
  ".css";
writeFileSync(assets + "/" + cssName, css);
for (const [route, title] of Object.entries(routes)) {
  const dir = out + "/" + route;
  mkdirSync(dir, { recursive: true });
  const url = host + "/" + (route ? route + "/" : "");
  writeFileSync(
    dir + "/index.html",
    `<!doctype html><html lang="bg"><head><meta charset="UTF-8"><link rel="icon" type="image/svg+xml" href="/Detski/public/bear.svg"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="referrer" content="no-referrer"><meta name="robots" content="noindex"><meta http-equiv="Content-Security-Policy" content="default-src 'self';script-src 'self';connect-src https://ufppcglkodrrgsiwcekh.supabase.co;img-src 'self' https: data: blob:;style-src 'self' 'unsafe-inline';frame-src https://maps.google.com https://www.google.com;object-src 'none';base-uri 'none'"><title>${title} | Детски център</title><link rel="canonical" href="${url}"><meta property="og:type" content="website"><meta property="og:description" content="Три зони за игра, рождени дни и време за семейството в Кюстендил."><meta property="og:image:type" content="image/jpeg"><meta property="og:image" content="${host}/public/kyustendil.jpg?interiors"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="Детски център в Кюстендил · Щастието е детска игра."><meta property="og:locale" content="bg_BG"><meta property="og:url" content="${url}"><meta property="og:site_name" content="Детски център · Кюстендил"><meta name="theme-color" content="#fffbf3"><meta name="description" content="Семеен детски център в Кюстендил с три зони за игра, рождени дни, кухня и бар."><meta name="twitter:image" content="${host}/public/kyustendil.jpg?interiors"><meta name="twitter:card" content="summary_large_image"><meta property="og:title" content="${title} | Детски център"><link rel="preconnect" href="https://ufppcglkodrrgsiwcekh.supabase.co">${route === "admin" ? "" : `<link rel="preload" href="${endpoint}?catalog" as="fetch" crossorigin="anonymous">`}<link rel="stylesheet" href="${base}/web-assets/fonts.css"><link rel="stylesheet" href="${base}/web-assets/${cssName}">${!route ? '<link rel="preload" href="/Detski/public/play.webp?interiors" as="image">' : ""}<script defer src="${base}/web-assets/${js}"></script></head><body><div id="app">${prerender(route, title)}</div></body></html>`,
  );
}
writeFileSync(
  out + "/404.html",
  `<!doctype html><html lang="bg"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><meta name="referrer" content="no-referrer"><title>404 · Страницата не е намерена | Детски център Кюстендил</title><link rel="icon" href="${base}/public/bear.svg"><link rel="stylesheet" href="${base}/web-assets/fonts.css"><link rel="stylesheet" href="${base}/web-assets/${cssName}"></head><body>${renderMissing()}</body></html>`,
);

writeFileSync(
  out + "/sitemap.xml",
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    Object.keys(routes)
      .filter((x) => !["admin", "track", "profile"].includes(x))
      .map(
        (x) => "<url><loc>" + host + "/" + (x ? x + "/" : "") + "</loc></url>",
      )
      .join("") +
    "</urlset>",
);
