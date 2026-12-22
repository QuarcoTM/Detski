import { useState, useEffect } from "react";
import {
  ArrowRight,
  CalendarDays,
  Clock3,
  Coffee,
  MapPin,
  PartyPopper,
  Shapes,
  Ticket,
} from "lucide-react";
import {
  money,
  PLAY_PRICE,
  REQUIRED_MENU_FROM,
  Row,
  Rows,
  tomorrow,
} from "../lib/model";
import { DEFAULT_MIN_KIDS } from "../lib/parties";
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
            {sample ? "Примерна цена" : "Вход"} · {money(PLAY_PRICE)} на дете
          </a>
        </div>
      </div>
    </section>
  );
}

function Celebration({ site, photo }: { site: Row; photo: string }) {
  const [date, setDate] = useState("");
  const [duration, setDuration] = useState(2);
  const [min, setMin] = useState("");
  useEffect(() => setMin(tomorrow()), []);
  return (
    <section className="celebration" aria-labelledby="party-title">
      <svg
        className="hills"
        viewBox="0 0 1440 74"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M0 50Q170 -22 412 28T932 32T1440 25V75H0Z"
          fill="currentColor"
        />
      </svg>
      <div className="visit-feature">
        <div className="visit-copy">
          <div className="visit-kicker">
            <PartyPopper /> Рождени дни
          </div>
          <h2 id="party-title">
            Кога ще <span>празнуваме?</span>
          </h2>
          <p>
            Изберете дата и продължителност, за да видите свободните места в
            общата зала. Играта е {money(PLAY_PRICE)} на дете. За групи от{" "}
            {REQUIRED_MENU_FROM} или повече деца е необходимо и детско меню за
            всяко.
          </p>
          <p className="party-rule">
            От {site.minKids ?? DEFAULT_MIN_KIDS} деца · от 2 до 5 часа
            {site.sample ? " · Примерни цени" : ""}
          </p>
          {site.closed ? (
            <a href={sitePath("/contacts")} className="btn">
              Контакти <ArrowRight />
            </a>
          ) : (
            <form
              className="visit-plan"
              action={sitePath("/birthday")}
              method="get"
            >
              <label>
                Дата
                <input
                  name="date"
                  type="date"
                  min={min}
                  onFocus={() => setMin(tomorrow())}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </label>
              <label>
                Продължителност
                <select
                  name="duration"
                  value={duration}
                  onChange={(e) => setDuration(Number(e.target.value))}
                >
                  {[2, 3, 4, 5].map((d) => (
                    <option key={d} value={d}>
                      {d} часа
                    </option>
                  ))}
                </select>
              </label>
              <button type="submit" className="btn yellow">
                <CalendarDays /> Провери свободните часове
              </button>
            </form>
          )}
        </div>
        <div className="visit-picture">
          <img
            src={photo}
            loading="lazy"
            alt="Маса за рожден ден с цветни балони и парти шапки"
          />
          <svg
            className="streamers"
            aria-hidden="true"
            viewBox="0 0 122 120"
            fill="none"
            strokeLinecap="round"
            strokeWidth="6"
          >
            <path
              d="M39 112C45 70 85 88 77 63S35 61 68 36C79 28 84 19 75 7"
              stroke="#38836e"
            />
            <path d="M15 66L7 48M34 38L42 18M93 85L115 79" stroke="#ed7357" />
            <path d="M99 50L111 36M11 96L22 93" stroke="#dfa528" />
          </svg>
        </div>
      </div>
      <svg
        className="hills lower"
        viewBox="0 0 1440 74"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M0 28C286 -12 436 96 778 40S1200 15 1440 42V75H0Z"
          fill="currentColor"
        />
      </svg>
    </section>
  );
}

export function Visit({
  site,
  zones,
  visual,
}: {
  site: Row;
  zones: Rows;
  visual: (id: string) => string;
}) {
  return (
    <>
      <ZoneFinder zones={zones} sample={site.sample} />
      <Celebration site={site} photo={imagePath(visual("party"))} />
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
