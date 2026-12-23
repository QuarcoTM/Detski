import { build } from "esbuild";
import { createHash } from "node:crypto";
import { mkdirSync } from "node:fs";
if (!process.env.OWNER_EMAIL) throw Error("Set OWNER_EMAIL");
mkdirSync(".data-build", { recursive: true });
const modules = {
  postgres: "postgres@3.4.9",
  "@supabase/supabase-js": "@supabase/supabase-js@2.99.1",
  zod: "zod@4.3.6",
  stripe: "stripe@20.4.0",
  resend: "resend@6.9.3",
};
await build({
  entryPoints: ["supabase/functions/detski-web/index.ts"],
  bundle: true,
  format: "esm",
  platform: "neutral",
  treeShaking: true,
  outfile: ".data-build/web.js",
  external: ["node:*"],
  define: { "process.env": "centerEnv" },
  banner: {
    js: `const centerEnv={BOOKING_ALERT_EMAIL:Deno.env.get('DETSKI_BOOKING_ALERT_EMAIL'),RESEND_API_KEY:Deno.env.get('DETSKI_RESEND_API_KEY'),MAIL_FROM:Deno.env.get('DETSKI_MAIL_FROM'),SUPABASE_URL:Deno.env.get('SUPABASE_URL'),SUPABASE_PUBLISHABLE_KEY:Deno.env.get('SUPABASE_ANON_KEY'),SITE_URL:'https://quarcotm.github.io/Detski',DATABASE_URL:'edge',DETSKI_OWNER_HASH:'${createHash("sha256").update(process.env.OWNER_EMAIL.toLowerCase()).digest("hex")}'};`,
  },
  plugins: [
    {
      name: "edge",
      setup(ctx) {
        ctx.onResolve({ filter: /.*/ }, (a) => {
          if (a.path in modules)
            return { path: "npm:" + modules[a.path], external: true };
          if (a.path === "./db" && a.importer.endsWith("/lib/service.ts"))
            return {
              path: process.cwd() + "/supabase/functions/detski-web/db.ts",
            };
          if (
            ["next/headers", "@electric-sql/pglite", "./gateway"].includes(
              a.path,
            )
          )
            return { path: a.path, namespace: "adapter" };
        });
        ctx.onLoad({ filter: /.*/, namespace: "adapter" }, () => ({
          contents:
            "export const viaGateway=()=>false;export function cookies(){throw Error()}export const gateway=cookies,snapshot=cookies,PGlite=cookies;",
        }));
      },
    },
  ],
});
