import test from "node:test";
import assert from "node:assert/strict";
import {
  birthdayMonths,
  duplicateIndex,
  otherParties,
} from "../lib/party-report";
import { bookingEmail } from "../lib/mail-template";
test("compare completed birthdays and actual receipts across January", () => {
  const b = {
    id: "a",
    kind: "booking",
    status: "Приключена",
    date: "2026-12-30",
    kids: 7,
  };
  const income = {
    kind: "income",
    id: "a1",
    type: "Рожден ден",
    date: "2027-01-02",
    price: 10.2,
  };
  assert.deepEqual(
    birthdayMonths(
      [
        b,
        { ...b, id: "b", status: "Нова" },
        { ...b, id: "c", date: "2027-01-01", kids: 9 },
        income,
        { ...income, id: "2", price: -2.09 },
        { ...income, id: "3", type: "Игра" },
      ],
      "2027-01-03",
    ),
    [
      { month: "2027-01", count: 1, kids: 9, revenue: 8.11 },
      { month: "2026-12", count: 1, kids: 7, revenue: 0 },
    ],
  );
});
test("duplicate warning normalizes Bulgarian numbers and excludes cancelled and self", () => {
  const a = {
    id: "a",
    kind: "booking",
    date: "2099-02-01",
    status: "Нова",
    phone: "088 123 4567",
  };
  const b = { ...a, id: "b", phone: "+359881234567", status: "Потвърдена" };
  const index = duplicateIndex([
    a,
    b,
    { ...a, id: "c", status: "Отказана" },
    { ...b, id: "d", date: "2099-02-02" },
  ]);
  assert.deepEqual(otherParties(index, a.date, a.phone, a.id), [b]);
});
test("Bulgarian transactional messages keep private links out of staff mail", () => {
  const b = {
    id: "b",
    kind: "booking",
    secret: "private-code",
    date: "2099-04-18",
    time: "10:00",
    duration: 3,
  };
  for (const status of [
    "Нова",
    "Потвърдена",
    "Напомняне за утре",
    "Заявка за обработка",
  ]) {
    const m = bookingEmail(
      b,
      status,
      "DK-0001",
      "https://example.test/Detski/",
      "<test>",
    );
    assert.ok(m.html.includes("&lt;test&gt;") && !m.html.includes("<test>"));
    for (const part of [m.text, m.html]) {
      assert.ok(part.includes("DK-0001") && part.includes("18.04.2099"));
      assert.equal(
        part.includes("/track/#private-code"),
        status !== "Заявка за обработка",
      );
      assert.equal(
        part.includes("/admin/#booking"),
        status === "Заявка за обработка",
      );
    }
  }
});
