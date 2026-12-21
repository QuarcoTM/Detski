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
const result = await build({
  entryPoints: ["scripts/pages/main.jsx"],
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
const routes = {
  "": "Детски център и детски кът Кюстендил",
  menu: "Меню",
  birthday: "Запази рожден ден",
  events: "Събития",
  profile: "Моят профил",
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
for (const [route, title] of Object.entries(routes)) {
  const dir = out + "/" + route;
  mkdirSync(dir, { recursive: true });
  const url = host + "/" + (route ? route + "/" : "");
  writeFileSync(
    dir + "/index.html",
    `<!doctype html><html lang="bg"><head><meta charset="UTF-8"><link rel="icon" type="image/svg+xml" href="/Detski/public/sun.svg"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="referrer" content="no-referrer"><meta name="robots" content="noindex"><meta http-equiv="Content-Security-Policy" content="default-src 'self';script-src 'self';connect-src https://ufppcglkodrrgsiwcekh.supabase.co;img-src 'self' https: data: blob:;style-src 'self' 'unsafe-inline';frame-src https://maps.google.com https://www.google.com;object-src 'none';base-uri 'none'"><title>${title} | Лъчи</title><link rel="canonical" href="${url}"><meta property="og:image" content="${host}/public/0.webp"><meta property="og:title" content="${title} | Лъчи"><link rel="preconnect" href="https://ufppcglkodrrgsiwcekh.supabase.co"><link rel="stylesheet" href="${base}/web-assets/fonts.css"><link rel="stylesheet" href="${base}/web-assets/${cssName}">${!route ? '<link rel="preload" href="/Detski/public/0.webp" as="image">' : ""}<script defer src="${base}/web-assets/${js}"></script></head><body><div id="app"><div style="text-align:center;padding:25vh 0" role="status"><h2>Лъчи</h2>Зареждане…</div></div></body></html>`,
  );
}
writeFileSync(
  out + "/404.html",
  '<!doctype html><html lang="bg"><meta charset="utf-8"><title>Страницата не е намерена</title><a href="/Detski/">Към началото</a></html>',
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
