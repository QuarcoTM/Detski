import { Visit } from "./home-visit";
import { useState, useRef } from "react";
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
      <g className="eyes" fill="#203f38">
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
      <g className="plane">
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
      </g>
    </svg>
  );
}

export function Home({
  site,
  gallery,
  holidays,
  zones,
}: {
  site: Row;
  gallery: Rows;
  holidays: Rows;
  zones: Rows;
}) {
  const [index, show] = useState(0);
  const [interacted, mark] = useState(false);
  const visual = (id: string) =>
    gallery.find((x) => x.id === id)?.image || "/" + id + ".webp";
  const slides = [
    {
      img: site.image,
      alt: "Дървени къщички с пързалка и цветни топки в светла зала за игра",
      label: "Игра",
    },
    {
      img: visual("party"),
      alt: "Празнична маса с балони и парти шапки",
      label: "Рождени дни",
    },
    {
      img: visual("kitchen"),
      alt: "Кафе бар с дървени маси и чаша капучино",
      label: "Кухня и бар",
    },
    {
      img:
        gallery.find((x) => x.id === "rooms")?.image ||
        zones.find((z) => z.id === "z2")?.image ||
        "/3.webp",
      alt: "Джаги и кът за игри в зоната за големите",
      label: "Зона 8+",
    },
  ];
  const photos = useRef<HTMLDivElement>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const target = useRef(0);
  async function select(n: number) {
    const i = (n + slides.length) % slides.length;
    target.current = i;
    const photo = photos.current?.querySelectorAll("img")[i];
    if (!photo) return;
    try {
      await photo.decode();
    } catch {
      if (!photo.naturalWidth) return;
    }
    // Keep an opaque photo underneath the incoming one, even on rapid swipes.
    const active = photos.current?.querySelector('img[aria-hidden="false"]');
    const fades = active?.getAnimations?.() || [];
    if (fades.length)
      await Promise.allSettled(fades.map((fade) => fade.finished));
    if (i === target.current && i !== index && photo.isConnected) {
      mark(true);
      show(i);
    }
  }
  const parts = site.heading
    .replace("е детска игра.", "е|детска игра.")
    .split("|");
  return (
    <div className="landing">
      <section className="cover" aria-label="Детски център в Кюстендил">
        <div className="cover-copy">
          <div className="local">
            <MapPin size={18} strokeWidth={2.5} />
            Семеен детски център в Кюстендил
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
          <p>{site.text}</p>
          <div className="hero-links">
            <a className="btn yellow" href={sitePath("/birthday")}>
              <Cake size={21} />
              Запази рожден ден
            </a>
            <a className="explore" href={sitePath("/zones")}>
              Разгледай детските зони
              <ArrowRight size={19} />
            </a>
          </div>
        </div>
        <div
          className="scene"
          role="group"
          aria-label="Снимки на центъра"
          aria-roledescription="Карусел"
        >
          <svg width="0" height="0" aria-hidden="true" className="mask-def">
            <defs>
              <clipPath id="cloud" clipPathUnits="objectBoundingBox">
                <path d="M.017 .486C.043 .386 .007 .273 .131 .179C.208 .119 .274 .149 .352 .08C.455 -.013 .621 -.02 .716 .065C.792 .133 .89 .072 .961 .236C1.022 .377 .966 .455 .991 .598C1.025 .823 .87 .95 .739 .934C.613 .92 .585 1 .421 .996C.267 .992 .259 .906 .171 .875C.04 .828 -.033 .676 .017 .486Z" />
              </clipPath>
            </defs>
          </svg>
          <div
            className="photos"
            ref={photos}
            aria-live="polite"
            onTouchStart={(e) => {
              const touch = e.touches[0];
              start.current =
                e.touches.length === 1
                  ? { x: touch.clientX, y: touch.clientY }
                  : null;
            }}
            onTouchCancel={() => {
              start.current = null;
            }}
            onTouchEnd={(e) => {
              const origin = start.current;
              start.current = null;
              if (!origin) return;
              const dx = e.changedTouches[0].clientX - origin.x,
                dy = e.changedTouches[0].clientY - origin.y;
              if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.6)
                select(target.current + (dx < 0 ? 1 : -1));
            }}
          >
            {slides.map(({ img, alt }, i) => (
              <img
                key={i}
                src={imagePath(img)}
                fetchPriority={i === 0 ? "high" : "low"}
                alt={alt}
                aria-hidden={i !== index}
              />
            ))}
          </div>
          <div className={interacted ? "art changed" : "art"} key={index}>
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
          </div>
          <div className="controls">
            <button
              type="button"
              aria-label="Предишна снимка"
              onClick={() => select(target.current - 1)}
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
                onClick={() => select(i)}
              />
            ))}
            <button
              type="button"
              aria-label="Следваща снимка"
              onClick={() => select(target.current + 1)}
            >
              <ArrowRight size={18} />
            </button>
          </div>
        </div>
      </section>
      <section className="portals" aria-label="Разгледайте центъра">
        {[
          ["zones", "Детски зони", "0–3 г. · 3–8 г. · 8+ г.", "rainbow"],
          ["parties", "Рождени дни", "Меню и резервации", "balloons"],
          ["menu", "Кухня и бар", "Храна и напитки", "cup"],
        ].map(([path, title, copy, photo]) => (
          <a href={sitePath("/" + path)} className="portal" key={path}>
            <div>
              <h2>{title}</h2>
              <p>{copy}</p>
              <span>
                <ArrowUpRight size={21} />
              </span>
            </div>
            <img
              loading="lazy"
              decoding="async"
              src={imagePath("/" + photo + ".webp")}
              alt=""
            />
          </a>
        ))}
      </section>
      <Visit site={site} holidays={holidays} zones={zones} visual={visual} />
    </div>
  );
}
