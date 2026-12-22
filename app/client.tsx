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
  Mail,
  LockKeyhole,
  X,
} from "lucide-react";
import { Rows, Row, money, day, PLAY_PRICE, REQUIRED_MENU_FROM } from "../lib/model";
import { links, more, sections } from "../lib/routes";
import { Brand, Home } from "./identity";
import {OpenNow} from "./open-now";
import { Birthday, Food, Profile, Events, PhoneBookings } from "./flows";
import Admin from "./admin";
import { CallButton, CallNotice } from "./call";
import { childCount, DEFAULT_MIN_KIDS } from "../lib/parties";
import { useEntrances } from "./motion";
import { Valley } from "./valley";
const url = (key: string) => sitePath(key === "home" ? "/" : "/" + key);
export default function Client({
  rows,
  route,
  id,
  pendingTitle,
}: {
  rows: Rows;
  route: string;
  id?: string;
  pendingTitle?: string;
}) {
  const container = useEntrances(route, pendingTitle);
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
      .map((r) => {
        const area = list("zone").find((x) => x.id === r.zone);
        return (
          <div key={r.id} className="line tariff">
            {area && (
              <Link
                href={"/zone/" + area.id}
                className="age-link"
                style={{ background: area.color }}
              >
                {area.age}
                <ArrowUpRight size={17} />
              </Link>
            )}
            <div>
              <b>
                {r.name}
              </b>
              <p>{r.fee ? r.minutes+" мин. на дете, после "+money(r.fee)+" за всеки започнати "+r.step+" мин." : "Еднократна такса на дете за посещение"}</p>
            </div>
            <strong>{money(r.price)}</strong>
          </div>
        );
      });

  if (route === "admin" && !pendingTitle) return <Admin rows={rows} />;
  const minimum = s?.minKids ?? DEFAULT_MIN_KIDS;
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
  return (
    <div
      className="public"
      ref={container}
      style={
        {
          "--ink": s.green,
          "--yellow": s.accent,
        } as React.CSSProperties
      }
    >
      <header className="mast">
        <Brand site={s} />
        <nav
          id="navigation"
          aria-label="Основна навигация"
          className={open ? "show" : ""}
        >
          <Link className="mobile menu-reserve" href="/birthday">
            Запази рожден ден
          </Link>
          {links.map(link)}
          <div className="extra-nav">
            <button onClick={() => expand(!expanded)} aria-expanded={expanded}>
              Още <ChevronDown size={16} />
            </button>
            <div className={expanded ? "extras expanded" : "extras"}>
              {more.map(link)}
              {link(["profile", "Моят профил"])}
            </div>
          </div>
        </nav>
        <div className="end-nav">
          <CallButton phone={s.phone} />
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
      <main tabIndex={-1} aria-busy={!!pendingTitle}>
        {pendingTitle ? (
          <div className="wrap sub">
            <h1>{pendingTitle}</h1>
          </div>
        ) : route === "home" ? (
          <Home site={s} holidays={list("holiday")} gallery={list("gallery")} zones={list("zone")} />
        ) : (
          <div className={"wrap sub page-" + route}>
            {s.sample &&
              [
                "menu",
                "prices",
                "parties",
                "birthday",
                "contacts",
                "events",
              ].includes(route) && (
                <small className="sample-note">
                  {route === "contacts"
                    ? "Примерно работно време"
                    : "Примерни данни и цени"}
                </small>
              )}
            <div className="crumb">
              <Link href="/">Начало</Link>
              <span>/</span>
              {route === "zone" ? (
                <>
                  <Link href="/zones">Детски зони</Link>
                  <span>/</span>
                  {z?.age}
                </>
              ) : route === "birthday" ? (
                <>
                  <Link href="/parties">Рождени дни</Link>
                  <span>/</span>Резервация
                </>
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
                <p className="intro">
                  Изберете възрастова група, за да видите заниманията, правилата
                  и цените за игра.
                </p>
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
                {gallery(
                  list("gallery").filter(
                    (x) => x.zone === id && x.image !== z.image,
                  ),
                )}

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
                      Резервирайте онлайн за поне {childCount(minimum)} за период от 2 до 5 часа.
                      При избор на час ще видите свободните места за цялата група.
                    </p>
                    <PhoneBookings phone={s.phone} minimum={minimum} />
                    <Link className="btn" href="/birthday">
                      <CalendarDays size={19} />
                      Запази рожден ден
                    </Link>
                  </div>
                  <img src={image("party")} alt="Украсена празнична маса с балони" />
                </section>
                <div className="panel package">
                  <h2>{money(s.partyPrice ?? PLAY_PRICE)} на дете</h2>
                  <p>Ползване на подходящата зона за игра. Не се начислява фиксирана такса за рожден ден. За придружителите е предвидено място в общата зала.</p>
                  <p>Храна и напитки за възрастните се поръчват от менюто на място. Можете да организирате собствен аниматор. За украса уточнете предварително с нас.</p>
                  <p>По желание ще получите персонална дигитална покана след потвърждение на резервацията.</p>
                  <p>При {REQUIRED_MENU_FROM} или повече деца се избира детско меню за всяко дете. При по-малка група менюто е по избор.</p>
                  <Link className="btn" href="/birthday">Запази рожден ден</Link>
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
                        Рождени дни
                      </Link>
                    </div>
                  </div>
                  <img
                    src={image("kitchen")}
                    alt="Общата зала с кафе бар и дървени маси"
                  />
                </section>
              </>
            ) : route === "gallery" ? (
              <>
                <h1>Галерия</h1>
                {s.sample && (
                  <p>
                    Визуализации на концепцията за центъра. Реалните снимки
                    предстоят.
                  </p>
                )}
                {gallery([
                  ...list("gallery"),
                  ...Object.entries({
                    play: "Игра",
                    party: "Рожден ден",
                    kitchen: "Кухня и бар",
                  })
                    .filter(
                      ([key]) => !list("gallery").some((x) => x.id === key),
                    )
                    .map(([key, name]) => ({
                      kind: "gallery",
                      id: key,
                      name,
                      image: "/" + key + ".webp",
                    })),
                ])}
              </>
            ) : route === "faq" ? (
              <>
                <h1>Често задавани въпроси</h1>
                {minimum > 1 && (
                  <details>
                    <summary>
                      Може ли рожден ден с по-малко от {childCount(minimum)}?
                      <ChevronDown />
                    </summary>
                    <p>
                      Да, при свободни места. Резервирайте по телефона за
                      действителния брой деца. Минимумът от {childCount(minimum)} важи
                      само за онлайн резервации.
                    </p>
                    <CallButton phone={s.phone} />
                  </details>
                )}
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
                    <CallButton phone={s.phone} showNumber />
                    {s.email && (
                      <a className="more" href={"mailto:" + s.email}>
                        {s.email}
                      </a>
                    )}
                  </article>
                  <article>
                    <Clock />
                    <h2>Работно време</h2>
                    <OpenNow site={s} holidays={list("holiday")}/>
                    <p>{s.sample?"Примерно · ":""}{s.hours}</p>
                    {list("holiday").filter(r=>r.date>=day()).sort((a,b)=>a.date.localeCompare(b.date)).map((x) => (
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
      <footer className="foot" aria-label="Информация за центъра">
        <Valley />
        <div className="foot-inner">
          <div className="foot-main">
            <div className="signature">
              <Brand site={s} />
              <p>Семейно място за игри, рождени дни и срещи в Кюстендил.</p>
              <Link className="btn yellow" href="/birthday">
                <CalendarDays size={18} />
                Запази рожден ден
              </Link>
            </div>
            <div className="directory">
              <h2>Открийте</h2>
              <Link href="/zones">Детски зони</Link>
              <Link href="/parties">Рождени дни</Link>
              <Link href="/menu">Кухня и бар</Link>
              <Link href="/events">Събития</Link>
              <Link href="/gallery">Галерия</Link>
            </div>
            <div className="directory">
              <h2>За родителите</h2>
              <Link href="/prices">Цени за игра</Link>
              <Link href="/hall">Общата зала</Link>
              <Link href="/faq">Чести въпроси</Link>
              <Link href="/track">Моята резервация</Link>
              <Link href="/profile">Моят профил</Link>
            </div>
            <div className="directory visit-us">
              <h2>Планирайте посещение</h2>
              <Link href="/contacts">
                <MapPin size={19} />
                Кюстендил{s.address ? ", " + s.address : ""}
              </Link>
              <CallButton phone={s.phone} showNumber />
              {s.email && (
                <a href={"mailto:" + s.email}>
                  <Mail size={18} />
                  {s.email}
                </a>
              )}
              {(s.hours || s.closed) && (
                <Link href="/contacts">
                  <Clock size={18} />
                  {s.closed
                    ? "Временно затворено"
                    : (s.sample ? "Примерно · " : "") + s.hours}
                </Link>
              )}
              <OpenNow site={s} holidays={list("holiday")}/>
              <Link className="contact-link" href="/contacts">
                Контакти и работно време
                <ArrowRight size={17} />
              </Link>
            </div>
          </div>
          <div className="fine">
            <span>
              © {new Date().getFullYear()} {s.name} · Кюстендил
            </span>
            {list("legal").map((x) => (
              <a key={x.id} href={sitePath("/legal/" + x.id)}>
                {x.name}
              </a>
            ))}
            <button onClick={() => consent(true)}>Бисквитки</button>
            <Link href="/admin">
              <LockKeyhole size={14} />
              Екип
            </Link>
          </div>
          {s.sample && (
            <small>Цените, работното време и изображенията са примерни.</small>
          )}
        </div>
      </footer>
      <CallNotice />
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
