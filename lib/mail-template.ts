import type { Row } from "./model";

const escape = (s: string) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

export function bookingEmail(
  b: Row,
  status: string,
  code: string,
  siteUrl: string,
  brand: string,
) {
  const staff = status === "Заявка за обработка";
  const title = staff
    ? "Заявка за обработка"
    : status === "Напомняне за утре"
      ? "Утре е празникът!"
      : status === "Потвърдена"
        ? "Рожденият ден е потвърден!"
        : "Получихме заявката ви";
  const intro = staff
    ? "Има нова или променена резервация. Проверете данните в панела."
    : status === "Нова"
      ? "Ще се свържем с вас за потвърждение."
      : "Очакваме ви за рождения ден в Кюстендил.";
  const when =
    b.date.split("-").reverse().join(".") +
    " · " +
    b.time +
    " ч. · " +
    b.duration +
    " ч.";
  const url =
    siteUrl.replace(/\/$/, "") +
    (staff ? "/admin/#booking" : "/track/#" + encodeURIComponent(b.secret));
  const cta = staff ? "Отвори панела" : "Виж резервацията";
  const footer = staff
    ? "Служебно известие"
    : "Пазете личния линк за себе си. За проверка на статуса може да използвате кода и телефона от заявката.";
  const subject = title + " · " + code;
  const text = [
    brand + " · Кюстендил",
    title,
    intro,
    when,
    code,
    cta,
    url,
    footer,
  ].join("\n\n");
  const html = `<!doctype html><html lang="bg"><body style="margin:0;background:#f9f5ea;font:16px/1.6 Arial,sans-serif;color:#173f39">
 <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
 <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:540px;background:white;border-radius:22px;overflow:hidden">
 <tr><td style="background:#173f39;color:#fffaf0;padding:24px 26px;font-size:21px;font-weight:bold">${escape(brand)}<br><span style="font-size:12px;letter-spacing:3px;color:#ffda69">КЮСТЕНДИЛ</span></td></tr>
 <tr><td style="padding:26px"><h1 style="font-size:25px;line-height:1.2;margin:0">${escape(title)}</h1><p>${escape(intro)}</p>
 <p style="padding:18px;border-radius:14px;background:#e6f2e7"><b style="font-size:21px">${escape(code)}</b><br>${escape(when)}</p>
 <a href="${escape(url)}" style="background:#ffda69;color:#173f39;border-radius:32px;display:inline-block;text-decoration:none;padding:13px 22px;font-weight:bold">${cta}</a>
 <p style="font-size:14px;color:#4b675f;margin-bottom:0">${escape(footer)}</p></td></tr></table></td></tr></table></body></html>`;
  return { subject, text, html };
}
