import { useState } from "react";
import {
  ArrowRight,
  CalendarDays,
  Clock3,
  Coffee,
  MapPin,
  UsersRound,
  Shapes,
  Ticket,
} from "lucide-react";
import {OpenNow} from "./open-now";
import { money, Row, Rows } from "../lib/model";
import { childCount, DEFAULT_MIN_KIDS, smallPartyNote } from "../lib/parties";
import { imagePath, sitePath } from "../lib/site-path";

function Sparks() {
  return (
    <svg className="sparks" aria-hidden="true" viewBox="0 0 106 108">
      <path
        d="M37 9C41 37 44 43 70 50C43 56 41 62 34 91C29 63 25 57 3 52C27 44 31 37 37 9Z"
        fill="#ffce56"
        stroke="#fffaf0"
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <path
        d="M82 1Q83 20 101 23Q84 25 81 44Q79 28 64 25Q78 20 82 1Z"
        fill="#ee7959"
      />
      <path
        d="M78 64Q78 82 93 86Q79 90 76 106Q74 91 61 87Q75 83 78 64Z"
        fill="#77ac99"
      />
    </svg>
  );
}

function ZoneFinder({ zones, sample }: { zones: Rows; sample: boolean }) {
  const [picked, pick] = useState("");
  const zone = zones.find((z) => z.id === picked) ?? zones[0];
  if (!zone) return null;
  const href = sitePath("/zone/" + zone.id);
  return (
    <section className="visit-feature finder" aria-labelledby="finder-title">
      <div className="visit-picture">
        <div className="photo-arch">
          {zones.map((z) => (
            <img
              key={z.id}
              src={imagePath(z.image)}
              alt={z.name}
              aria-hidden={z !== zone}
              loading="lazy"
              decoding="async"
            />
          ))}
        </div>
        <Sparks />
      </div>
      <div className="visit-copy">
        <div className="visit-kicker">
          <Shapes /> Детски зони
        </div>
        <h2 id="finder-title">Къде ще играем?</h2>
        <div
          className="age-choice"
          role="group"
          aria-label="Изберете възрастова група"
        >
          {zones.map((z) => (
            <button
              type="button"
              key={z.id}
              aria-pressed={z === zone}
              style={z === zone ? { backgroundColor: z.color } : undefined}
              onClick={() => pick(z.id)}
            >
              {z.age.replace("години", "г.")}
            </button>
          ))}
        </div>
        <div className="age-copy" aria-live="polite">
          <h3>{zone.name}</h3>
          <p>{zone.text}</p>
          {!zone.confirmed && (
            <small>Примерно оборудване · очаква потвърждение</small>
          )}
        </div>
        <div className="visit-links">
          <a className="btn" href={href}>
            Виж зоната <ArrowRight />
          </a>
          <a className="visit-text" href={sitePath("/prices")}>
            <Ticket />
            {zone.entryPrice==null?"Цени":(sample ? "Примерна цена" : "Вход")+" · "+(zone.multipleRates?"от ":"")+money(zone.entryPrice)+" на дете"}
          </a>
        </div>
      </div>
    </section>
  );
}

function Invitation({ site }: { site: Row }) {
  const minimum = site.minKids ?? DEFAULT_MIN_KIDS;
  return (
    <section
      className="visit-feature invitation"
      aria-labelledby="invitation-title"
    >
      <div className="gift-bear" aria-hidden="true">
        <img src={imagePath("/bear.svg")} alt="" width="96" height="100" />
        <svg viewBox="0 0 196 160" fill="none">
          <g transform="rotate(-13 97 55)">
            <path
              d="M75 54 94 9Q96 4 99 10L119 54Q96 60 75 54"
              fill="#ec7156"
            />
            <path
              d="m88 23 14-7 4 9-24 12zm-9 22 30-14 4 9-33 16-5-2Z"
              fill="#ffeac8"
            />
            <circle cx="96" cy="10" r="8" fill="#458c77" />
          </g>
          <ellipse cx="98" cy="153" rx="68" ry="5" fill="#e7e5cd" />
          <rect x="49" y="115" width="98" height="39" rx="6" fill="#6ba994" />
          <path d="M49 117h98v12H49z" fill="#468a75" />
          <rect x="43" y="108" width="110" height="16" rx="5" fill="#94cab4" />
          <path d="M88 108h20v46H88z" fill="#ee7555" />
          <path d="M88 108h20v16H88z" fill="#ff9777" />
          <g fill="#ffb632">
            <rect x="58" y="101" width="22" height="17" rx="8" />
            <rect x="116" y="101" width="22" height="17" rx="8" />
          </g>
          <g strokeWidth="4.5" strokeLinecap="round">
            <path d="m40 47-8-10m119 3 6-13M17 114l-8 6" stroke="#e97151" />
            <path d="m21 71-12-2m156-9 14-6m-15 76 8 6" stroke="#ffba32" />
            <path
              d="M31 99c-13 0-13-14-6-12s5 12-6 13M160 104c18-4 5-30 17-26s-2 17 10 14"
              stroke="#529687"
            />
          </g>
          <path
            d="M55 8Q55 22 69 22 55 23 55 37 53 24 41 23 54 21 55 8Z"
            fill="#ffc143"
          />
          <circle cx="140" cy="13" r="4" fill="#82bcdc" />
          <circle cx="35" cy="132" r="4" fill="#f3b33d" />
          <circle cx="187" cy="115" r="4" fill="#ed7457" />
        </svg>
      </div>
      <div className="invitation-copy">
        <h2 id="invitation-title">
          Детски <span>рожден ден</span>
        </h2>
        <p>
          <span>
            <UsersRound /> Онлайн от {childCount(minimum)}
          </span>
          <span>
            <Clock3 /> 2 до 5 часа
          </span>
        </p>
        {minimum > 1 && <small>{smallPartyNote(minimum)}</small>}
      </div>
      <div className="invitation-links">
        {site.closed ? (
          <a className="btn" href={sitePath("/contacts")}>
            Контакти <ArrowRight />
          </a>
        ) : (
          <a className="btn yellow" href={sitePath("/birthday")}>
            <CalendarDays /> Избери дата
          </a>
        )}
        <a className="more" href={sitePath("/parties")}>
          Цени и условия <ArrowRight />
        </a>
      </div>
    </section>
  );
}

export function Visit({
  holidays,
  site,
  zones,
  visual,
}: {
  site: Row;
  holidays: Rows;
  zones: Rows;
  visual: (id: string) => string;
}) {
  return (
    <>
      <ZoneFinder zones={zones} sample={site.sample} />
      <Invitation site={site} />
      <section
        className="visit-feature coffee-stop"
        aria-labelledby="coffee-title"
      >
        <div className="visit-picture">
          <img
            src={imagePath(visual("kitchen"))}
            loading="lazy"
            alt="Чаша капучино на дървена маса до кафе бара"
          />
          <svg className="heart" aria-hidden="true" viewBox="0 0 106 100">
            <path
              d="M48 91C14 71 -7 33 12 16Q30 0 50 30Q75 -7 94 18C110 46 72 77 48 91Z"
              fill="#ed7457"
              stroke="#fffbf3"
              strokeWidth="7"
              strokeLinejoin="round"
            />
            <path
              d="M20 31Q20 21 29 22"
              fill="none"
              stroke="#ffcaad"
              strokeWidth="5"
              strokeLinecap="round"
            />
          </svg>
        </div>
        <div className="visit-copy">
          <div className="visit-kicker">
            <Coffee /> Кухня и бар
          </div>
          <h2 id="coffee-title">
            А за вас <span>кафе?</span>
          </h2>
          <p>{site.hall}</p>
          <div className="visit-hours">
            <OpenNow site={site} holidays={holidays}/>
            {site.hours && (
              <a href={sitePath("/contacts")}>
                <Clock3 />
                {site.closed
                  ? "Временно затворено"
                  : (site.sample ? "Примерно · " : "") + site.hours}
              </a>
            )}
            <a href={sitePath("/contacts")}>
              <MapPin />
              Кюстендил{site.address ? ", " + site.address : ""}
            </a>
          </div>
          <div className="visit-links">
            <a href={sitePath("/menu")} className="btn">
              Виж менюто <ArrowRight />
            </a>
            <a href={sitePath("/hall")} className="visit-text">
              Разгледай залата <ArrowRight />
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
