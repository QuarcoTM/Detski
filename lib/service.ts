import { bookingEmail } from "./mail-template";
import { duplicateIndex, otherParties } from "./party-report";
import { pauseNotice, absentStatus, money } from "./model";
import {
  bookingLookupCode,
  contactErrors,
  invitationErrors,
  phoneKey,
  phoneIssue,
} from "./booking-fields";
import {
  DEFAULT_MIN_KIDS,
  SEATS_PER_TABLE,
  bookableSeats,
  partySpace,
  overlaps,
  hallBlocks,
  type HallBlock,
  timeLabel,
} from "./parties";
import { viaGateway, gateway } from "./gateway";
import { cookies } from "next/headers";
import { createClient } from "@supabase/supabase-js";
import {
  randomUUID,
  randomInt,
  randomBytes,
  createHash,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";
import { z } from "zod";
import { transact } from "./db";
import {
  Row,
  Rows,
  day,
  tomorrow,
  phoneOnly,
  now,
  clock,
  roles,
  rights,
  exposed,
  fields,
  numeric,
  bool,
  options,
  stages,
  cost,
  PLAY_PRICE,
  REQUIRED_MENU_FROM,
} from "./model";
import { Resend } from "resend";
const env = process.env;
export const mailEnabled = () =>
  !!(env.RESEND_API_KEY && env.MAIL_FROM && env.SITE_URL);
const remote = () => !!env.DATABASE_URL || viaGateway();
const auth = () =>
  createClient(env.SUPABASE_URL!, env.SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false },
  });
const id = () => randomUUID(),
  token = () => randomBytes(24).toString("hex"),
  hash = (s: string) => createHash("sha256").update(s).digest("hex");
// Keep the six-digit references issued before sequential numbering.
function personalCode(row: Row) {
  if (row.bookingCode) return row.bookingCode as string;
  const part = hash("detski-lookup:" + row.secret).slice(0, 12);
  return String(100000 + (Number.parseInt(part, 16) % 900000));
}
const revisionOf = (r: Row) =>
  hash(
    JSON.stringify([r.request, r.status, r.paid, r.tables, r.private, r.total]),
  );
function privateBooking(row: Row) {
  return {
    ...row,
    status: row.noShow ? absentStatus : row.status,
    personalCode: personalCode(row),
  };
}
export class Problem extends Error {}
function check(ok: unknown, msg = "Проверете въведените данни."): asserts ok {
  if (!ok) throw new Problem(msg);
}
const number = (n: unknown, min = 0, max = 10000) =>
  z.coerce.number().int().min(min).max(max).parse(n);
const str = (v: unknown) => z.string().trim().min(1).max(200).parse(v);
const date = (v: unknown) => z.iso.date().parse(v);
const email = (v: unknown) => z.email().parse(v).toLowerCase();
const price = (v: number) => Math.round(v * 100) / 100;
function actor(rows: Rows, sid: string) {
  const session = rows.find(
    (x) => x.kind === "session" && x.id === hash(sid) && x.until > Date.now(),
  );
  const u = rows.find((x) => x.kind === "user" && x.id === session?.owner);
  if (!u) return;
  const staff = rows.find((x) => x.kind === "staff" && x.owner === u.id);
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    points: u.points,
    role: (
      env.DETSKI_OWNER_HASH
        ? hash(u.email) === env.DETSKI_OWNER_HASH
        : u.email === env.OWNER_EMAIL
    )
      ? roles[0]
      : staff && !staff.disabled
        ? staff.role
        : "",
    deletion: u.deletion,
  };
}
export async function identity() {
  const sid = (await cookies()).get("center")?.value;
  return sid
    ? transact(async ({ rows }) => actor(rows, sid), false, [
        "session",
        "user",
        "staff",
      ])
    : undefined;
}
export async function limit(key: string, max: number, minutes = 1) {
  const minute = Math.floor(Date.now() / 60000);
  // The legacy HTTPS gateway has its own one-minute cleanup policy.
  const windowSize = viaGateway() ? 1 : minutes;
  const bucket = Math.floor(minute / windowSize) * windowSize + windowSize - 1;
  const n = viaGateway()
    ? (await gateway({ op: "limit", key: hash(key + bucket), bucket })).n
    : await transact(
        async ({ q }) => {
          const keyId = hash(key + bucket);
          const [r] = await q(
            `insert into center.journal as j values($1,'limit',jsonb_build_object('id',$1::text,'kind','limit','n',1,'bucket',$2::int)) on conflict(id) do update set data=jsonb_set(j.data,'{n}',to_jsonb((j.data->>'n')::int+1)) returning data`,
            [keyId, bucket],
          );
          if (Math.random() < 0.03)
            await q(
              "delete from center.journal where kind='limit' and (data->>'bucket')::int<$1",
              [minute - 2],
            );
          return r.data.n;
        },
        false,
        [],
      );
  check(
    n <= max,
    windowSize > 1
      ? "Твърде много опити. Използвайте личния линк или опитайте след 15 минути."
      : "Твърде много заявки. Опитайте след минута.",
  );
}
async function recovery(a: any) {
  check(
    remote() &&
      env.SITE_URL &&
      env.SUPABASE_URL &&
      env.SUPABASE_PUBLISHABLE_KEY,
    "Възстановяването изисква свързан профил в Supabase.",
  );
  // A fresh auth client per request. Never return access or refresh tokens.
  const key = "detski-recovery";
  const verifierKey = key + "-code-verifier";
  const values = new Map<string, string>();
  const sb = createClient(env.SUPABASE_URL, env.SUPABASE_PUBLISHABLE_KEY, {
    auth: {
      flowType: "pkce",
      autoRefreshToken: false,
      detectSessionInUrl: false,
      persistSession: true,
      storageKey: key,
      storage: {
        getItem: (k) => values.get(k) ?? null,
        setItem: (k, v) => {
          values.set(k, v);
        },
        removeItem: (k) => {
          values.delete(k);
        },
      },
    },
  });
  if (a.action === "forgot") {
    const address = email(a.email);
    await limit("recover:" + address, 1);
    const { error } = await sb.auth.resetPasswordForEmail(address, {
      redirectTo: env.SITE_URL + "/profile/",
    });
    const verifier = values.get(verifierKey);
    check(
      !error && verifier,
      "Заявката за възстановяване не е приета. Опитайте по-късно.",
    );
    return { verifier };
  }
  const password = z.string().min(10).max(128).parse(a.password);
  const verifier = z.string().min(40).max(256).parse(a.verifier);
  check(
    /^"[a-zA-Z0-9._~-]+\/recovery"$/.test(verifier),
    "Поискайте нов линк за възстановяване.",
  );
  values.set(verifierKey, verifier);
  const result = await sb.auth.exchangeCodeForSession(str(a.code));
  check(
    !result.error && result.data.user && result.data.session,
    "Невалиден или изтекъл линк. Поискайте нов.",
  );
  const uid = result.data.user.id;
  try {
    await transact(
      async ({ rows, remove }) => {
        for (const row of rows.filter(
          (x) => x.kind === "session" && x.owner === uid,
        ))
          await remove(row);
      },
      true,
      ["session"],
    );
    const changed = await sb.auth.updateUser({ password });
    check(
      !changed.error,
      "Паролата не е променена. Поискайте нов линк и изберете различна парола.",
    );
    return { message: "Паролата е променена. Влезте с новата парола." };
  } finally {
    await sb.auth.signOut({ scope: "local" });
  }
}
export async function login(a: any, issue?: (token: string) => void) {
  if (["forgot", "recover"].includes(a.action)) return recovery(a);
  check(a.action === "login", "Достъпът е само за служители.");
  const e = email(a.email),
    p = z.string().min(10).max(128).parse(a.password);
  let uid: string | undefined;
  if (remote()) {
    const sb = auth();
    const { data, error } = await sb.auth.signInWithPassword({
      email: e,
      password: p,
    });
    check(
      !error && data.user?.email_confirmed_at,
      "Проверете имейла и паролата.",
    );
    uid = data.user.id;
  }
  const sid = token();
  await transact(async ({ rows, save }) => {
    let u = rows.find((x) => x.kind === "user" && x.email === e);
    if (!remote()) {
      if (e === env.OWNER_EMAIL) {
        check(
          a.action === "login" && p === env.LOCAL_PASSWORD,
          "Невалиден вход.",
        );
      } else
        check(
          u?.digest &&
            timingSafeEqual(
              scryptSync(p, u.salt, 64),
              Buffer.from(u.digest, "hex"),
            ),
          "Невалиден вход.",
        );
    }
    const owner = env.DETSKI_OWNER_HASH
      ? hash(e) === env.DETSKI_OWNER_HASH
      : e === env.OWNER_EMAIL;
    check(
      owner ||
        (u &&
          rows.some(
            (x) =>
              x.kind === "staff" &&
              x.owner === u?.id &&
              !x.disabled &&
              rights(x.role).length,
          )),
      "Достъпът е само за служители.",
    );
    if (!u) {
      u = { kind: "user", id: uid || id(), email: e };
      await save(u);
    }
    check(!uid || uid === u.id);
    await save({
      kind: "session",
      id: hash(sid),
      owner: u.id,
      until: Date.now() + 8 * 3600000,
    });
  });
  if (issue) issue(sid);
  else
    (await cookies()).set("center", sid, {
      httpOnly: true,
      sameSite: "lax",
      secure: remote(),
      path: "/",
      maxAge: 28800,
    });
  return { message: "Успешен вход" };
}
function validate(k: string, input: any, rows: Rows) {
  check(Object.hasOwn(fields, k));
  const r: Row = { kind: k, id: input.id || id() };
  for (const key of Object.keys(fields[k])) {
    const v = input[key];
    if (bool.includes(key)) r[key] = !!v;
    else if (numeric.includes(key)) {
      r[key] = z.coerce
        .number()
        .min(0)
        .max(1e7)
        .parse(key === "partyPrice" && v == null ? PLAY_PRICE : v || 0);
      check(
        [
          "price",
          "partyPrice",
          "qty",
          "fee",
          "child",
          "deposit",
          "min",
          "balance",
        ].includes(key) || Number.isInteger(r[key]),
      );
      if (
        ["capacity", "step", "minutes", "parallel", "count", "tables"].includes(
          key,
        )
      )
        check(r[key] > 0);
      if (
        (key === "price" && k !== "stock") ||
        ["partyPrice", "fee"].includes(key)
      )
        check(price(r[key]) === r[key], "Цените са с точност до цент.");
      if (key === "discount") check(r[key] <= 100);
    } else {
      const t = (r[key] = z
        .string()
        .trim()
        .max(8000)
        .parse(v || ""));
      if (["image", "logo"].includes(key) && t)
        check(/^(https:\/\/|\/[\w-])/.test(t));
      if (["color", "green", "accent"].includes(key))
        check(/^#[a-f0-9]{6}$/i.test(t));
      if (key === "name" || key === "heading" || key === "age") str(t);
      if (key === "date" && ((k !== "stock" && k !== "movement") || t)) date(t);
      if (key === "type") check(options[k].includes(t));
      if (key === "role") check(roles.slice(1).includes(t));
      if (["category", "stock", "staff", "item", "rate", "zone"].includes(key))
        check(rows.some((x) => x.kind === key && x.id === t));
      if (key === "owner" && (k === "staff" || t))
        check(rows.some((x) => x.kind === "user" && x.id === t));
      if (key === "start" || key === "end")
        z.iso.datetime({ local: true }).parse(t);
    }
  }
  if (k === "settings" || (k === "holiday" && !r.closed))
    check(r.open < r.close && r.close <= 24);
  if (k === "settings")
    check(
      r.minKids >= 1 &&
        r.minKids <= 200 &&
        r.minKids + 1 <=
          Math.min(r.capacity - r.reserve, r.tables * SEATS_PER_TABLE),
      "Осигурете места за минималния брой деца и поне един възрастен.",
    );
  if (k === "settings")
    check(
      r.reserve < r.capacity &&
        r.prep <= r.open * 60 &&
        r.clean <= (24 - r.close) * 60,
      "Проверете местата и интервалите в рамките на деня.",
    );
  if (k === "event") check(/^([01]\d|2[0-3]):[0-5]\d$/.test(r.time));
  if (k === "shift") check(r.end > r.start);
  if (k === "gallery" || k === "site" || k === "zone" || k === "item")
    check(!!r.image, "Добавете изображение.");
  if (k === "staff")
    check(
      !rows.some((x) => x.kind === k && x.owner === r.owner && x.id !== r.id),
    );
  if (k === "card" && r.type !== "Месечна") check(r.balance > 0);
  return r;
}
function free(active: Rows, b: Row, s: Row) {
  const space = partySpace(active, b.begin, b.finish, s, b.private);
  return space.seats >= b.seats && space.tables >= b.tables;
}
export async function dispatch(a: any, sid = ""): Promise<any> {
  const action = str(a.action);
  let lookupPhone = "",
    lookupCode = "";
  if (action === "lookup") {
    const phone = typeof a.phone === "string" ? a.phone.trim() : "";
    const issue = phoneIssue(phone);
    if (issue) throw new Problem(issue);
    lookupCode = bookingLookupCode(a.personalCode);
    check(lookupCode, "Въведете код като DK-0001 или стар шестцифрен код.");
    lookupPhone = phoneKey(phone);
    await limit("booking-lookup:" + lookupPhone + ":", 5, 15);
  }
  const result = await transact(
    async ({ rows, save, remove }) => {
      const all = (k: string) => rows.filter((r) => r.kind === k);
      const get = (k: string, i: string) => {
        const r = all(k).find((x) => x.id === i);
        check(r, "Записът не е намерен.");
        return r;
      };
      const actorInfo = actor(rows, sid),
        current = actorInfo?.role ? actorInfo : undefined,
        access = rights(current?.role || "");
      const can = (k: string) => access.includes(k);
      const audit = async (k: string, i: string, detail = "", memo = "") =>
        save({
          kind: "audit",
          id: id(),
          created: now(),
          actor: current?.email || "Гост",
          action,
          target: k,
          ...(detail ? { detail } : {}),
          ...(memo ? { memo } : {}),
          record: i,
        });
      const s = all("settings")[0],
        site = all("site")[0];
      const available = (k: string, i: string) => {
        const x = get(k, i);
        check(
          !x.hidden &&
            !x.sold &&
            (k !== "item" || !get("category", x.category).hidden),
          "Изборът не е наличен.",
        );
        return x;
      };
      const income = async (type: string, amount: number, name: string) => {
        if (amount > 0)
          await save({
            kind: "income",
            id: id(),
            type,
            name,
            price: price(amount),
            date: day(),
            created: now(),
          });
      };
      const notify = async (r: Row) => {
        if (r.email && mailEnabled())
          await save({
            id: id(),
            kind: "mail",
            booking: r.id,
            status: r.status,
            created: now(),
          });
      };
      if (action === "logout") {
        const session = all("session").find((x) => x.id === hash(sid));
        if (session) await remove(session);
        return {};
      }
      if (action === "profile") return current?.role ? { current } : {};
      if (["account", "register"].includes(action))
        throw new Problem("Клиентските профили са изключени.");
      if (action === "block" || action === "unblock") {
        check(can("settings"), "Нямате право да блокирате часове.");
        let blocks: HallBlock[] = (s.blocks || []).filter(
          (x: HallBlock) => x.date >= day(),
        );
        if (action === "block") {
          const d = date(a.date),
            begin = number(a.begin, 0, 1439),
            finish = number(a.finish, 1, 1440);
          check(
            d >= day() &&
              begin < finish &&
              begin % 30 === 0 &&
              finish % 30 === 0,
            "Проверете датата и часовете.",
          );
          check(
            !blocks.some((x) => x.date === d && overlaps(x, begin, finish)),
            "Периодът се застъпва с друга забрана.",
          );
          check(
            !all("booking").some(
              (x) =>
                x.date === d &&
                ["Нова", "Потвърдена"].includes(x.status) &&
                x.begin < finish &&
                begin < x.finish,
            ),
            "Има резервация в този период. Изберете други часове.",
          );
          const block = { id: id(), date: d, begin, finish };
          blocks.push(block);
          await audit("calendar", block.id);
        } else {
          check(
            blocks.some((x) => x.id === a.id),
            "Този период вече е освободен.",
          );
          blocks = blocks.filter((x) => x.id !== a.id);
          await audit("calendar", a.id);
        }
        await save({ ...s, blocks });
        return {};
      }
      if (action === "admin") {
        check(access.length, "Нямате достъп.");
        const journals = new Map<string, Rows>();
        const index = duplicateIndex(can("booking") ? all("booking") : []);
        if (can("booking"))
          for (const entry of all("audit")) {
            if (entry.target !== "booking") continue;
            const history = journals.get(entry.record) || [];
            history.push(entry);
            journals.set(entry.record, history);
          }
        const records = rows.flatMap((r) => {
          if (r.kind === "holiday" && can("booking") && !r.hidden) return [r];
          if (r.kind === "settings" && can("booking") && !can("settings")) {
            const {
              kind,
              id,
              open,
              close,
              capacity,
              reserve,
              tables,
              parallel,
            } = r;
            return [
              {
                kind,
                id,
                open,
                close,
                capacity,
                reserve,
                tables,
                parallel,
                blocks: r.blocks,
                prep: r.prep,
                clean: r.clean,
              },
            ];
          }
          if (r.kind === "settings" && can("settings"))
            return [{ ...r, partyPrice: r.partyPrice ?? PLAY_PRICE }];
          if (r.kind === "booking" && can("booking")) {
            const copy: Row = {
              ...r,
              revision: revisionOf(r),
              similar: ["Нова", "Потвърдена"].includes(r.status)
                ? otherParties(index, r.date, r.phone, r.id).map((x) =>
                    [x.bookingCode, x.time].filter(Boolean).join(" · "),
                  )
                : [],
              timeline: (journals.get(r.id) || []).map(
                ({ id, created, actor, action, detail, memo }) => ({
                  id,
                  created,
                  actor,
                  action,
                  detail,
                  memo,
                }),
              ),
            };
            for (const key of ["secret", "request", "invitation", "checkout"])
              delete copy[key];
            return [copy];
          }
          if (r.kind === "user")
            return can("user")
              ? [
                  {
                    kind: r.kind,
                    id: r.id,
                    email: r.email,
                    name: r.name,
                    deletion: r.deletion,
                    points: r.points,
                  },
                ]
              : [];
          if (r.kind === "visit" && can("active") && !can("visit") && !r.end)
            return [
              {
                id: r.id,
                kind: r.kind,
                name: r.name,
                count: r.count,
                zone: r.zone,
                ts: r.ts,
              },
            ];
          if (
            r.kind === "order" &&
            can("kitchen") &&
            !can("order") &&
            r.stage < 4
          )
            return [
              {
                id: r.id,
                kind: r.kind,
                tableName: r.tableName,
                items: r.items.map((i: Row) => ({ name: i.name, qty: i.qty })),
                stage: r.stage,
                created: r.created,
              },
            ];
          return can(r.kind) ||
            (["rate", "zone"].includes(r.kind) && can("visit"))
            ? [r]
            : [];
        });
        return {
          records,
          access: ["home", ...access.filter((k) => k !== "home")],
          current,
        };
      }
      if (action === "signup") {
        const e = available("event", a.id);
        check(
          !site.closed &&
            e.date + "T" + e.time > now() &&
            all("signup").filter((r) => r.event === e.id).length < e.capacity,
          "Няма свободни места.",
        );
        await save({
          kind: "signup",
          id: id(),
          event: e.id,
          name: e.name,
          email: email(a.email),
          date: e.date,
          owner: current?.id,
        });
        return { message: "Записването е прието." };
      }
      const tracked = () => {
        const r = all("booking").find(
          (x) => x.secret === a.secret && !!a.secret,
        );
        check(r, "Невалиден личен код.");
        return r;
      };
      if (action === "lookup") {
        const matches = all("booking").filter(
          (r) =>
            phoneKey(r.phone) === lookupPhone && personalCode(r) === lookupCode,
        );
        check(
          matches.length === 1,
          "Кодът и телефонът не съвпадат. Проверете ги или използвайте личния линк.",
        );
        const booking = matches[0];
        // An enumerable DK reference and a phone number are not proof of
        // ownership. Only the private link or the signed-in owner can manage it.
        if (!booking.bookingCode || (current && booking.owner === current.id))
          return privateBooking(booking);
        return {
          limited: true,
          personalCode: booking.bookingCode,
          status: booking.noShow ? absentStatus : booking.status,
        };
      }
      if (action === "track")
        return {
          ...privateBooking(tracked()),
          payable: false,
        };
      if (action === "cancel") {
        const r = tracked();
        check(
          r.deadline > now() &&
            ["Нова", "Потвърдена"].includes(r.status) &&
            !r.checkout &&
            !r.paid,
          "За отказ се свържете с центъра.",
        );
        r.status = "Отказана";
        delete r.invitation;
        await save(r);
        await audit("booking", r.id, "Отказ от клиента");
        return privateBooking(r);
      }
      if (action === "slots" || action === "book" || action === "month") {
        const d = date(a.date),
          h = all("holiday").find((r) => r.date === d && !r.hidden) || s;
        const today = day();
        const phoneBooking = a.byPhone === true;
        if (phoneBooking)
          check(
            can("booking") && !a.secret,
            "Нямате право да въвеждате телефонни резервации.",
          );
        if (action !== "month") check(d >= today, "Изберете предстояща дата.");
        if (action !== "month") check(d !== today || phoneBooking, phoneOnly);
        const editing = a.editId !== undefined;
        if (editing)
          check(phoneBooking && can("booking"), "Нямате право за редакция.");
        const old = editing
          ? get("booking", str(a.editId))
          : a.secret
            ? tracked()
            : undefined;
        if (!phoneBooking && !old && site.pauseBookings)
          throw new Problem(site.pauseText || pauseNotice);
        if (editing && old) {
          check(
            ["Нова", "Потвърдена"].includes(old.status) && !old.checkout,
            "Резервацията не е активна.",
          );
          check(
            a.revision === revisionOf(old),
            "Има по-нова промяна. Отворете резервацията отново.",
          );
          a = {
            ...a,
            name: old.name,
            email: old.email,
            phone: old.phone,
            invitation: old.invitation,
            note: old.note,
            reminder: old.reminder,
            offer: old.offer,
          };
        }
        if (old && !editing)
          check(
            old.deadline > now() &&
              !old.checkout &&
              !old.paid &&
              ["Нова", "Потвърдена"].includes(old.status),
            "Промяна е възможна само чрез екипа.",
          );
        const duration = number(a.duration, 2, 5),
          kids = number(a.kids, 1, 200),
          adults = number(a.adults, 1, 200),
          seats = kids + adults;
        const exclusive = !!old?.private;
        const minimum = phoneBooking ? 1 : (s.minKids ?? DEFAULT_MIN_KIDS);
        if (action === "month") {
          const month = d.slice(0, 7);
          const parties = all("booking").filter(
            (r) =>
              r.id !== old?.id &&
              r.date?.startsWith(month) &&
              !["Отказана", "Приключена"].includes(r.status),
          );
          const dates: Record<string, string> = {};
          const n = new Date(
            Date.UTC(+month.slice(0, 4), +month.slice(5), 0),
          ).getUTCDate();
          const currentTime = now();
          for (let i = 1; i <= n; i++) {
            const dateKey = month + "-" + String(i).padStart(2, "0");
            if (dateKey < today || (dateKey === today && !phoneBooking))
              continue;
            const schedule =
              all("holiday").find((r) => r.date === dateKey && !r.hidden) || s;
            if (site.closed || schedule.closed) {
              dates[dateKey] = "closed";
              continue;
            }
            const blocks = hallBlocks(s, dateKey);
            const onDay = parties.filter((r) => r.date === dateKey);
            dates[dateKey] = "full";
            for (
              let t = schedule.open * 60;
              t <= (schedule.close - 2) * 60;
              t += 30
            ) {
              if (dateKey + "T" + timeLabel(t) <= currentTime) continue;
              if (
                blocks.some((x) => overlaps(x, t - s.prep, t + 120 + s.clean))
              )
                continue;
              const space = partySpace(
                onDay,
                t - s.prep,
                t + 120 + s.clean,
                s,
                exclusive,
              );
              if (bookableSeats(space) >= minimum + 1) {
                dates[dateKey] = "free";
                break;
              }
            }
          }
          return { dates };
        }
        if (action === "book")
          check(
            kids >= minimum,
            "Минимумът за онлайн резервация е " + minimum + " деца.",
          );
        const lines = [
          {
            name: "Достъп до зоните за игра",
            qty: kids,
            sum: price(kids * (s.partyPrice ?? PLAY_PRICE)),
          },
        ];
        let menuCount = 0;
        const menuRequired = kids >= REQUIRED_MENU_FROM;
        for (const [i, n] of Object.entries(a.cart || {})) {
          const qty = number(n, 0, 200);
          if (!qty) continue;
          const candidate = rows.find(
            (x) => x.id === i && ["item", "extra"].includes(x.kind),
          );
          const legacy =
            candidate && (candidate.kind === "extra" || !candidate.kids);
          // Keep historical preorders unchanged when an existing booking is edited.
          check(
            !legacy || Number(old?.cart?.[i]) === qty,
            "При резервация се избира само детско меню.",
          );
          const item = legacy ? candidate : available("item", i);
          if (item.kind === "item" && item.kids) menuCount += qty;
          lines.push({ name: item.name, qty, sum: price(item.price * qty) });
        }
        check(
          !a.code,
          "Кодовете за отстъпка вече не се приемат. Обновете страницата.",
        );
        const total =
          lines.reduce((sum, x) => sum + Math.round(x.sum * 100), 0) / 100;
        const active = all("booking").filter(
          (r) =>
            r.date === d &&
            r.id !== old?.id &&
            !["Отказана", "Приключена"].includes(r.status),
        );
        const blocks = hallBlocks(s, d);
        const slots: Row[] = [];
        if (!site.closed && !h.closed && d >= day())
          for (let m = h.open * 60; m <= (h.close - duration) * 60; m += 30) {
            const time = timeLabel(m);
            const b = {
              id: time,
              kind: "slot",
              begin: m - s.prep,
              finish: m + duration * 60 + s.clean,
              seats,
              tables: Math.max(
                old?.tables || 0,
                Math.ceil(seats / SEATS_PER_TABLE),
              ),
            };
            const space = partySpace(active, b.begin, b.finish, s, exclusive);
            const availableSeats =
              space.tables >= b.tables &&
              d + "T" + time > now() &&
              !blocks.some((x) => overlaps(x, b.begin, b.finish))
                ? bookableSeats(space)
                : 0;
            slots.push({
              ...b,
              endTime: timeLabel(m + duration * 60),
              availableSeats,
              free: kids >= minimum && availableSeats >= seats,
            });
          }
        if (action === "slots")
          return {
            slots,
            total,
            lines,
            notice: s.notice,
            minimum,
            menuRequired,
            menuCount,
          };
        check(
          !menuRequired || menuCount >= kids,
          "За 10 или повече деца изберете детско меню за всяко дете.",
        );
        const slot = slots.find((x) => x.id === a.time && x.free);
        check(slot, "Часът вече не е наличен.");
        check(total === a.total, "Цените са променени. Проверете сумата.");
        check(
          total >= (old?.paid || 0),
          "Цената е по-ниска от полученото капаро.",
        );
        const issues = contactErrors(a, phoneBooking);
        const firstIssue =
          Object.values(invitationErrors(a.invitation))[0] ||
          Object.values(issues)[0];
        if (firstIssue) throw new Problem(firstIssue);
        const dt = new Date(d + "T" + slot.id + "Z");
        dt.setUTCHours(dt.getUTCHours() - s.notice);
        const r: Row = {
          begin: slot.begin,
          finish: slot.finish,
          seats,
          tables: slot.tables,
          attempt: old?.attempt || 0,
          kind: "booking",
          id: old?.id || id(),
          secret: old?.secret || token(),
          bookingCode: old?.bookingCode,
          owner: old ? old.owner : phoneBooking ? undefined : current?.id,
          byPhone: phoneBooking || old?.byPhone === true,
          created: old?.created || now(),
          paid: old?.paid,
          reminded: old?.date === d ? old?.reminded : undefined,
          date: d,
          time: slot.id,
          duration,
          kids,
          adults,
          pack: "p0", // legacy record compatibility
          cart: a.cart,
          lines,
          total,
          status: editing ? old!.status : "Нова",
          name: a.name.trim(),
          email: (a.email ?? "").trim().toLowerCase(),
          phone: a.phone.trim(),
          offer: !!a.offer,
          note: a.note ?? "",
          invitation: a.invitation
            ? z
                .object({ name: z.string().trim(), age: z.coerce.number() })
                .strict()
                .parse(a.invitation)
            : undefined,
          reminder: editing
            ? old!.reminder
            : a.reminder === true && !!a.email?.trim() && mailEnabled(),
          deadline: dt.toISOString().slice(0, 16),
          request: editing ? randomUUID() : z.uuid().parse(a.request),
          private: exclusive,
        };
        await save(r);
        await notify(r);
        if (!phoneBooking && mailEnabled() && env.BOOKING_ALERT_EMAIL)
          await save({
            kind: "mail",
            id: id(),
            booking: r.id,
            status: "Заявка за обработка",
            created: now(),
          });
        await audit(
          "booking",
          r.id,
          (old
            ? editing
              ? "Промяна от екипа"
              : "Промяна от клиента"
            : phoneBooking
              ? "Записана по телефона"
              : "Онлайн заявка") +
            " · " +
            r.date.split("-").reverse().join(".") +
            " · " +
            r.time +
            " · " +
            duration +
            " ч. · " +
            kids +
            " деца, " +
            adults +
            " възрастни · " +
            total.toFixed(2) +
            " €" +
            (lines.length > 1
              ? " · " +
                lines
                  .slice(1)
                  .map((l) => l.qty + " × " + l.name)
                  .join(", ")
              : ""),
        );
        return editing ? { personalCode: personalCode(r) } : privateBooking(r);
      }
      if (action === "table" || action === "order") {
        const t = all("table").find(
          (x) =>
            x.token === a.token && x.active && x.until > Date.now() && a.token,
        );
        check(t && !site.closed, "Невалидна или приключена сесия на масата.");
        if (action === "table") return { name: t.name };
        check(t.pin === a.pin, "Въведете ПИН кода от сервитьора.");
        const items = Object.entries(a.cart).map(([key, value]) => {
          const x = available("item", key),
            qty = number(value, 1, 30);
          return {
            id: key,
            name: x.name,
            qty,
            sum: price(qty * x.price),
            type: get("category", x.category).type,
          };
        });
        const total = price(items.reduce((n, x) => n + x.sum, 0));
        check(
          items.length && total === a.total,
          "Проверете цените и количествата.",
        );
        check(
          !all("order").some(
            (r) => r.table === t.id && Date.now() - r.ts < 30000,
          ),
          "Изчакайте 30 секунди преди следващата поръчка.",
        );
        const r = {
          kind: "order",
          id: id(),
          table: t.id,
          tableName: t.name,
          items,
          total,
          stage: 0,
          created: now(),
          ts: Date.now(),
          request: z.uuid().parse(a.request),
        };
        await save(r);
        return { message: "Приета за обработка · № " + r.id.slice(0, 8) };
      }
      if (action === "deposit")
        throw new Problem("Онлайн капаро не е налично.");
      check(current && access.length, "Изисква се служебен достъп.");
      if (action === "stage") {
        const r = get("order", a.id);
        check(
          (can("order") || (can("kitchen") && r.stage < 3)) &&
            r.stage === a.stage &&
            r.stage < stages.length - 1,
        );
        r.stage++;
        if (r.stage === 5) {
          for (const item of r.items) {
            for (const recipe of all("recipe").filter(
              (x) => x.item === item.id,
            )) {
              const x = get("stock", recipe.stock);
              check(
                x.qty >= recipe.qty * item.qty,
                "Недостатъчна наличност · " + x.name,
              );
              x.qty = +(x.qty - recipe.qty * item.qty).toFixed(5);
              await save(x);
            }
            await income(item.type, item.sum, item.name);
          }
        }
        await save(r);
        await audit(r.kind, r.id);
        return {};
      }
      if (action === "staffNote" || action === "cashDeposit") {
        check(can("booking"), "Нямате право за тази операция.");
        const r = get("booking", a.id);
        if (action === "staffNote") {
          const memo = z.string().trim().min(1).max(700).parse(a.memo);
          await audit("booking", r.id, "Бележка за екипа", memo);
        } else {
          check(
            r.status === "Потвърдена" && !r.paid && !r.checkout,
            "Проверете статуса и полученото капаро.",
          );
          const amount = z.coerce
            .number()
            .positive()
            .max(r.total)
            .parse(a.amount);
          check(
            price(amount) === amount && a.expected === r.total,
            "Проверете сумата и актуалната цена.",
          );
          await save({ ...r, paid: amount });
          await income("Рожден ден", amount, r.id);
          await audit(
            "booking",
            r.id,
            "Получено капаро на място · " + amount.toFixed(2) + " €",
          );
        }
        return {};
      }
      if (action === "refundDeposit") {
        check(can("booking"));
        const r = get("booking", a.id);
        check(
          r.status === "Отказана" &&
            r.paid > 0 &&
            !r.refunded &&
            r.paid === a.expected,
          "Проверете отказа и сумата на капарото.",
        );
        await save({ ...r, refunded: r.paid });
        await save({
          kind: "income",
          id: id(),
          type: "Рожден ден",
          price: -r.paid,
          name: r.id,
          date: day(),
          created: now(),
        });
        await audit(
          "booking",
          r.id,
          "Върнато капаро на място · " + money(r.paid),
        );
        return {};
      }
      if (action === "manage") {
        check(can("booking"));
        const r = get("booking", a.id);
        check(
          !r.checkout || r.paid || a.status === "Потвърдена",
          "Проверете чакащото плащане.",
        );
        check(
          !["Отказана", "Приключена"].includes(r.status) &&
            [
              "Нова",
              "Потвърдена",
              "Отказана",
              "Приключена",
              absentStatus,
            ].includes(a.status),
        );
        if (a.status === absentStatus) {
          check(
            r.status === "Потвърдена" && r.date + "T" + r.time <= now(),
            "Неявяване се отбелязва след началния час на потвърден празник.",
          );
          delete r.invitation;
          await save({ ...r, status: "Отказана", noShow: true });
          await audit("booking", r.id, absentStatus);
          return {};
        }
        if (r.paid)
          check(
            a.status !== "Нова" &&
              (a.status !== "Отказана" || a.acknowledgePaid === r.paid),
            "Има получено капаро. Потвърдете отказа отделно.",
          );
        if (["Отказана", "Приключена"].includes(a.status)) delete r.invitation;
        if (a.status === "Приключена") {
          check(r.status === "Потвърдена");
          await income("Рожден ден", r.total - (r.paid || 0), r.id);
          if (r.owner) {
            const u = get("user", r.owner);
            await save({
              ...u,
              points: (u.points || 0) + Math.floor(r.total * s.points),
            });
          }
        }
        if (r.status !== "Потвърдена" && a.status === "Потвърдена")
          await notify({ ...r, status: a.status });
        await save({
          ...r,
          status: a.status,
          tables: number(a.tables, 1, s.tables),
          private: !!a.private,
        });
        await audit(
          r.kind,
          r.id,
          a.status +
            " · маси " +
            a.tables +
            (a.private ? " · частно събитие" : " · обща зала"),
        );
        return {};
      }
      if (action === "finish") {
        check(can("visit"));
        const r = get("visit", a.id);
        check(!r.end);
        const c = cost(r);
        if (r.card) {
          const card = get("card", r.card);
          if (r.credit) card.balance = Math.max(0, card.balance - c.elapsed);
          if (r.voucher)
            card.balance = price(Math.max(0, card.balance - c.raw));
          await save(card);
        }
        await save({ ...r, end: now(), total: c.total, elapsed: c.elapsed });
        await income("Игра", c.total, r.name);
        await audit(r.kind, r.id);
        return {};
      }
      const k = str(a.kind);
      check(can(k) && Object.hasOwn(fields, k));
      const old = a.data?.id ? get(k, a.data.id) : undefined;
      if (old)
        check(!["movement", "visit", "income", "expense", "card"].includes(k));
      if (action === "delete") {
        check(
          old &&
            !["settings", "site", "staff", "zone", "legal"].includes(k) &&
            !rows.some((x) => x !== old && Object.values(x).includes(old.id)),
          "Записът се използва. Скрийте го вместо изтриване.",
        );
        await remove(old);
        await audit(k, old.id);
        return {};
      }
      check(action === "save" && (old || !["settings", "site"].includes(k)));
      const r = validate(k, a.data, rows);
      if (k === "settings") {
        r.blocks = s.blocks || [];
        const active = all("booking").filter(
          (b) =>
            b.date >= day() && !["Отказана", "Приключена"].includes(b.status),
        );
        for (const b of active)
          check(
            free(
              active.filter((t) => t.id !== b.id && t.date === b.date),
              b,
              r,
            ),
            "Настройките противоречат на активни резервации.",
          );
      }
      if (k === "zone")
        check(
          r.capacity >=
            all("visit")
              .filter((x) => x.zone === r.id && !x.end)
              .reduce((n, x) => n + x.count, 0),
          "Има повече активни посещения.",
        );
      if (k === "holiday")
        check(
          !all(k).some((x) => x.id !== r.id && x.date === r.date),
          "Вече има график за тази дата.",
        );
      r.created = old?.created || now();
      if (k === "table") {
        const keep = r.active && old?.active && old.until > Date.now();
        r.token = keep ? old.token : token();
        r.pin = keep ? old.pin : String(randomInt(100000, 1000000));
        r.until = keep ? old.until : Date.now() + 6 * 3600000;
      }
      if (k === "visit") {
        const z = get("zone", r.zone),
          rate = get("rate", r.rate);
        check(
          !rate.hidden && rate.zone === r.zone && !z.hidden,
          "Изберете тарифа за тази зона.",
        );
        check(
          all(k)
            .filter((x) => !x.end && x.zone === z.id)
            .reduce((n, x) => n + x.count, 0) +
            r.count <=
            z.capacity,
          "Недостатъчен капацитет.",
        );
        const offset = Date.parse(now() + "Z") - Date.parse(r.start + "Z");
        check(offset >= 0 && offset <= 86400000, "Проверете началния час.");
        Object.assign(r, {
          ts: Date.now() - offset,
          discount: s.discount ?? 0,
          tariff: { ...rate },
        });
        if (r.code) {
          const card = get("card", r.code);
          check(
            card.date >= day() &&
              (card.balance > 0 || card.type === "Месечна") &&
              !all(k).some((x) => x.card === card.id && !x.end),
            "Картата е невалидна или заета.",
          );
          check(
            card.type === "Семейна" || r.count === 1,
            "Необходима е семейна карта.",
          );
          r.card = card.id;
          r.cover = card.type;
          if (card.type === "Часове") r.credit = card.balance;
          else if (card.type === "Ваучер") r.voucher = card.balance;
          else if (card.type !== "Месечна") {
            check(card.balance >= 1);
            card.balance--;
            await save(card);
          }
        }
      }
      if (k === "card") await income("Абонамент", r.price, r.id);
      if (k === "movement") {
        const x = get("stock", r.stock);
        x.qty =
          r.type === "Инвентаризация"
            ? r.qty
            : x.qty + (r.type === "Брак" ? -1 : 1) * r.qty;
        check(x.qty >= 0);
        if (r.type === "Доставка") {
          x.price = r.price;
          x.date = r.date;
          await save({
            kind: "expense",
            id: id(),
            date: day(),
            name: x.name,
            type: "Доставки",
            price: price(r.price * r.qty),
          });
        }
        await save(x);
      }
      await save(r);
      await audit(k, r.id);
      return { id: r.id };
    },
    ![
      "admin",
      "profile",
      "track",
      "slots",
      "table",
      "month",
      "lookup",
    ].includes(action),
    action === "slots" || action === "month"
      ? [
          "settings",
          "site",
          "package",
          "extra",
          "holiday",
          "item",
          "category",
          "booking",
          ...(a.byPhone === true ? ["user", "staff", "session"] : []),
        ]
      : action === "profile"
        ? ["user", "staff", "session"]
        : action === "lookup" && sid
          ? ["booking", "user", "staff", "session"]
          : action === "track" || action === "lookup"
            ? ["booking"]
            : undefined,
  );
  // The legacy snapshot gateway returns only an acknowledgement after commit.
  // Read back the database-issued code through the existing private link.
  if (action === "book" && viaGateway() && !a.secret && !a.editId) {
    return dispatch({ action: "track", secret: (result as Row).secret }, sid);
  }
  return result;
}
export async function deliver(batch = 10) {
  if (!env.RESEND_API_KEY || !env.MAIL_FROM || !env.SITE_URL) return;
  const messages = await transact(
    async ({ rows }) =>
      rows
        .filter(
          (r) =>
            r.kind === "mail" &&
            (r.status !== "Заявка за обработка" || env.BOOKING_ALERT_EMAIL),
        )
        .slice(0, batch)
        .map((m) => ({
          m,
          b: rows.find((x) => x.id === m.booking)!,
          brand: rows.find((x) => x.kind === "site")?.name || "Детски център",
        })),
    false,
    ["mail", "booking", "site"],
  );
  for (const { m, b, brand } of messages) {
    if (
      !b ||
      b.status === "Отказана" ||
      b.status === "Приключена" ||
      (m.status === "Напомняне за утре" &&
        (!b.reminder || b.status !== "Потвърдена" || b.date !== tomorrow()))
    ) {
      await transact(async ({ remove }) => remove(m));
      continue;
    }
    const alert = m.status === "Заявка за обработка";
    if (alert && !env.BOOKING_ALERT_EMAIL) continue;
    const result = await new Resend(env.RESEND_API_KEY).emails.send(
      {
        from: env.MAIL_FROM,
        to: alert ? env.BOOKING_ALERT_EMAIL! : b.email,
        ...bookingEmail(b, m.status, personalCode(b), env.SITE_URL, brand),
      },
      { idempotencyKey: m.id },
    );
    if (!result.error) await transact(async ({ remove }) => remove(m));
  }
}

export async function maintenance() {
  await transact(async ({ rows, save, remove }) => {
    for (const r of rows) {
      if (r.kind === "session" && r.until < Date.now()) await remove(r);
      if (
        r.kind === "booking" &&
        r.reminder &&
        !r.reminded &&
        r.status === "Потвърдена" &&
        r.date === tomorrow() &&
        mailEnabled()
      ) {
        await save({ ...r, reminded: true });
        await save({
          kind: "mail",
          id: crypto.randomUUID(),
          booking: r.id,
          status: "Напомняне за утре",
          created: now(),
        });
      }
    }
  });
  await deliver(100);
}
