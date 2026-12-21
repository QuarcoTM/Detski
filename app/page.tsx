import { transact } from "../lib/db";
import { exposed } from "../lib/model";
import Client from "./client";
import { notFound, redirect } from "next/navigation";
import { identity } from "../lib/service";
export const dynamic = "force-dynamic";
const titles: Record<string, string> = {
  home: "Детски център и детски кът Кюстендил",
  menu: "Ресторант с детски кът Кюстендил",
  birthday: "Детски рожден ден Кюстендил",
  events: "Детски събития",
  profile: "Моят профил",
  admin: "Управление",
  zone: "Детски площадки на закрито Кюстендил",
  legal: "Правна информация",
  track: "Проследяване",
};
type Args = { params: Promise<{ path?: string[] }> };
const base = process.env.SITE_URL || "http://localhost:3000";
export async function generateMetadata({ params }: Args) {
  const p = (await params).path || [];
  const rows = await transact(async ({ rows }) => rows, false, [
    "site",
    "zone",
    "legal",
  ]);
  const s = rows.find((x) => x.kind === "site")!;
  const title =
    (rows.find((x) => x.id === p[1])?.name || titles[p[0] || "home"]) +
    " | " +
    s.name;
  return {
    title,
    description: s.text,
    alternates: { canonical: base + "/" + p.join("/") },
    openGraph: {
      title,
      description: s.text,
      images: [new URL(s.image, base).href],
    },
    robots: {
      index: !s.sample && !["admin", "profile", "track"].includes(p[0]),
    },
  };
}
export default async function Page({ params }: Args) {
  const [route = "home", id, ...rest] = (await params).path || [];
  if (!Object.hasOwn(titles, route) || rest.length) notFound();
  if (route === "admin" && !(await identity())?.role)
    redirect("/profile?admin=1");
  const rows = await transact(
    async ({ rows }) =>
      rows
        .filter(
          (r) =>
            !r.hidden &&
            exposed.includes(r.kind) &&
            (r.kind !== "item" ||
              rows.some((c) => c.id === r.category && !c.hidden)),
        )
        .map((r) => {
          if (r.kind !== "zone") return r;
          const v = rows.filter(
            (x) => x.kind === "visit" && x.zone === r.id && !x.end,
          );
          return v.length
            ? { ...r, used: v.reduce((a, b) => a + b.count, 0) }
            : r;
        }),
    false,
    [...exposed, "visit"],
  );
  const s = rows.find((r) => r.kind === "site")!;
  if (
    ["zone", "legal"].includes(route)
      ? !rows.some((r) => r.kind === route && r.id === id)
      : !!id
  )
    notFound();
  return (
    <>
      {!s.sample && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "LocalBusiness",
              name: s.name,
              url: base,
              address: {
                "@type": "PostalAddress",
                addressLocality: "Кюстендил",
                streetAddress: s.address,
                addressCountry: "BG",
              },
              telephone: s.phone,
            }).replaceAll("<", "\\u003c"),
          }}
        />
      )}
      <Client rows={rows} route={route} id={id} />
    </>
  );
}
