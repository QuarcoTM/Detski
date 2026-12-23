import { useEffect, useState } from "react";
import {
  Copy,
  Download,
  Share2,
  Gift,
  Check,
  Link as LinkIcon,
} from "lucide-react";
import { Row } from "../lib/model";
import { timeLabel } from "../lib/parties";
import { imagePath, sitePath } from "../lib/site-path";

import type { InvitationField } from "../lib/booking-fields";

export function InvitationFields({
  issues,
  touch,
  value,
  change,
}: {
  issues: Partial<Record<InvitationField, string>>;
  touch: (key: InvitationField) => void;
  value?: { name: string; age: string };
  change: (next?: { name: string; age: string }) => void;
}) {
  return (
    <div className="invite-fields">
      <label>
        <input
          type="checkbox"
          checked={!!value}
          onChange={(e) =>
            change(e.target.checked ? { name: "", age: "" } : undefined)
          }
        />{" "}
        Искам дигитална покана
      </label>
      <p>
        След потвърждение ще можете да я свалите и изпратите на гостите. Името и
        възрастта са само за текста на поканата. Изтриваме ги при отказ или
        приключване на резервацията.
      </p>
      {value && (
        <>
          <label>
            Малко име или прякор
            <input
              required
              maxLength={28}
              autoComplete="off"
              id="invite-name"
              aria-invalid={!!issues.name}
              aria-describedby={issues.name ? "invite-name-error" : undefined}
              onBlur={(e) => {
                if (e.relatedTarget instanceof HTMLInputElement) touch("name");
              }}
              value={value.name}
              onChange={(e) => change({ ...value, name: e.target.value })}
            />
          </label>
          {issues.name && (
            <p className="field-issue" role="alert" id="invite-name-error">
              {issues.name}
            </p>
          )}
          <label>
            Колко години ще навърши детето?
            <input
              required
              type="number"
              inputMode="numeric"
              min={1}
              max={18}
              id="invite-age"
              aria-invalid={!!issues.age}
              aria-describedby={issues.age ? "invite-age-error" : undefined}
              onBlur={(e) => {
                if (e.relatedTarget instanceof HTMLInputElement) touch("age");
              }}
              value={value.age}
              onChange={(e) => change({ ...value, age: e.target.value })}
            />
          </label>
          {issues.age && (
            <p className="field-issue" role="alert" id="invite-age-error">
              {issues.age}
            </p>
          )}
          <small>
            Достатъчни са име и години. Не въвеждайте фамилия или дата на
            раждане.
          </small>
        </>
      )}
    </div>
  );
}

async function drawCard(
  name: string,
  age: number,
  date: string,
  time: string,
  duration: number,
  place: string,
  address: string,
) {
  const [bear, valley, balloons] = await Promise.all(
    ["bear.svg", "valley.svg", "balloons.webp"].map(async (path) => {
      const img = new Image();
      img.src = imagePath("/" + path);
      await img.decode();
      return img;
    }),
  );
  const c = document.createElement("canvas");
  c.width = 1080;
  c.height = 1440;
  const g = c.getContext("2d")!;
  const green = "#153f38",
    coral = "#df5738";
  await document.fonts.load(
    '900 42px "Nunito Variable"',
    "Покана за рожден ден",
  );
  const box = (
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
    color: string,
  ) => {
    g.fillStyle = color;
    g.beginPath();
    g.roundRect(x, y, w, h, r);
    g.fill();
  };
  const title = (
    txt: string,
    y: number,
    size: number,
    color = green,
    max = 875,
  ) => {
    g.fillStyle = color;
    g.textAlign = "center";
    g.font = "900 " + size + 'px "Nunito Variable", sans-serif';
    if (g.measureText(txt).width > max)
      g.font =
        "900 " +
        Math.floor((size * max) / g.measureText(txt).width) +
        'px "Nunito Variable", sans-serif';
    g.fillText(txt, 540, y, max);
  };
  box(0, 0, 1080, 1440, 0, "#deeee0");
  box(35, 35, 1010, 1370, 92, "#fffbef");
  const colors = ["#ffcb49", "#8ac5db", "#f28866", "#76b39d"];
  for (let i = 0; i < 2; i++) {
    g.save();
    if (i) {
      g.translate(1080, 0);
      g.scale(-1, 1);
    }
    g.lineWidth = 4;
    g.strokeStyle = green;
    g.beginPath();
    g.moveTo(-2, 200);
    g.quadraticCurveTo(246, 236, 477, -25);
    g.stroke();
    for (let n = 0; n < 5; n++) {
      const t = n * 0.163 + 0.075;
      g.save();
      g.translate(-2 + 496 * t - 17 * t * t, 200 + 72 * t - 297 * t * t);
      g.rotate(Math.atan2(72 - 594 * t, 496 - 34 * t));
      g.beginPath();
      g.moveTo(-32, 0);
      g.lineTo(32, 0);
      g.lineTo(0, 76);
      g.closePath();
      g.fillStyle = colors[(n + i) % 4];
      g.fill();
      g.restore();
    }
    for (let j = 0; j < 12; j++) {
      g.save();
      g.translate(75 + ((j * 47) % 90), 340 + j * 71);
      g.rotate(j * 0.71);
      box(-5, -12, 10, 24, 5, colors[(i + j) % 4]);
      g.restore();
    }
    g.restore();
  }
  g.drawImage(bear, 411, 106, 258, 268);
  title("ПОКАНА ЗА РОЖДЕН ДЕН", 454, 42);
  title(name, 605, 134, coral, 818);
  title("навършва " + age + (age === 1 ? " година!" : " години!"), 697, 65);
  box(438, 746, 204, 10, 5, "#ffc54c");
  title("Ела да празнуваме заедно!", 842, 47);
  const day = new Date(date + "T12:00:00Z").toLocaleDateString("bg-BG", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Europe/Sofia",
  });
  title(day.charAt(0).toUpperCase() + day.slice(1), 951, 48, green, 810);
  const [h, m] = time.split(":").map(Number);
  box(276, 983, 528, 108, 54, "#ffda67");
  title(time + " – " + timeLabel((h + duration) * 60 + m) + " ч.", 1054, 52);
  title(place, 1198, 60, green, 720);
  title(address, 1260, 40, green, 795);
  g.drawImage(balloons, 17, 940, 195, 255);
  g.drawImage(valley, 0, 1302, 1080, 138);
  return new Promise<Blob>((resolve, reject) =>
    c.toBlob((blob) => (blob ? resolve(blob) : reject(Error())), "image/png"),
  );
}

export function BirthdayInvitation({
  record,
  site,
}: {
  record: Row;
  site?: Row;
}) {
  const { name, age } = record.invitation;
  const { date, time, duration } = record;
  const [file, setFile] = useState<{ url: string; image: File } | null>(null);
  const [problem, warn] = useState("");
  useEffect(() => {
    let live = true,
      url = "";
    drawCard(
      name,
      Number(age),
      date,
      time,
      duration,
      site?.name || "Детски център",
      ["Кюстендил", site?.address].filter(Boolean).join(", "),
    )
      .then((blob) => {
        if (!live) return;
        url = URL.createObjectURL(blob);
        setFile({
          url,
          image: new File([blob], "pokana.png", { type: "image/png" }),
        });
      })
      .catch(() => {
        if (live)
          warn("Не успяхме да подготвим поканата. Отворете страницата отново.");
      });
    return () => {
      live = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [name, age, date, time, duration, site?.name, site?.address]);
  return (
    <div className="invitation-preview">
      <div>
        <h3>
          <Gift size={26} /> Покана за гостите
        </h3>
        <p>
          Изберете Viber, Messenger или WhatsApp от менюто за споделяне на
          телефона. Ако приложението липсва, свалете поканата и я изпратете като
          снимка. В нея няма личен код или данни за контакт на родителя.
        </p>
        {!site?.address && (
          <p>Адресът още не е публикуван. Уточнете го отделно с гостите.</p>
        )}
        {file && (
          <div className="chips">
            <a className="btn" href={file.url} download="pokana.png">
              <Download size={18} /> Свали поканата
            </a>
            {navigator.canShare?.({ files: [file.image] }) && (
              <button
                className="btn"
                onClick={async () => {
                  try {
                    await navigator.share({ files: [file.image] });
                  } catch (e) {
                    if ((e as Error).name !== "AbortError")
                      warn("Свалете изображението и го изпратете като снимка.");
                  }
                }}
              >
                <Share2 size={18} /> Сподели
              </button>
            )}
          </div>
        )}
        {problem && <p role="status">{problem}</p>}
      </div>
      {file && <img src={file.url} alt={"Покана за рождения ден на " + name} />}
    </div>
  );
}

export function PrivateLink({
  secret,
  code,
}: {
  secret?: string;
  code: string;
}) {
  const [copied, mark] = useState<"code" | "link">();
  const [manual, show] = useState<{ value: string; label: string }>();
  async function copy(kind: "code" | "link") {
    if (kind === "link" && !secret) return;
    const value =
      kind === "code"
        ? code
        : new URL(sitePath("/track#" + secret), location.origin).href;
    mark(undefined);
    show(undefined);
    try {
      await navigator.clipboard.writeText(value);
      mark(kind);
    } catch {
      show({ value, label: kind === "code" ? "Личен код" : "Личен линк" });
    }
  }
  return (
    <section className="tracking-copy" aria-label="Личен достъп">
      {code && (
        <>
          <h3>Код на резервацията</h3>
          <output className="personal-code" aria-label="Код на резервацията">
            {code.startsWith("DK-")
              ? code
              : code.slice(0, 3) + " " + code.slice(3)}
          </output>
          {secret && (
            <p>
              С кода и телефона проверявате статуса. Запазете личния линк за
              поканата, промени и отказ. Не го споделяйте с гостите.
            </p>
          )}
        </>
      )}
      <div className="copy-options">
        {code && (
          <button type="button" className="btn" onClick={() => copy("code")}>
            {copied === "code" ? <Check size={17} /> : <Copy size={17} />}{" "}
            Копирай кода
          </button>
        )}
        {secret && (
          <button type="button" className="chip" onClick={() => copy("link")}>
            {copied === "link" ? <Check size={17} /> : <LinkIcon size={17} />}{" "}
            Копирай линка
          </button>
        )}
      </div>
      <div role="status">
        {copied && (
          <p>{copied === "code" ? "Кодът е копиран." : "Линкът е копиран."}</p>
        )}
      </div>
      {manual && (
        <label>
          {manual.label} · маркирайте и копирайте
          <input
            readOnly
            value={manual.value}
            onFocus={(e) => e.target.select()}
            onClick={(e) => e.currentTarget.select()}
          />
        </label>
      )}
    </section>
  );
}
