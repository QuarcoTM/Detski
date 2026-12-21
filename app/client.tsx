"use client";
import { imagePath, sitePath } from "../lib/site-path";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  ChevronDown,
  Clock,
  Menu,
  MapPin,
  UserRound,
  X,
} from "lucide-react";
import { Rows, Row, money, day } from "../lib/model";
import { links, more, sections } from "../lib/routes";
import { Brand, Home } from "./identity";
import { Birthday, Food, Profile, Events } from "./flows";
import Admin from "./admin";
const url = (key: string) => sitePath(key === "home" ? "/" : "/" + key);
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

  const [expanded, expand] = useState(false);
  useEffect(() => {
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        toggle(false);
        expand(false);
        zoom("");
        consent(false);
      }
    };
    const dismiss = (e: Event) => {
      if (
        !e
          .composedPath()
          .some((el) => el instanceof HTMLElement && el.tagName === "HEADER")
      ) {
        toggle(false);
        expand(false);
      }
    };
    document.addEventListener("keydown", close);
    document.addEventListener("click", dismiss);
    return () => {
      document.removeEventListener("keydown", close);
      document.removeEventListener("click", dismiss);
    };
  }, []);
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
  const current =
    route === "zone" ? "zones" : route === "birthday" ? "parties" : route;
  const link = ([key, name]: string[]) => (
    <a
      key={key}
      href={url(key)}
      aria-current={current === key ? "page" : undefined}
      className={current === key ? "current" : ""}
    >
      {name}
    </a>
  );
  const image = (key: string) =>
    imagePath(
      list("gallery").find((r) => r.id === key)?.image || "/" + key + ".webp",
    );
  const packages = list("package");
  return (
    <div
      className="public"
      style={{ "--ink": s.green, "--yellow": s.accent } as React.CSSProperties}
    >
      <header className="mast">
        <Brand site={s} />
        <nav
          id="navigation"
          aria-label="Основна навигация"
          className={open ? "show" : ""}
        >
          {links.map(link)}
          <Link className="mobile" href="/profile">
            Профил
          </Link>
          <div className="extra-nav">
            <button onClick={() => expand(!expanded)} aria-expanded={expanded}>
              Още <ChevronDown size={16} />
            </button>
            <div className={expanded ? "extras expanded" : "extras"}>
              {more.map(link)}
            </div>
          </div>
        </nav>
        <div className="end-nav">
          <Link className="profile-link" aria-label="Профил" href="/profile">
            <UserRound size={23} />
          </Link>
          <Link className="btn reserve" href="/birthday">
            <CalendarDays size={18} />
            Резервирай
          </Link>
          <button
            className="mobile toggle"
            aria-label={open ? "Затвори менюто" : "Отвори менюто"}
            aria-expanded={open}
            aria-controls="navigation"
            onClick={() => toggle(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </header>
      {s.closed && <div className="notice">Центърът е временно затворен.</div>}
      <main>
        {route === "home" ? (
          <Home site={s} gallery={list("gallery")} />
        ) : (
          <div className={"wrap sub page-" + route}>
            {s.sample &&
              ["menu", "prices", "parties", "birthday", "contacts"].includes(
                route,
              ) && <small className="sample-note">Примерни данни и цени</small>}
            <div className="crumb">
              <Link href="/">Начало</Link>
              <span>/</span>
              {route === "zone" ? (
                <Link href="/zones">Детски зони</Link>
              ) : route === "birthday" ? (
                <Link href="/parties">Рождени дни</Link>
              ) : (
                sections[route] ||
                z?.name ||
                (
                  {
                    profile: "Моят профил",
                    menu: "Меню",
                    track: "Моята резервация",
                    events: "Събития",
                  } as Record<string, string>
                )[route]
              )}
            </div>
            {route === "zones" ? (
              <>
                <h1>Детски зони</h1>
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

                <div className="chips">
                  <Link className="btn" href="/prices">
                    Цени за игра <ArrowRight size={18} />
                  </Link>
                  <Link className="chip" href="/gallery">
                    Галерия
                  </Link>
                </div>
              </>
            ) : route === "zone" && z ? (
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

                <Link className="more" href="/zones">
                  Всички зони <ArrowRight />
                </Link>
              </>
            ) : route === "parties" ? (
              <>
                <section className="feature">
                  <div>
                    <h1>Рождени дни</h1>
                    <p>
                      Празнична маса в общата зала и време за игра с приятели.
                      Изберете пакет и добавете меню, украса или аниматор.
                    </p>
                    <Link className="btn" href="/birthday">
                      <CalendarDays size={19} />
                      Запази рожден ден
                    </Link>
                  </div>
                  <img src={image("party")} alt="Рожден ден с торта и балони" />
                </section>
                <div className="cards">
                  {packages.map((r) => (
                    <a
                      key={r.id}
                      className="panel package"
                      href={sitePath("/birthday?package=" + r.id)}
                    >
                      <ArrowUpRight />
                      <h3>{r.name}</h3>
                      <p>{r.text}</p>
                      <strong>{money(r.price)} за 2 часа</strong>
                      <p>
                        + {money(r.child)} на дете · {money(r.fee)} за
                        допълнителен час
                      </p>
                    </a>
                  ))}
                </div>
                <div className="chips">
                  <Link className="chip" href="/hall">
                    Разгледай залата
                  </Link>
                  <Link className="chip" href="/track">
                    Проследи заявка
                  </Link>
                  <Link className="chip" href="/legal/l3">
                    Условия за резервации
                  </Link>
                </div>
              </>
            ) : route === "prices" ? (
              <>
                <h1>Цени за свободна игра</h1>
                <div className="panel tariffs">{prices()}</div>
                {list("promo")
                  .filter((x) => x.date >= day())
                  .map((r) => (
                    <p className="notice" key={r.id}>
                      {r.name} · −{r.discount}% с код {r.code}
                    </p>
                  ))}
                <Link className="more" href="/parties">
                  Цени за рождени дни <ArrowRight />
                </Link>
              </>
            ) : route === "hall" ? (
              <>
                <section className="feature">
                  <div>
                    <h1>Обща зала</h1>
                    <p>{s.hall}</p>
                    <p>{s.food}</p>
                    <div className="chips">
                      <Link className="btn" href="/menu">
                        Към менюто
                      </Link>
                      <Link className="chip" href="/parties">
                        Парти пакети
                      </Link>
                    </div>
                  </div>
                  <img
                    src={image("kitchen")}
                    alt="Закуска и кафе до детските зони"
                  />
                </section>
              </>
            ) : route === "gallery" ? (
              <>
                <h1>Галерия</h1>
                {gallery([
                  ...list("gallery"),
                  ...["play", "party", "kitchen", "rooms"]
                    .filter((key) => !list("gallery").some((x) => x.id === key))
                    .map((key, i) => ({
                      kind: "gallery",
                      id: key,
                      name: ["Игра", "Празник", "Кухня и бар", "Детски зони"][
                        i
                      ],
                      image: "/" + key + ".webp",
                    })),
                ])}
              </>
            ) : route === "faq" ? (
              <>
                <h1>Често задавани въпроси</h1>
                {list("faq").map((r) => (
                  <details key={r.id}>
                    <summary>
                      {r.name}
                      <ChevronDown />
                    </summary>
                    <p>{r.text}</p>
                  </details>
                ))}
                <Link className="more" href="/contacts">
                  Контакти <ArrowRight />
                </Link>
              </>
            ) : route === "contacts" ? (
              <>
                <h1>Контакти и работно време</h1>
                <div className="grid2">
                  <article>
                    <MapPin />
                    <h2>Кюстендил</h2>
                    <p>
                      {s.address || "Точният адрес предстои да бъде обявен."}
                    </p>
                    {s.phone && (
                      <a className="more" href={"tel:" + s.phone}>
                        {s.phone}
                      </a>
                    )}
                    {s.email && (
                      <a className="more" href={"mailto:" + s.email}>
                        {s.email}
                      </a>
                    )}
                  </article>
                  <article>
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
                  </article>
                </div>
                {s.address && (
                  <iframe
                    height="320"
                    title="Карта"
                    width="100%"
                    src={
                      "https://maps.google.com/maps?output=embed&q=" +
                      encodeURIComponent(s.address + ", Кюстендил")
                    }
                  />
                )}
                <Link className="more" href="/faq">
                  Често задавани въпроси <ArrowRight />
                </Link>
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
      <footer className="foot">
        {s.sample && (
          <small>
            Примерни цени, данни и визуализации. Очакват потвърждение.
          </small>
        )}
        <div className="foot-main">
          <Brand site={s} />
          {more.map(link)}
          <Link href="/contacts">Контакти</Link>
        </div>
        <div className="fine">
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
            <img src={imagePath(pic)} alt="Галерия" />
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
