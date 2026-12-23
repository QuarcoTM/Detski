import { CalendarDays, Clock3, UsersRound, Wallet } from "lucide-react";
import { childCount, timeLabel } from "../lib/parties";
import { money, type Row } from "../lib/model";

function Letter({ celebrate }: { celebrate: boolean }) {
  return (
    <svg
      viewBox="0 0 260 114"
      aria-hidden="true"
      className={celebrate ? "letter celebrate" : "letter"}
    >
      <ellipse cx="130" cy="106" rx="50" ry="5" fill="#eaf3ea" />
      <g fill="none" strokeLinecap="round" strokeWidth="5">
        <path stroke="#ec865f" d="M56 59l-11-6m25-10-6-12m137 43 12-4" />
        <path stroke="#78b8cf" d="M185 35l7-12m11 26 12-7M59 82l-6 3" />
      </g>
      <g transform="rotate(-6 130 60)">
        <path fill="#317460" d="M81 50l42-35q7-6 14 0l42 35v45H81z" />
        <rect x="91" y="24" width="78" height="65" rx="9" fill="#ffefc2" />
        <circle cx="130" cy="46" r="17" fill="#ffcb4e" />
        <path
          d="M122 46l6 6 11-13"
          fill="none"
          stroke="#154336"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path fill="#94cdb2" d="M81 49l49 29 49-29v43q0 8-8 8H89q-8 0-8-8z" />
        <path
          fill="#68b093"
          d="M82 97l43-28q5-3 10 0l43 28q-2 4-9 4H91q-7 0-9-4"
        />
      </g>
      <path
        d="M84 8q0 11 10 11-10 0-10 11 0-11-10-11 10 0 10-11M191 82q0 9 9 9-9 0-9 9 0-9-9-9 9 0 9-9"
        fill="#f3b12b"
      />
      {celebrate &&
        Array.from({ length: 16 }, (_, i) => (
          <rect
            key={i}
            x="-3"
            y="-5"
            width="6"
            height={i % 2 ? 10 : 6}
            rx={i % 2 ? 1 : 3}
            fill={["#ed825a", "#f6b426", "#53a586", "#63abc8"][i % 4]}
            style={{
              transform: `translate(${i < 8 ? 12 + i * 11 : 248 - (i - 8) * 11}px, ${10 + ((i * 31) % 82)}px) rotate(${i * 73}deg)`,
              animationDelay: (i % 4) * 55 + "ms",
            }}
          />
        ))}
    </svg>
  );
}

export function RequestHeader({
  record,
  celebrate,
}: {
  record: Row;
  celebrate: boolean;
}) {
  const name = record.invitation?.name;
  return (
    <div className="request-header">
      <Letter celebrate={celebrate} />
      <span>Резервация · Нова</span>
      <h2 id="request-title">Получихме заявката ви!</h2>
      <p>
        {name ? (
          <>
            Очаквайте потвърждение от екипа за рождения ден на <b>{name}</b>.
          </>
        ) : (
          "Заявката за рождения ден очаква потвърждение от екипа."
        )}
      </p>
    </div>
  );
}

export function ReceiptDetails({ record: r }: { record: Row }) {
  const [hours, minutes] = r.time.split(":").map(Number);
  const end = timeLabel((hours + Number(r.duration)) * 60 + minutes);
  return (
    <dl className="receipt-details">
      <div>
        <dt>
          <CalendarDays />
          Дата
        </dt>
        <dd>{r.date.split("-").reverse().join(".")}</dd>
      </div>
      <div>
        <dt>
          <Clock3 />
          Час
        </dt>
        <dd>
          {r.time}–{end}
        </dd>
      </div>
      <div>
        <dt>
          <UsersRound />
          Гости
        </dt>
        <dd>
          {childCount(r.kids)} ·{" "}
          <span>
            {r.adults} {r.adults === 1 ? "възрастен" : "възрастни"}
          </span>
        </dd>
      </div>
      <div>
        <dt>
          <Wallet />
          Общо
        </dt>
        <dd>{money(r.total)}</dd>
      </div>
    </dl>
  );
}
