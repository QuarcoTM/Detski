// Shared by the browser, Next.js and the Supabase Edge Function.
type Contact = {
  name?: unknown;
  email?: unknown;
  phone?: unknown;
  note?: unknown;
};
type Invitation = { name?: unknown; age?: unknown };
export type ContactField = keyof Contact;
export type InvitationField = keyof Invitation;
type Issues<K extends string> = Partial<Record<K, string>>;

const trimmed = (value: unknown) =>
  typeof value === "string" ? value.trim() : "";

export function phoneKey(phone: string) {
  return phone
    .trim()
    .replace(/[ ()-]/g, "")
    .replace(/^00/, "+")
    .replace(/^\+?359/, "0");
}

export function phoneIssue(phone: string) {
  if (!phone) return "Въведете телефон за връзка.";
  if (phone.length > 32 || !/^\+?(?:\d|[ -]|\(\d+\))+$/.test(phone))
    return "Използвайте цифри, интервали, тирета и скоби. Знакът + е допустим само в началото.";
  const compact = phoneKey(phone);
  // Check format, not whether a number exists. Keep international callers.
  if (compact.startsWith("+") && !compact.startsWith("+359")) {
    if (!/^\+[1-9]\d{6,14}$/.test(compact))
      return "Въведете международния телефон с +, код на държавата и от 7 до 15 цифри общо.";
    return;
  }
  const national = compact;
  if (/^0(?:8[7-9]|98|99)/.test(national)) {
    if (national.length !== 10)
      return "Българският мобилен номер трябва да е от 10 цифри с началната 0 или от 9 цифри след +359.";
    return;
  }
  if (!/^0[2-9]\d{7,8}$/.test(national))
    return "Въведете български номер с начална 0 и код на града или оператора. За чужд номер добавете + и кода на държавата.";
}

export function contactErrors(data: Contact, byPhone: boolean) {
  const issues: Issues<ContactField> = {};
  const name = trimmed(data.name);
  const email = trimmed(data.email);
  if (!name) issues.name = "Въведете име на възрастен за връзка.";
  else if (name.length > 200 || !/^[\p{L}][\p{L}\p{M}’'. -]*$/u.test(name))
    issues.name = "Въведете име с букви, до 200 знака.";
  if (
    !email &&
    (!byPhone || (data.email != null && typeof data.email !== "string"))
  )
    issues.email = "Въведете имейл за връзка.";
  else if (email && /[^ -~]/.test(email))
    issues.email = "Изпишете имейла на латиница, например ime@abv.bg.";
  else if (
    email &&
    (email.length > 254 ||
      !/^(?:[a-z0-9_'+-]+\.)*[a-z0-9_'+-]*[a-z0-9_+-]@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i.test(
        email,
      ))
  )
    issues.email = "Въведете пълен имейл адрес, например ime@abv.bg.";
  const phone = phoneIssue(trimmed(data.phone));
  if (phone) issues.phone = phone;
  if (
    data.note != null &&
    (typeof data.note !== "string" || data.note.length > 500)
  )
    issues.note = "Съкратете бележката до 500 знака.";
  return issues;
}

export function invitationErrors(invite?: Invitation) {
  const issues: Issues<InvitationField> = {};
  if (!invite) return issues;
  const name = trimmed(invite.name);
  if (!name || name.length > 28 || !/^[\p{L}][\p{L}\p{M}’' -]*$/u.test(name))
    issues.name = "Въведете малко име или прякор с букви, до 28 знака.";
  if (
    (typeof invite.age !== "string" && typeof invite.age !== "number") ||
    !/^(?:[1-9]|1[0-8])$/.test(String(invite.age))
  )
    issues.age = "Въведете навършваната възраст като цяло число от 1 до 18.";
  return issues;
}

// A bare six-digit input is a legacy code. The explicit DK prefix always
// selects the new series, including after DK-99999.
export function bookingLookupCode(value: unknown) {
  if (typeof value !== "string") return "";
  const compact = value.replace(/\s/g, "").toUpperCase();
  if (/^\d{6}$/.test(compact)) return compact;
  const digits = /^(?:DK-?)?(\d{1,19})$/.exec(compact)?.[1]?.replace(/^0+/, "");
  return digits ? "DK-" + digits.padStart(4, "0") : "";
}
