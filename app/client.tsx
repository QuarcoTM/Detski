"use client";
import { imagePath, sitePath } from "../lib/site-path";
import Link from "next/link";
import { useState, useEffect } from "react";
import {
  UserRound,
  MapPin,
  CalendarDays,
  ArrowUpRight,
  Menu,
  X,
  ArrowRight,
  CakeSlice,
  Clock,
  ChevronDown,
  Sun,
  Utensils,
  Phone,
} from "lucide-react";
import { Rows, Row, money, day } from "../lib/model";
import { Birthday, Food, Profile, Events } from "./flows";
import Admin from "./admin";
function Sunshine() {
  return (
    <svg viewBox="0 0 64 64" width="48" aria-hidden="true">
      {Array.from({ length: 12 }, (_, i) => (
        <path
          key={i}
          d="M32 3v5"
          stroke="#f6ad2d"
          strokeWidth="4.6"
          strokeLinecap="round"
          transform={"rotate(" + i * 30 + " 32 32)"}
        />
      ))}
      <circle cx="32" cy="32" r="20" fill="#ffce55" />
      <path
        d="M25 29v3m14-3v3m-12 5q5 6 10 0"
        fill="none"
        stroke="#294338"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}
function Hero({ s }: { s: Row }) {
  const words = s.heading.split(" ");
  return (
    <section className="hero wrap">
      <div className="intro">
        <span className="location">
          <MapPin size={17} />
          Кюстендил, България
        </span>
        <h1>
          {words.slice(0, -1).join(" ")}{" "}
          <em>
            {words.at(-1)}
            <svg viewBox="0 0 330 20" preserveAspectRatio="none">
              <path
                d="M5 14Q146 -3 324 11"
                stroke="var(--yellow)"
                strokeWidth="9"
                strokeLinecap="round"
                fill="none"
              />
            </svg>
          </em>
        </h1>
        <p>{s.text}</p>
        <div className="actions">
          <Link className="btn yellow" href="/birthday">
            <CakeSlice />
            Запази рожден ден
          </Link>
          <a href="#zones" className="more">
            Разгледай детските зони <ArrowRight size={19} />
          </a>
        </div>
      </div>
      <div className="visual">
        <img
          src={imagePath(s.image)}
          fetchPriority="high"
          alt="Интериор на детския център"
        />
        <svg className="rays" viewBox="0 0 100 90">
          <path
            d="M10 60l33 9M30 17l26 31M81 7l-4 32"
            stroke="#ffbf3d"
            strokeLinecap="round"
            strokeWidth="10"
          />
        </svg>
        <svg className="flower" viewBox="-54 -54 108 108">
          {Array.from({ length: 8 }, (_, i) => (
            <ellipse
              key={i}
              rx="19"
              ry="25"
              cy="-27"
              fill="#ffa480"
              transform={"rotate(" + 45 * i + ")"}
            />
          ))}
          <circle r="30" fill="#ffa480" />
          <path
            d="M-11 -7v6M10 -7v6M-12 8Q0 22 13 8"
            stroke="#243f38"
            strokeWidth="4"
            strokeLinecap="round"
            fill="none"
          />
        </svg>
        <svg className="loop" viewBox="0 0 154 94">
          <path
            d="M6 80C45 87 108 28 79 11S34 83 145 38"
            fill="none"
            stroke="#83bfea"
            strokeWidth="8"
            strokeLinecap="round"
          />
        </svg>
      </div>
    </section>
  );
}
export default function Client({
  rows,
  route,
  id,
}: {
  rows: Rows;
  route: string;
  id?: string;
}) {
  const list = (k: string) => rows.filter((r) => r.kind === k),
    s = list("site")[0],
    z = rows.find((x) => x.id === id);
  const [open, toggle] = useState(false),
    [pic, zoom] = useState(""),
    [cookies, consent] = useState(false);
  useEffect(() => {
    if (location.search.includes("cookies")) consent(true);
  }, []);
  const brand = (
    <Link className="brand" href="/">
      {s.logo ? <img src={imagePath(s.logo)} alt="" /> : <Sunshine />}
      {s.name}
    </Link>
  );
  const gallery = (items: Rows) => (
    <div className="grid3">
      {items.map((r) => (
        <button className="photo" key={r.id} onClick={() => zoom(r.image)}>
          <img loading="lazy" src={imagePath(r.image)} alt={r.name} />
        </button>
      ))}
    </div>
  );
  const prices = (zone?: string) =>
    list("rate")
      .filter((r) => !zone || r.zone === zone)
      .map((r) => (
        <div key={r.id} className="line">
          <div>
            <b>
              {rows.find((x) => x.id === r.zone)?.age} · {r.name}
            </b>
            <p>
              {r.minutes} мин · след това {money(r.fee)} за всеки започнати{" "}
              {r.step} мин
            </p>
          </div>
          <strong>{money(r.price)}</strong>
        </div>
      ));
  if (route === "admin") return <Admin rows={rows} />;
  return (
    <div
      style={{ "--ink": s.green, "--yellow": s.accent } as React.CSSProperties}
    >
      <header className="wrap">
        {brand}
        <nav className={open ? "show" : ""} onClick={() => toggle(false)}>
          {[
            ["/", "Начало"],
            ["/#zones", "Детски зони"],
            ["/birthday", "Рождени дни"],
            ["/menu", "Меню"],
            ["/#prices", "Цени"],
            ["/events", "Събития"],
            ["/#contacts", "Контакти"],
          ].map(([href, name]) => (
            <a
              className={
                href === (route === "home" ? "/" : "/" + route) ? "current" : ""
              }
              key={href}
              href={sitePath(href)}
            >
              {name}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-4">
          <Link aria-label="Профил" href="/profile">
            <UserRound size={23} />
          </Link>
          <Link className="btn" href="/birthday">
            <CalendarDays size={18} />
            Резервирай
          </Link>
          <button
            className="mobile"
            aria-label="Меню"
            onClick={() => toggle(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </header>
      {s.closed && <div className="notice">Центърът е временно затворен.</div>}
      <main>
        {route === "home" ? (
          <>
            <Hero s={s} />
            <section id="zones" className="wrap zones">
              <h2>
                <i />
                Детски зони
                <i />
              </h2>
              <div className="grid3">
                {list("zone").map((r) => (
                  <a
                    href={sitePath("/zone/" + r.id)}
                    key={r.id}
                    className="zone"
                    style={{ background: r.color }}
                  >
                    <img src={imagePath(r.image)} alt={r.name} />
                    <span className="badge" style={{ background: r.color }}>
                      {r.age}
                    </span>
                    <div>
                      <h3>{r.name}</h3>
                      <ArrowUpRight />
                    </div>
                    {r.used != null && (
                      <p>
                        В момента {r.used} от {r.capacity} деца
                      </p>
                    )}
                  </a>
                ))}
              </div>
            </section>
            <div className="wrap lower">
              <Sample s={s} />
              <div className="grid2">
                <article>
                  <Sun />
                  <h2>Една обща зала</h2>
                  <p>{s.hall}</p>
                  <Link className="more" href="/birthday">
                    Планирай празник <ArrowRight />
                  </Link>
                </article>
                <article>
                  <Utensils />
                  <h2>Кухня и бар</h2>
                  <p>{s.food}</p>
                  <Link className="more" href="/menu">
                    Към менюто <ArrowRight />
                  </Link>
                </article>
              </div>
              <section id="prices">
                <h2>Цени за свободна игра</h2>
                {prices()}
              </section>
              <section>
                <h2>Пакети за рожден ден</h2>
                {list("package").map((r) => (
                  <a
                    className="line"
                    key={r.id}
                    href={sitePath("/birthday?package=" + r.id)}
                  >
                    <div>
                      <h3>{r.name}</h3>
                      <p>
                        {r.text} · 2 часа + {money(r.child)} на дете
                      </p>
                    </div>
                    <strong>
                      {money(r.price)} <ArrowUpRight />
                    </strong>
                  </a>
                ))}
                {list("promo")
                  .filter((x) => x.date >= day())
                  .map((r) => (
                    <p key={r.id}>
                      {r.name} · −{r.discount}% с код {r.code}
                    </p>
                  ))}
              </section>
              <section>
                <h2>Предстоящи събития</h2>
                <Events rows={rows} compact />
              </section>
              <section>
                <h2>Галерия</h2>
                {gallery(list("gallery"))}
              </section>
              <section>
                <h2>Често задавани въпроси</h2>
                {list("faq").map((r) => (
                  <details key={r.id}>
                    <summary>
                      {r.name}
                      <ChevronDown />
                    </summary>
                    <p>{r.text}</p>
                  </details>
                ))}
              </section>
              <section id="contacts" className="grid2">
                <div>
                  <Clock />
                  <h2>Работно време</h2>
                  {s.hours}
                  {list("holiday").map((x) => (
                    <p key={x.id}>
                      {x.date} ·{" "}
                      {x.closed
                        ? "Затворено"
                        : x.open + ":00 – " + x.close + ":00"}
                    </p>
                  ))}
                </div>
                <div>
                  <Phone />
                  <h2>Контакти</h2>Кюстендил, България
                  <p>{s.address || "Точният адрес предстои да бъде обявен."}</p>
                  <a href={"tel:" + s.phone}>{s.phone}</a>{" "}
                  <a href={"mailto:" + s.email}>{s.email}</a>
                  {s.address && (
                    <iframe
                      loading="lazy"
                      title="Карта"
                      width="100%"
                      src={
                        "https://maps.google.com/maps?output=embed&q=" +
                        encodeURIComponent(s.address + ", Кюстендил")
                      }
                    />
                  )}
                </div>
              </section>
            </div>
          </>
        ) : (
          <div className="wrap sub">
            <Sample s={s} />
            {route === "zone" && z ? (
              <>
                <article className="grid2" style={{ background: z.color }}>
                  <div>
                    <b>{z.age}</b>
                    <h1>{z.name}</h1>
                    {!z.confirmed && (
                      <b>Примерно оборудване · очаква потвърждение</b>
                    )}
                    <p>{z.text}</p>
                    <h3>Правила</h3>
                    <p>{z.rules}</p>
                  </div>
                  <img src={imagePath(z.image)} alt={z.name} />
                </article>
                {prices(id)}
                {gallery(list("gallery").filter((x) => x.zone === id))}
              </>
            ) : route === "legal" && z ? (
              <>
                <h1>{z.name}</h1>
                <p className="whitespace-pre-line">{z.text}</p>
              </>
            ) : route === "menu" ? (
              <Food rows={rows} />
            ) : route === "profile" ? (
              <Profile />
            ) : route === "events" ? (
              <>
                <h1>Календар на събитията</h1>
                <Events rows={rows} />
              </>
            ) : (
              <Birthday rows={rows} track={route === "track"} />
            )}
          </div>
        )}
      </main>
      <footer>
        <div className="wrap flex flex-wrap items-center justify-between gap-5">
          {brand}
          {list("legal").map((x) => (
            <a key={x.id} href={sitePath("/legal/" + x.id)}>
              {x.name}
            </a>
          ))}
          <button onClick={() => consent(true)}>Бисквитки</button>
          <Link href="/admin">Екип</Link>
        </div>
      </footer>
      {pic && (
        <div role="dialog" className="overlay" onClick={() => zoom("")}>
          <button aria-label="Затвори">
            <X />
            <img src={pic} alt="Галерия" />
          </button>
        </div>
      )}
      {cookies && (
        <div className="overlay">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              localStorage.consent = JSON.stringify(
                Object.fromEntries(new FormData(e.currentTarget)),
              );
              consent(false);
            }}
          >
            <h3>Бисквитки</h3>Използваме само необходимите за вход.
            Допълнителните са изключени по подразбиране.
            {["Статистика", "Маркетинг"].map((x) => (
              <label key={x}>
                <input
                  type="checkbox"
                  name={x}
                  defaultChecked={!!JSON.parse(localStorage.consent || "{}")[x]}
                />
                {x}
              </label>
            ))}
            <button className="btn">Запази</button>
          </form>
        </div>
      )}
    </div>
  );
}
function Sample({ s }: { s: Row }) {
  return s.sample ? (
    <small>Примерни данни, цени и визуализации · очакват потвърждение</small>
  ) : null;
}
