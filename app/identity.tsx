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
  const words = site.name.split(" ");
  return (
    <a className="brand" href={sitePath("/")}>
      <img alt="" src={imagePath(site.logo || "/bear.svg")} />
      <span>
        {words[0]}
        {words.length > 1 && (
          <>
            <br />
            {words.slice(1).join(" ")}
          </>
        )}
      </span>
    </a>
  );
}
function Drawing({ type }: { type: string }) {
  return (
    <svg
      aria-hidden="true"
      className="drawing"
      viewBox="0 0 120 110"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {type === "zones" ? (
        <>
          <path
            d="M27 92V38q0-12 11-12h14q9 0 11 12l6 54M27 53h29M27 71h31"
            stroke="#356ca4"
            strokeWidth="7"
          />
          <path
            d="M31 34Q47 27 57 42c17 25 15 38 41 38q9 1 9 10L78 94C49 87 49 45 31 34"
            fill="#ffb737"
          />
          <path
            d="M48 33c14-6 22 3 29 18q13 28 31 27L92 87Q74 89 60 59Z"
            fill="#ffde78"
          />
          <path
            d="M31 34Q47 27 57 42c17 25 15 45 43 44M50 33q15-4 23 13c9 20 17 33 33 32"
            stroke="#f17b50"
            strokeWidth="6"
          />
          <circle cx="26" cy="89" r="15" fill="#fff9ee" />
          <path
            d="M26 74a15 15 0 0 0-13 22q3-14 13-22m0 0q15 11 8 28a15 15 0 0 0-8-28"
            fill="#fa7965"
          />
          <path d="M26 74q5 14-7 28a15 15 0 0 0 8 2q8-16-1-30" fill="#5c9ad0" />
          <circle cx="83" cy="31" r="5" fill="#ff8e64" />
          <path
            d="M12 43l-6-4m6-5-3-7M63 16l5-8"
            stroke="#389572"
            strokeWidth="4"
          />
        </>
      ) : type === "parties" ? (
        <>
          <path
            d="M25 57q1-12 35-12t35 12v31q-1 12-35 12T25 88Z"
            fill="#f5897a"
          />
          <path d="M25 74q34 12 70 0v9q-34 11-70 0Z" fill="#ffdc72" />
          <path
            d="M25 55c-2-15 72-15 70 0v7q-3 9-9 3c-7-8-5 11-13 9s-4-9-11-9-3 8-11 7-5-10-12-10c-6 0-6 9-11 6q-4-2-3-13Z"
            fill="#fff9df"
          />
          <path
            d="M39 50V32m21 20V28m20 22V32"
            stroke="#4aa68b"
            strokeWidth="7"
          />
          <path
            d="M36 40l6-3m15 6 6-3m14 0 6-3"
            stroke="white"
            strokeWidth="2"
          />
          {[39, 60, 80].map((x, i) => (
            <path
              key={x}
              transform={"translate(" + x + " " + (i === 1 ? 10 : 14) + ")"}
              d="M0 13Q-9 11 1 0q10 12-1 13"
              fill="#f49b20"
            />
          ))}
          <path
            d="M18 45l-6-2m10-7-3-7m78 10 5-6"
            stroke="#b167a1"
            strokeWidth="4"
          />
          <circle cx="105" cy="58" r="4" fill="#fb725b" />
          <circle cx="13" cy="72" r="4" fill="#ffb633" />
        </>
      ) : (
        <>
          <path d="M17 90q28 14 67 5 12-3 8-8H17" fill="#78a8c9" />
          <path
            d="M76 51q31-3 17 17-5 7-20 6"
            stroke="#f9aa36"
            strokeWidth="8"
          />
          <path d="M13 44q1 48 34 48t34-48Z" fill="#ffba48" />
          <ellipse cx="47" cy="44" rx="34" ry="9" fill="#ffdf91" />
          <ellipse cx="47" cy="45" rx="29" ry="5.6" fill="#995736" />
          <path
            d="M34 61v3m24-3v3M41 69q6 8 12 0"
            stroke="#243f38"
            strokeWidth="3.5"
          />
          <path
            d="M36 28c6-9-8-11 0-20m14 18c6-8-6-8 0-15"
            stroke="#9d7db6"
            strokeWidth="4"
          />
          <circle cx="90" cy="85" r="18" fill="#cc823d" />
          <circle cx="89" cy="82" r="18" fill="#edaa62" />
          {[
            [78, 81],
            [85, 89],
            [92, 73],
            [97, 84],
            [85, 75],
            [96, 93],
          ].map(([x, y]) => (
            <circle key={x} cx={x} cy={y} r="2.6" fill="#774831" />
          ))}
          <path d="M89 25l2 7 7 2-7 2-2 7-2-7-7-2 7-2Z" fill="#ff8465" />
        </>
      )}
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
      label: "Кюстендил, България",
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
      title: "Време за |вашето кафе.",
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
      title: "Всяка възраст |си има игра.",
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
        <div className="scene">
          <img
            key={slide.img}
            src={imagePath(slide.img)}
            fetchPriority="high"
            alt={slide.alt}
          />
        </div>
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
                <span>{parts[1]}</span>
              </>
            )}
            <svg className="sketch" aria-hidden="true" viewBox="0 0 70 74">
              <path
                d="M12 36l-2-26m15 33L45 9M36 55l27-11"
                fill="none"
                stroke="currentColor"
                strokeWidth="7"
                strokeLinecap="round"
              />
            </svg>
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
              <ArrowRight size={20} />
            </a>
          </div>
        </div>
        <svg className="heart" aria-hidden="true" viewBox="0 0 104 96">
          <path
            d="M54 83C-25 43 16 -14 46 35C58 -15 134 16 54 83Z"
            fill="none"
            stroke="#fff9e9"
            strokeWidth="6"
            strokeLinejoin="round"
          />
        </svg>
        <div className="controls">
          <div className="pager">
            {slides.map((slide, i) => (
              <button
                type="button"
                aria-label={slide.label}
                aria-pressed={i === index}
                key={i}
                onClick={() => show(i)}
              />
            ))}
          </div>
          <div className="arrows">
            {[-1, 1].map((n) => (
              <button
                type="button"
                key={n}
                aria-label={n === 1 ? "Следваща снимка" : "Предишна снимка"}
                onClick={() =>
                  show((index + slides.length + n) % slides.length)
                }
              >
                {n === 1 ? <ArrowRight /> : <ArrowLeft />}
              </button>
            ))}
          </div>
        </div>
      </section>
      <div className="portals">
        {[
          ["zones", "Детски зони", "От 0 до 8+ години"],
          ["parties", "Рождени дни", "Пакети и празненства"],
          ["menu", "Кухня и бар", "Храна и напитки"],
        ].map(([path, title, copy]) => (
          <a href={sitePath("/" + path)} className="portal" key={path}>
            <Drawing type={path} />
            <div>
              <h2>{title}</h2>
              <p>{copy}</p>
            </div>
            <span>
              <ArrowUpRight size={22} />
            </span>
          </a>
        ))}
      </div>
    </div>
  );
}
