import test from "node:test";
import assert from "node:assert/strict";
import * as m from "../model.js";
const now = Date.now();
const fresh = () => m.seed(now);
function reconcile(s) {
  assert.ok(m.audit(s).ok);
  for (const u of m.names.keys()) {
    let expected = 10;
    for (const b of s.bookings) {
      if (b.learner === u) expected += (b.refunded ?? 0) - b.cost;
      if (b.mentor === u && b.status === "Completed") expected += b.cost;
    }
    assert.equal(m.balance(s, u), expected);
    assert.ok(expected >= 0);
  }
}
function run(s, u, action, p, t = now) {
  try {
    return m.transact(s, u, action, p, t);
  } finally {
    reconcile(s);
  }
}
function reject(s, fn, error) {
  const old = structuredClone(s);
  assert.throws(fn, error);
  assert.deepEqual(s, old);
}
function book(s, id, u = 0, i = 0) {
  const time = s.offers.find((o) => o.id === id).slots[i];
  const key = run(s, u, "book", { offer: id, time });
  return s.bookings.find((b) => b.id === key);
}
test("01. 10 minus 3 is 7 and a debit is recorded", () => {
  const s = fresh();
  assert.equal(m.balance(s, 0), 10);
  const b = book(s, 0);
  assert.equal(m.balance(s, 0), 7);
  assert.deepEqual(s.log[0], {
    id: b.id,
    type: "Booking",
    u: 0,
    amount: -3,
    date: now,
  });
});
test("02. A 5-credit booking with only 1 credit", () => {
  const s = fresh();
  book(s, 3);
  book(s, 5);
  assert.equal(m.balance(s, 0), 1);
  reject(s, () => book(s, 8), {
    message: "Not enough credits. You need 5, you have 1.",
  });
});
test("03. Own offer", () => {
  const s = fresh();
  reject(s, () => book(s, 0, 1), /own offer/);
});
test("04. Taken slot", () => {
  const s = fresh();
  book(s, 0);
  reject(s, () => book(s, 0, 6), /Already booked/);
});
test("05. Fourth booking blocked even when affordable", () => {
  const s = fresh();
  book(s, 0);
  book(s, 2);
  book(s, 4);
  reject(s, () => book(s, 9), /Booking limit reached/);
});
test("06. Overlap", () => {
  const s = fresh();
  book(s, 0);
  reject(s, () => book(s, 1), /Overlaps/);
});
test("07. Cancel five hours early and rebook as another member", () => {
  const s = fresh(),
    b = book(s, 0);
  run(s, 0, "cancel", { id: b.id, amount: 3 }, b.time - 5 * m.hour);
  assert.equal(m.balance(s, 0), 10);
  assert.ok(m.open(s, s.offers[0], now).includes(b.time));
  assert.notEqual(run(s, 6, "book", b, b.time - 5 * m.hour + 1), b.id);
});
test("08. Late 3-credit cancellation refunds 1", () => {
  const s = fresh(),
    b = book(s, 2);
  run(s, 0, "cancel", { id: b.id, amount: 1 }, b.time - m.hour);
  assert.equal(m.balance(s, 0), 8);
  assert.equal(s.log[0].amount, 1);
});
test("09. Completed sessions cannot be cancelled", () => {
  const s = fresh(),
    b = book(s, 3);
  run(s, b.mentor, "complete", b, b.time + 1);
  reject(
    s,
    () => run(s, 0, "cancel", { id: b.id, amount: 2 }, b.time + 2),
    /booked/,
  );
});
test("10. Only a started, booked session pays the mentor exactly 4", () => {
  const s = fresh(),
    before = m.balance(s, 4),
    b = book(s, 3);
  assert.equal(m.balance(s, 4), before);
  reject(s, () => run(s, 4, "complete", b), /after/);
  run(s, 0, "cancel", { id: b.id, amount: 4 });
  const next = book(s, 3);
  reject(s, () => run(s, 4, "complete", b, b.time + 1), /booked/);
  assert.equal(m.balance(s, 4), before);
  run(s, 4, "complete", next, next.time + 2);
  assert.equal(m.balance(s, 4), before + 4);
  assert.deepEqual(s.log[0], {
    id: next.id,
    u: 4,
    type: "Earning",
    amount: 4,
    date: next.time + 2,
  });
});
test("11. Rating updates the average exactly once", () => {
  const s = fresh(),
    b = book(s, 0),
    before = m.score(s, s.offers[0]);
  run(s, 1, "complete", b, b.time + 1);
  const rate = () => run(s, 0, "rate", { id: b.id, rating: 1 }, b.time + 2);
  rate();
  assert.ok(m.score(s, s.offers[0]) < before);
  reject(s, rate, /once/);
});
test("12. Empty slot list rejected", () => {
  const s = fresh();
  reject(
    s,
    () => run(s, 0, "create", { ...s.offers[0], mentor: 0, slots: [] }),
    { message: "Add at least one time slot." },
  );
});
// Scenario 13 runs in Chrome using an actual page reload in tests/browser.mjs.
test("14. Reconcile each wallet after every booking, cancellation, completion and review", () => {
  const s = fresh();
  reconcile(s);
  const a = book(s, 2),
    b = book(s, 3),
    c = book(s, 0);
  run(s, 0, "cancel", { id: a.id, amount: 1 });
  run(s, 0, "cancel", { id: c.id, amount: 3 });
  run(s, 4, "complete", b, b.time + 1);
  run(s, 0, "rate", { id: b.id, rating: 4 }, b.time + 2);
});
