import { randomBytes } from "node:crypto";
import { existsSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
if (!existsSync(".env.local")) {
  const password = randomBytes(20).toString("base64url");
  writeFileSync(
    ".env.local",
    "SITE_URL=http://localhost:3000\nLOCAL_MODE=1\nOWNER_EMAIL=owner@example.test\nLOCAL_PASSWORD=" +
      password +
      "\n",
    { mode: 0o600, flag: "wx" },
  );
  console.log(
    "Локалният собственик е owner@example.test. Паролата е в LOCAL_PASSWORD в личния файл .env.local.",
  );
}
process.loadEnvFile(".env.local");
if (
  process.env.DATABASE_URL ||
  process.env.CENTER_GATEWAY_KEY ||
  !process.env.LOCAL_MODE
)
  throw Error("Локалното стартиране изисква отделна тестова среда.");
console.log(
  "Сайт http://localhost:3000 · Управление http://localhost:3000/admin",
);
const result = spawnSync(
  process.execPath,
  [
    "node_modules/next/dist/bin/next",
    "dev",
    "--webpack",
    "-H",
    "127.0.0.1",
    "-p",
    "3000",
  ],
  { stdio: "inherit" },
);
process.exitCode = result.status ?? 1;
