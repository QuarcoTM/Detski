import { sections } from "../lib/routes";
import { catalog } from "../lib/catalog";
import { transact } from "../lib/db";
import { exposed } from "../lib/model";
import Client from "./client";
import { notFound, redirect } from "next/navigation";
import { identity, mailEnabled } from "../lib/service";
export const dynamic = "force-dynamic";
const titles: Record<string, string> = {
  ...sections,
  home: "Детски кът Кюстендил",
  menu: "Ресторант с детски кът Кюстендил",
  birthday: "Детски рожден ден Кюстендил",
  events: "Детски събития",
  profile: "Служебен вход",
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
    icons: { icon: s.logo || "/bear.svg" },
    alternates: { canonical: base + "/" + p.join("/") },
    twitter: { card: "summary_large_image" },
    openGraph: {
      type: "website",
      url: base + "/" + p.join("/"),
      title,
      description: s.text,
      locale: "bg_BG",
      siteName: s.name + " · Кюстендил",
      images: [
        new URL(
          s.image === "/play.webp" && s.name === "Детски център" && !s.logo
            ? "/kyustendil.jpg?interiors"
            : s.image,
          base,
        ).href,
      ],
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
    async ({ rows }) => catalog(rows, mailEnabled()),
    false,
    [...exposed, "settings", "visit"],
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
