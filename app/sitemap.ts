import { sections } from "../lib/routes";
import { transact } from "../lib/db";
export const dynamic = "force-dynamic";
export default async function sitemap() {
  const zones = await transact(
    async ({ rows }) =>
      rows.filter((r) => !r.hidden).map((r) => "/zone/" + r.id),
    false,
    ["zone"],
  );
  return [
    "/",
    "/birthday",
    "/events",
    "/menu",
    ...Object.keys(sections).map((x) => "/" + x),
    ...zones,
  ].map((path) => ({
    url: (process.env.SITE_URL || "http://localhost:3000") + path,
  }));
}
