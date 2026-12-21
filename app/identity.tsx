import { useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  ArrowLeft,
  MapPin,
  Cake,
} from "lucide-react";
import { Row, Rows } from "../lib/model";
import { imagePath, sitePath } from "../lib/site-path";

export function Brand({ site }: { site: Row }) {
  return (
    <a className="brand" href={sitePath("/")}>
      <img alt="" src={imagePath(site.logo || "/bear.svg")} />
      <span>
        {site.name}
        <em>Кюстендил</em>
      </span>
    </a>
  );
}

export function Sunshine() {
  return (
    <svg className="sunshine" aria-hidden="true" viewBox="0 0 124 124">
      <g fill="none" stroke="#f8ae26" strokeWidth="5.6" strokeLinecap="round">
        <path d="M56 3l2 11M87 7l-4 12m26 7-10 9m21 19-12 2m9 29-11-5m-6 28-8-10m-21 22-2-12m-29 9 5-11m-29-6 11-9M4 71l12-1M7 39l12 5m5-30 10 10" />
      </g>
      <path
        d="M23 58c2-24 19-37 40-36 25 0 41 17 40 40-1 26-18 40-41 40-25-1-42-17-39-44"
        fill="#ffce47"
      />
      <g fill="#203f38">
        <ellipse cx="46" cy="56" rx="3.1" ry="5.2" />
        <ellipse cx="79" cy="56" rx="3.1" ry="5.2" />
      </g>
      <path
        d="M54 68q9 13 18 0"
        fill="none"
        stroke="#203f38"
        strokeWidth="3.7"
        strokeLinecap="round"
      />
      <path
        d="M37 67h5m41-1h5"
        stroke="#fa9260"
        strokeWidth="7"
        strokeLinecap="round"
      />
    </svg>
  );
}

function Flight() {
  return (
    <svg className="flight" aria-hidden="true" viewBox="0 0 254 110">
      <path
        d="M4 53C64 125 142 122 131 68C126 41 85 61 108 85Q132 110 192 46"
        fill="none"
        stroke="#387a81"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeDasharray="6 9"
      />
      <path
        d="M166 23L250 3 214 73 197 46Z"
        fill="#a2d9ec"
        stroke="#215554"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M250 3L193 34 180 62 201 46Z"
        fill="#559fc0"
        stroke="#215554"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M202 45L250 3" stroke="#215554" strokeWidth="3" />
    </svg>
  );
}

export function Home({ site, gallery }: { site: Row; gallery: Rows }) {
  const [index, show] = useState(0);
  const visual = (id: string) =>
    gallery.find((x) => x.id === id)?.image || "/" + id + ".webp";
  const slides = [
    {
      title: site.heading.replace("е детска игра.", "е|детска игра."),
      copy: site.text,
      img: site.image,
      alt: "Две деца се смеят в басейн с цветни топки",
      label: "Семеен детски център в Кюстендил",
      path: "birthday",
      cta: "Запази рожден ден",
      other: "zones",
      secondary: "Разгледай детските зони",
    },
    {
      title: "Пожелай си |нещо!",
      copy: "От първия балон до последното парче торта. Изберете меню, украса и игри за вашия празник.",
      img: visual("party"),
      alt: "Детски рожден ден с торта и балони",
      label: "Рождени дни",
      path: "birthday",
      cta: "Запази рожден ден",
      other: "parties",
      secondary: "Виж пакетите",
    },
    {
      title: "Време за |кафе.",
      copy: "Докато децата играят, съберете се около масата за нещо вкусно от кухнята и бара.",
      img: visual("kitchen"),
      alt: "Капучино и палачинки в семейно кафе",
      label: "Кухня и бар",
      path: "menu",
      cta: "Разгледай менюто",
      other: "hall",
      secondary: "Виж общата зала",
    },
    {
      title: "За всекиго |има игра.",
      copy: "Открийте трите детски зони и изберете откъде да започне вашето приключение.",
      img: visual("rooms"),
      alt: "Светъл детски кът с дървени къщички",
      label: "Детски зони",
      path: "zones",
      cta: "Разгледай зоните",
      other: "prices",
      secondary: "Виж цените",
    },
  ];
  const slide = slides[index],
    parts = slide.title.split("|");
  return (
    <div className="landing">
      <section
        className="cover"
        aria-label="Детски център в Кюстендил"
        aria-roledescription="Карусел"
      >
        <div className="cover-copy" aria-live="polite">
          <div className="local">
            {index === 0 && <MapPin size={18} strokeWidth={2.5} />}
            {slide.label}
          </div>
          <h1>
            {parts[0]}
            {parts[1] && (
              <>
                <br />
                <span>
                  {parts[1]}
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 290 24"
                    preserveAspectRatio="none"
                  >
                    <path
                      d="M4 15Q137-12 284 13Q292 15 283 19Q147 7 6 22Q-3 21 4 15Z"
                      fill="#ffca48"
                    />
                  </svg>
                </span>
              </>
            )}
          </h1>
          <p>{slide.copy}</p>
          <div className="hero-links">
            <a className="btn yellow" href={sitePath("/" + slide.path)}>
              {slide.path === "birthday" ? (
                <Cake size={21} />
              ) : (
                <ArrowUpRight size={20} />
              )}
              {slide.cta}
            </a>
            <a className="explore" href={sitePath("/" + slide.other)}>
              {slide.secondary}
              <ArrowRight size={19} />
            </a>
          </div>
        </div>
        <div className="scene" data-slide={index}>
          <svg width="0" height="0" aria-hidden="true" className="mask-def">
            <defs>
              <clipPath id="cloud" clipPathUnits="objectBoundingBox">
                <path d="M.017 .486C.043 .386 .007 .273 .131 .179C.208 .119 .274 .149 .352 .08C.455 -.013 .621 -.02 .716 .065C.792 .133 .89 .072 .961 .236C1.022 .377 .966 .455 .991 .598C1.025 .823 .87 .95 .739 .934C.613 .92 .585 1 .421 .996C.267 .992 .259 .906 .171 .875C.04 .828 -.033 .676 .017 .486Z" />
              </clipPath>
            </defs>
          </svg>
          <img
            key={slide.img}
            src={imagePath(slide.img)}
            fetchPriority="high"
            alt={slide.alt}
          />
          <Sunshine />
          <Flight />
          <svg className="rays" aria-hidden="true" viewBox="0 0 69 70">
            <path
              d="M8 32L17 6m5 38 29-26M36 59l26-4"
              fill="none"
              stroke="#fb7654"
              strokeWidth="7"
              strokeLinecap="round"
            />
          </svg>
          <div className="controls">
            <button
              type="button"
              aria-label="Предишна снимка"
              onClick={() => show((index + slides.length - 1) % slides.length)}
            >
              <ArrowLeft size={18} />
            </button>
            {slides.map((slide, i) => (
              <button
                key={i}
                className="dot"
                type="button"
                aria-label={slide.label}
                aria-pressed={i === index}
                onClick={() => show(i)}
              />
            ))}
            <button
              type="button"
              aria-label="Следваща снимка"
              onClick={() => show((index + 1) % slides.length)}
            >
              <ArrowRight size={18} />
            </button>
          </div>
        </div>
      </section>
      <section className="portals" aria-label="Разгледайте центъра">
        {[
          ["zones", "Детски зони", "0–3 г. · 3–8 г. · 8+ г.", "rooms"],
          ["parties", "Рождени дни", "Пакети за празника", "party"],
          ["menu", "Кухня и бар", "Храна и напитки", "kitchen"],
        ].map(([path, title, copy, photo]) => (
          <a href={sitePath("/" + path)} className="portal" key={path}>
            <div>
              <h2>{title}</h2>
              <p>{copy}</p>
              <span>
                <ArrowUpRight size={21} />
              </span>
            </div>
            <img src={imagePath(visual(photo))} alt="" />
          </a>
        ))}
      </section>
    </div>
  );
}
