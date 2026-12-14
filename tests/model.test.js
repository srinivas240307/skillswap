import test from "node:test";
import assert from "node:assert/strict";
import * as m from "../model.js";
const now = Date.now(),
  { hour } = m;
const fresh = () => m.seed(now);
function book(s, id = 0, i = 0, u = 0) {
  const key = m.transact(
    s,
    u,
    "book",
    { offer: id, time: s.offers[id].slots[i] },
    now,
  );
  return s.bookings.find((b) => b.id === key);
}
function block(s, fn, pattern) {
  const before = structuredClone(s);
  assert.throws(fn, pattern);
  assert.deepEqual(s, before);
}
test("initial and historical wallet integrity", () => {
  const s = fresh();
  assert.ok(s.offers.length >= 12);
  assert.deepEqual(m.open(s, s.offers[11], now), []);
  for (let u = 0; u < m.names.length; u++) {
    let v = 10;
    for (const e of s.log.toReversed().filter((e) => e.u === u)) {
      v += e.amount;
      assert.ok(v >= 0);
    }
    assert.equal(v, m.balance(s, u));
  }
  assert.ok(m.audit(s).ok);
});
test("unique booking and immediate debit, no mentor payment", () => {
  const s = fresh(),
    before = m.balance(s, 1),
    b = book(s);
  assert.equal(m.balance(s, 0), 7);
  assert.equal(m.balance(s, 1), before);
  assert.equal(s.log[0].id, b.id);
  assert.equal(s.log[0].amount, -3);
  assert.notEqual(b.id, book(s, 0, 1).id);
});
test("insufficient credits", () => {
  const s = fresh();
  book(s);
  book(s, 2);
  assert.equal(m.balance(s, 0), 4);
  block(s, () => book(s, 8), /Not enough credits/);
});
test("self booking", () => {
  const s = fresh();
  block(s, () => book(s, 0, 0, 1), /own/);
});
test("taken, past and invalid slots", () => {
  const s = fresh();
  book(s);
  block(s, () => book(s, 0, 0, 6), /available/);
  block(
    s,
    () => m.transact(s, 0, "book", { offer: 1, time: now - 1 }, now),
    /future/,
  );
  block(
    s,
    () => m.transact(s, 0, "book", { offer: 1, time: now + 1 }, now),
    /available/,
  );
});
test("active limit", () => {
  const s = fresh();
  book(s);
  book(s, 1, 1);
  book(s, 2);
  block(s, () => book(s, 9), /Booking limit reached/);
});
test("overlap and adjacency", () => {
  const s = fresh();
  book(s);
  block(s, () => book(s, 1), /Overlap/);
  book(s, 4);
});
for (const [hours, cost, amount] of [
  [5, 3, 3],
  [2, 3, 3],
  [2 - 1 / hour, 3, 1],
  [1, 3, 1],
  [1, 1, 0],
]) {
  test("refund " + hours + "h cost " + cost, () => {
    const s = fresh(),
      b = book(s, cost === 1 ? 9 : 0),
      t = b.time - hours * hour;
    m.transact(s, 0, "cancel", { id: b.id, amount }, t);
    assert.equal(m.balance(s, 0), 10 - cost + amount);
    assert.equal(s.log[0].amount, amount);
    assert.equal(m.audit(s).reserve, cost - amount);
    assert.ok(m.audit(s).ok);
    block(
      s,
      () => m.transact(s, 0, "cancel", { id: b.id, amount }, t),
      /booked/,
    );
    block(
      s,
      () => m.transact(s, b.mentor, "complete", b, b.time + 1),
      /booked/,
    );
    assert.notEqual(m.transact(s, 0, "book", b, t), b.id);
  });
}
test("completion timing, wrong member, duplicate action, cancel after completion", () => {
  const s = fresh(),
    b = book(s),
    before = m.balance(s, 1);
  for (const t of [now, b.time])
    block(s, () => m.transact(s, 1, "complete", b, t), /after/);
  block(s, () => m.transact(s, 2, "complete", b, b.time + 1), /mentor/);
  block(s, () => m.transact(s, 2, "cancel", b, now), /learner/);
  m.transact(s, 1, "complete", b, b.time + 1);
  assert.equal(m.balance(s, 1), before + 3);
  assert.ok(m.audit(s).ok);
  block(s, () => m.transact(s, 1, "complete", b, b.time + 2), /booked/);
  block(s, () => m.transact(s, 0, "cancel", b, b.time + 2), /booked/);
});
test("single rating and recomputed average", () => {
  const s = fresh(),
    b = book(s),
    o = s.offers[0],
    before = m.score(s, o);
  const rate = () => m.transact(s, 0, "rate", { id: b.id, rating: 1 });
  block(s, rate, /completed/);
  m.transact(s, 1, "complete", b, b.time + 1);
  rate();
  assert.ok(m.score(s, o) < before);
  block(s, rate, /completed/);
});
test("invalid creation, overlap, persistence", () => {
  const s = fresh(),
    p = { ...s.offers[0], mentor: 0, slots: [] };
  block(s, () => m.transact(s, 0, "create", p, now), /slot/);
  p.slots = [now + hour];
  m.transact(s, 0, "create", p, now);
  block(s, () => m.transact(s, 0, "create", p, now), /overlap/);
  assert.deepEqual(JSON.parse(JSON.stringify(s)), s);
});

test("stale cancellation quote never changes the balance or releases a slot", () => {
  const s = fresh(),
    b = book(s),
    t = m.deadline(b);
  assert.equal(m.refund(b, t), 3);
  block(
    s,
    () => m.transact(s, 0, "cancel", { id: b.id, amount: 3 }, t + 1),
    /Refund changed/,
  );
  assert.equal(m.balance(s, 0), 7);
  assert.ok(!m.open(s, s.offers[0], t + 1).includes(b.time));
});
test("every price, both refund windows, records survive reload and slot can go to another learner", () => {
  for (const id of [9, 1, 0, 3, 8])
    for (const full of [true, false]) {
      const s = fresh(),
        b = book(s, id),
        t = m.deadline(b) + (full ? 0 : 1),
        amount = full ? b.cost : Math.floor(b.cost / 2),
        before = m.balance(s, b.mentor);
      m.transact(s, 0, "cancel", { id: b.id, amount }, t);
      const next = JSON.parse(JSON.stringify(s));
      assert.deepEqual(m.refundRecord(next, b), {
        date: t,
        full,
        amount,
        retained: b.cost - amount,
      });
      assert.equal(m.balance(next, 0), 10 - b.cost + amount);
      assert.equal(m.balance(next, b.mentor), before);
      assert.ok(m.open(next, s.offers[id], t).includes(b.time));
      assert.notEqual(m.transact(next, 6, "book", b, t), b.id);
      assert.equal(m.balance(next, 6), 10 - b.cost);
      assert.ok(m.audit(next).ok);
    }
});
test("reconciliation rejects wrong recipients even when the total is unchanged", () => {
  const s = fresh(),
    b = book(s);
  m.transact(s, 0, "cancel", { id: b.id, amount: 3 }, now);
  s.log[0].u = 6;
  assert.equal(m.audit(s).ok, false);
});
test("cancelling an already started Booked session cannot reopen past times", () => {
  const s = fresh(),
    b = book(s);
  m.transact(s, 0, "cancel", { id: b.id, amount: 1 }, b.time + 10);
  assert.ok(!m.open(s, s.offers[0], b.time + 10).includes(b.time));
  assert.ok(m.audit(s).ok);
});

test("mentor publishes one slot, completes once, learner reviews once", () => {
  const s = fresh(),
    time = now + hour;
  const offer = {
    ...s.offers[0],
    title: "Design lab",
    mentor: 0,
    slots: [time],
  };
  m.transact(s, 0, "create", offer, now);
  const o = s.offers[0],
    id = m.transact(s, 6, "book", { offer: o.id, time }, now);
  assert.deepEqual(m.open(s, o, now), []);
  assert.equal(m.balance(s, 6), 7);
  assert.equal(m.balance(s, 0), 10);
  const post = { id, rating: 4, review: "Great lesson!" };
  block(s, () => m.transact(s, 6, "rate", post, now), /completed/);
  m.transact(s, 0, "complete", { id }, time + 1);
  assert.equal(m.balance(s, 0), 13);
  block(s, () => m.transact(s, 0, "complete", { id }, time + 2), /booked/);
  block(s, () => m.transact(s, 1, "rate", post, time + 2), /completed/);
  m.transact(s, 6, "rate", post, time + 2);
  block(s, () => m.transact(s, 6, "rate", post, time + 3), /completed/);
  assert.equal(m.reviews(s, o)[0].review, post.review);
  assert.equal(m.score(s, o), 4);
  assert.ok(m.audit(s).ok);
});
test("empty offer blocks fabricated times and an added slot unlocks booking", () => {
  const s = fresh(),
    o = s.offers.find((x) => x.id === "portrait-demo"),
    time = now + hour;
  assert.deepEqual(m.open(s, o, now), []);
  block(
    s,
    () => m.transact(s, 0, "book", { offer: o.id, time }, now),
    /available/,
  );
  m.transact(s, o.mentor, "add", { offer: o.id, slots: [time] }, now);
  assert.deepEqual(m.open(s, o, now), [time]);
});

test("only owner can withdraw an offer, refund all open bookings once and keep history", () => {
  const s = fresh(),
    o = s.offers[2],
    a = book(s, 2),
    b = book(s, 2, 1, 6);
  const p = { offer: o.id, ids: [a.id, b.id] },
    rating = m.score(s, o),
    wallet = m.balance(s, o.mentor);
  block(s, () => m.transact(s, 0, "cancelOffer", p, now), /Only the mentor/);
  block(
    s,
    () => m.transact(s, o.mentor, "cancelOffer", { ...p, ids: [] }, now),
    /Bookings changed/,
  );
  m.transact(s, o.mentor, "cancelOffer", p, now);
  assert.equal(m.balance(s, 0), 10);
  assert.equal(m.balance(s, 6), 10);
  assert.equal(m.balance(s, o.mentor), wallet);
  assert.equal(m.score(s, o), rating);
  assert.ok(m.audit(s).ok);
  assert.ok(m.refundRecord(s, a).full);
  assert.equal(m.open(s, o, now).length, 0);
  block(
    s,
    () => m.transact(s, o.mentor, "cancelOffer", p, now),
    /already cancelled/,
  );
  block(s, () => book(s, 2), /available/);
  block(s, () => m.transact(s, o.mentor, "complete", a, a.time + 1), /booked/);
  block(
    s,
    () =>
      m.transact(s, o.mentor, "add", { offer: o.id, slots: [now + hour] }, now),
    /details/,
  );
});

test("timer uses the booked instant, including day boundaries and last second", () => {
  assert.equal(m.remaining(now + 86401000, now), "1d 00:00:01");
  assert.equal(m.remaining(now + 3661000, now), "01:01:01");
  assert.equal(m.remaining(now + 1, now), "00:00:01");
  assert.equal(m.remaining(now, now), "Started");
  assert.equal(m.remaining(now - 1000, now), "Started");
});
test("deleting a course requires ownership, refunds once, preserves reviews and prevents rebooking", () => {
  const s = fresh(),
    o = s.offers[2],
    b = book(s, 2),
    count = m.reviews(s, o).length;
  const p = { offer: o.id, ids: [b.id] };
  block(s, () => m.transact(s, 0, "deleteCourse", p, now), /mentor/);
  m.transact(s, o.mentor, "deleteCourse", p, now);
  assert.equal(m.balance(s, 0), 10);
  assert.ok(o.deleted);
  assert.equal(m.reviews(s, o).length, count);
  assert.ok(m.audit(s).ok);
  block(
    s,
    () => m.transact(s, o.mentor, "deleteCourse", p, now),
    /already deleted/,
  );
  block(s, () => m.transact(s, 0, "book", b, now), /available/);
});
test("owner can delete a previously cancelled course without refunding twice", () => {
  const s = fresh(),
    o = s.offers[0];
  const p = { offer: o.id, ids: m.pendingForOffer(s, o.id).map((b) => b.id) };
  m.transact(s, o.mentor, "cancelOffer", p, now);
  const ledger = structuredClone(s.log);
  m.transact(s, o.mentor, "deleteCourse", { offer: o.id, ids: [] }, now);
  assert.deepEqual(s.log, ledger);
  assert.ok(o.deleted);
});
test("recommendations follow booking history, budget, ownership and saved skills", () => {
  const s = fresh();
  book(s, 0);
  let picks = m.recommendations(s, 0, now);
  assert.equal(picks[0].o.category, "Design");
  assert.ok(
    picks.every(({ o }) => o.id !== 0 && o.cost <= 7 && o.slots.length),
  );
  assert.equal(picks.find(({ o }) => o.id === 1).time, s.offers[1].slots[1]);
  assert.ok(m.recommendations(s, 1, now).every(({ o }) => o.mentor !== 1));
  s.users[0].saved.push(2);
  assert.equal(m.recommendations(s, 0, now)[0].o.id, 2);
  book(s, 2);
  assert.ok(m.recommendations(s, 0, now).every(({ o }) => o.cost <= 4));
  book(s, 9);
  assert.deepEqual(m.recommendations(s, 0, now), []);
});

test("Alex books Maya for Figma; Maya cannot learn Python at the same time", () => {
  const s = fresh(),
    figma = book(s),
    maya = figma.mentor;
  block(s, () => book(s, 1, 0, maya), /teaching session for UI.*Figma/);
  assert.equal(
    m.recommendations(s, maya, now).find((x) => x.o.id === 1).time,
    s.offers[1].slots[1],
  );
  m.transact(s, 0, "cancel", { id: figma.id, amount: 3 }, now);
  assert.equal(book(s, 1, 0, maya).time, figma.time);
  assert.ok(m.audit(s).ok);
});
test("Maya books Python first; her overlapping Figma availability returns only after cancellation", () => {
  const s = fresh(),
    b = book(s, 1, 0, 1),
    o = s.offers[0];
  assert.ok(!m.open(s, o, now).includes(b.time));
  block(s, () => book(s, 0), /Mentor unavailable/);
  assert.ok(
    !m
      .recommendations(s, 0, now)
      .some((x) => x.o.id === 0 && x.time === b.time),
  );
  m.transact(s, 1, "cancel", { id: b.id, amount: 2 }, now);
  assert.ok(m.open(s, o, now).includes(b.time));
  assert.equal(book(s).time, b.time);
});
test("partial teaching conflicts block offer creation and adding slots, adjacent times work", () => {
  const s = fresh(),
    b = book(s, 0),
    time = b.time + hour / 2;
  const offer = { ...s.offers[0], mentor: 0, duration: 30, slots: [time] };
  block(s, () => m.transact(s, 0, "create", offer, now), /learning session/);
  m.transact(s, 0, "create", { ...offer, slots: [b.time - hour / 2] }, now);
  const id = s.offers[0].id;
  block(
    s,
    () =>
      m.transact(
        s,
        0,
        "add",
        { offer: id, slots: [b.time + 2 * hour, time] },
        now,
      ),
    /learning session/,
  );
  m.transact(s, 0, "add", { offer: id, slots: [b.time + hour] }, now);
  assert.equal(m.open(s, s.offers[0], now).length, 2);
});
test("partial teaching overlap is blocked but adjacent learning is allowed", () => {
  const s = fresh(),
    b = book(s),
    o = s.offers[1];
  o.slots = [b.time - hour / 2, b.time + hour / 2, b.time + hour];
  block(s, () => book(s, 1, 0, 1), /teaching session/);
  block(s, () => book(s, 1, 1, 1), /teaching session/);
  assert.equal(book(s, 1, 2, 1).time, b.time + hour);
});
