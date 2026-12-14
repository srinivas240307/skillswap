export const hour = 3600000,
  day = 24 * hour,
  levels = ["Beginner", "Intermediate", "Advanced"];
export const names = [
  "Alex Morgan",
  "Maya Chen",
  "Noah Patel",
  "Zara Khan",
  "Ethan Brooks",
  "Ava Wilson",
  "Leo Garcia",
  "Sofia Roy",
];
const topics = [
  ["UI/UX Design in Figma", "Design", 1, 3, 60, 0],
  ["Python Fundamentals", "Development", 2, 2, 60, 0],
  ["Acoustic Guitar Basics", "Music", 3, 3, 30, 0],
  ["Street Photography", "Photography", 4, 4, 60, 1],
  ["Data Analysis with Excel", "Business", 5, 2, 30, 1],
  ["Live Vocal Techniques", "Music", 7, 5, 60, 2],
  ["Conversational French", "Languages", 3, 2, 30, 0],
  ["Abstract Painting", "Design", 5, 3, 60, 1],
  ["Advanced React Patterns", "Development", 4, 5, 60, 2],
  ["Startup Pitch Practice", "Business", 2, 1, 30, 0],
  ["Music Production", "Music", 1, 4, 60, 1],
  ["English for Interviews", "Languages", 7, 2, 30, 1],
];
const descriptions = {
  0: "Design a mobile screen in Figma and link it to a clickable prototype.",
  1: "Use loops and functions to build a number guessing game in Python.",
  2: "Learn three chords and strum a simple song at a steady tempo.",
  3: "Use light, shadows and framing to capture a street scene.",
  4: "Clean a spreadsheet and use a pivot table to spot sales trends.",
  5: "Practice breath control and mic technique while singing a chorus.",
  6: "Order at a café, ask for directions and practice French pronunciation.",
  7: "Layer shapes and mix a limited palette to create an abstract painting.",
  8: "Refactor a React component using custom hooks and composition.",
  9: "Pitch your idea in 60 seconds and get feedback on your delivery.",
  10: "Layer drums, bass and melody to produce an eight-bar loop.",
  11: "Rehearse common interview questions and refine your answers in English.",
  "portrait-demo":
    "Use window light and simple poses to take natural portraits.",
};
export function description(o) {
  return (
    o.description?.trim() ||
    descriptions[o.id] ||
    `Practice ${o.title} in a one-on-one session with ${names[o.mentor]}.`
  );
}
export const categories = [...new Set(topics.map((t) => t[1]))];
export const uid = () => crypto.randomUUID().slice(0, 13).toUpperCase();
export const overlap = (a, b) =>
  a.time < b.time + b.duration * 60000 && b.time < a.time + a.duration * 60000;
export const balance = (s, u) =>
  10 + s.log.reduce((v, e) => v + (e.u === u ? e.amount : 0), 0);
export const creditMessage = (cost, available) =>
  `Not enough credits. You need ${cost}, you have ${available}.`;
export const deadline = (b) => b.time - 2 * hour;
export const refund = (b, now) =>
  b.cancelledByMentor || now <= deadline(b) ? b.cost : Math.floor(b.cost / 2);
export function refundRecord(s, b) {
  const event = s.log.find((l) => l.id === b.id && l.type === "Refund");
  if (!event) return null;
  return {
    date: event.date,
    amount: event.amount,
    retained: b.cost - event.amount,
    full: b.cancelledByMentor || event.date <= deadline(b),
  };
}
// A member has one schedule, whether teaching or learning.
export function scheduleConflict(s, member, slot) {
  return s.bookings.find(
    (b) =>
      b.status === "Booked" &&
      (b.learner === member || b.mentor === member) &&
      overlap(b, slot),
  );
}
export function slotIssue(s, o, time, now) {
  if (o.cancelled) return "Offer cancelled";
  if (time <= now) return "Past slot";
  if (
    s.bookings.some(
      (b) => b.offer === o.id && b.time === time && b.status !== "Cancelled",
    )
  )
    return "Already booked";
  if (scheduleConflict(s, o.mentor, { time, duration: o.duration }))
    return "Mentor unavailable at this time";
  return "";
}
export const open = (s, o, now) =>
  o.slots.filter((time) => !slotIssue(s, o, time, now)).sort((a, b) => a - b);
export const reviews = (s, o) =>
  s.bookings.filter((b) => b.offer === o.id && b.rating);
export const avg = (rs) =>
  rs.length ? rs.reduce((n, b) => n + b.rating, 0) / rs.length : 0;
export const score = (s, o) => avg(reviews(s, o));
export function audit(s) {
  const held = s.bookings.reduce(
    (n, b) => n + (b.status === "Booked" ? b.cost : 0),
    0,
  );
  const reserve = s.bookings.reduce(
    (n, b) => n + (b.status === "Cancelled" ? b.cost - b.refunded : 0),
    0,
  );
  // Verify the owner, amount and uniqueness of every posting as well as the total.
  const expected = new Map();
  for (const b of s.bookings) {
    if (expected.has(b.id + "Booking")) return { held, reserve, ok: false };
    expected.set(b.id + "Booking", [b.learner, -b.cost, b]);
    if (b.status === "Cancelled")
      expected.set(b.id + "Refund", [b.learner, b.refunded, b]);
    else if (b.status === "Completed")
      expected.set(b.id + "Earning", [b.mentor, b.cost, b]);
    else if (b.status !== "Booked") return { held, reserve, ok: false };
  }
  for (const l of s.log) {
    const key = l.id + l.type,
      posting = expected.get(key);
    if (
      !posting ||
      l.u !== posting[0] ||
      l.amount !== posting[1] ||
      (l.type === "Refund" && refund(posting[2], l.date) !== l.amount) ||
      (l.type === "Earning" && l.date <= posting[2].time)
    )
      return { held, reserve, ok: false };
    expected.delete(key);
  }
  return {
    held,
    reserve,
    ok:
      !expected.size &&
      names.reduce((n, _, u) => n + balance(s, u), held + reserve) ===
        names.length * 10,
  };
}
function check(ok, msg) {
  if (!ok) throw Error(msg);
}
function entry(s, u, b, type, amount, date) {
  s.log.unshift({ u, id: b.id, type, amount, date });
}
function notify(s, u, text) {
  s.alerts.unshift({ u, text, date: Date.now(), read: false });
}
// An existing listing with no current availability. New offers still need a slot.
export function includeClosedExample(s) {
  if (!s.offers.some((o) => o.id === "portrait-demo")) {
    s.offers.push({
      id: "portrait-demo",
      title: "Portrait Photography",
      category: "Photography",
      mentor: 4,
      cost: 3,
      duration: 60,
      level: "Intermediate",
      slots: [],
      image: 3,
    });
  }
  return s;
}
export function seed(now = Date.now()) {
  const s = {
    offers: [],
    bookings: [],
    log: [],
    alerts: [],
    users: names.map(() => ({ saved: [], recent: [], goal: 120, notes: {} })),
    me: 0,
    theme: "Dark",
  };
  const base = Math.ceil(now / 60000) * 60000;
  topics.forEach(([title, category, mentor, cost, duration, l], id) => {
    const slots = [0, 1, 2, 4, 5].map(
      (d) =>
        base + d * day + [5, 5, 1, 3, 4, 8, 9, 10, 11, 12, 13, 14][id] * hour,
    );
    const o = {
      id,
      title,
      category,
      mentor,
      cost,
      duration,
      level: levels[l],
      slots,
      image: id,
    };
    s.offers.push(o);
  });
  const ring = [1, 2, 3, 4, 5, 7],
    history = [];
  for (const [index, mentor] of ring.entries()) {
    let paid = 0;
    const learner = ring[(index + 1) % ring.length];
    for (const o of s.offers.filter((x) => x.mentor === mentor)) {
      const count = [6, 10, 6, 5, 6, 4, 6, 6, 2, 10, 3, 5][o.id];
      for (let j = 0; j < count; j++) {
        history.push({ o, learner, paid, index, rating: j < o.id % 3 ? 4 : 5 });
        paid += o.cost;
      }
    }
  }
  history
    .sort((a, b) => a.paid - b.paid || a.index - b.index)
    .forEach(({ o, learner, rating }, i) => {
      const time = base - (history.length - i + 1) * day;
      const b = { ...session(o, time, learner), status: "Completed", rating };
      s.bookings.push(b);
      entry(s, learner, b, "Booking", -b.cost, time - hour);
      entry(s, o.mentor, b, "Earning", b.cost, time + hour);
    });
  const add = (o, time, learner) => {
    const b = session(o, time, learner);
    s.bookings.push(b);
    entry(s, learner, b, "Booking", -b.cost, now - hour);
  };
  add(s.offers[0], base - 1800000, 2);
  s.offers[11].slots.forEach((time, i) =>
    add(s.offers[11], time, [1, 2, 3, 4, 5][i]),
  );
  s.log.sort((a, b) => b.date - a.date);
  return includeClosedExample(s);
}
function session(o, time, u) {
  return {
    id: uid(),
    offer: o.id,
    title: o.title,
    cost: o.cost,
    mentor: o.mentor,
    duration: o.duration,
    time,
    learner: u,
    status: "Booked",
  };
}
export const pendingForOffer = (s, id) =>
  s.bookings.filter((b) => b.offer === id && b.status === "Booked");
export function remaining(time, now) {
  const seconds = Math.ceil((time - now) / 1000);
  if (seconds <= 0) return "Started";
  const days = Math.floor(seconds / 86400);
  const clock = [
    Math.floor(seconds / 3600) % 24,
    Math.floor(seconds / 60) % 60,
    seconds % 60,
  ]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
  return (days ? days + "d " : "") + clock;
}
export function canComplete(b, user, now) {
  return b.status === "Booked" && b.mentor === user && now > b.time;
}
export function transact(s, u, action, p, now = Date.now()) {
  const b = s.bookings.find((x) => x.id === p.id);
  const o = s.offers.find((x) => x.id === p.offer);
  if (action === "describe") {
    check(
      o && !o.deleted && o.mentor === u,
      "Only the course creator can edit this description.",
    );
    const text = p.description.trim();
    check(
      text.length > 0 && text.length <= 160,
      "Enter a description of up to 160 characters.",
    );
    o.description = text;
    return;
  }
  if (action === "cancelOffer" || action === "deleteCourse") {
    const deleting = action === "deleteCourse";
    check(
      o && o.mentor === u,
      "Only the mentor who created this course can cancel or delete it.",
    );
    check(!o.deleted, "Course already deleted.");
    check(deleting || !o.cancelled, "Offer already cancelled.");
    const pending = pendingForOffer(s, o.id);
    check(
      pending.length === p.ids.length &&
        pending.every((b) => p.ids.includes(b.id)),
      "Bookings changed. Reopen the cancellation to review refunds.",
    );
    o.cancelled = true;
    o.cancelledAt ??= now;
    if (deleting) {
      // Keep the course reference for historical receipts and reviews.
      o.deleted = true;
      o.slots = [];
      for (const user of s.users)
        user.saved = user.saved.filter((id) => id !== o.id);
    }
    for (const booking of pending) {
      booking.status = "Cancelled";
      booking.cancelledByMentor = true;
      booking.refunded = booking.cost;
      entry(s, booking.learner, booking, "Refund", booking.cost, now);
      notify(
        s,
        booking.learner,
        names[u] +
          " cancelled " +
          o.title +
          ". Full refund of " +
          booking.cost +
          " credit" +
          (booking.cost === 1 ? "" : "s") +
          " added to your wallet.",
      );
    }
    return;
  }
  if (action === "book") {
    check(o && o.mentor !== u, "You cannot book your own offer.");
    check(p.time > now, "Choose a future slot.");
    const issue = slotIssue(s, o, p.time, now);
    check(
      o.slots.includes(p.time) && !issue,
      "This slot is no longer available." + (issue ? " " + issue + "." : ""),
    );
    const active = s.bookings.filter(
      (x) => x.learner === u && x.status === "Booked",
    );
    check(
      active.length < 3,
      "Booking limit reached. You can have up to 3 active bookings.",
    );
    const available = balance(s, u);
    check(available >= o.cost, creditMessage(o.cost, available));
    const n = session(o, p.time, u);
    const conflict = scheduleConflict(s, u, n);
    if (conflict) {
      const activity =
        conflict.mentor === u
          ? "your teaching session"
          : "your learning session";
      throw Error(
        "Overlaps with " +
          activity +
          " for " +
          conflict.title +
          " at " +
          new Date(conflict.time).toLocaleString() +
          ". Choose a different slot.",
      );
    }
    s.bookings.unshift(n);
    entry(s, u, n, "Booking", -n.cost, now);
    notify(s, o.mentor, names[u] + " booked " + o.title);
    return n.id;
  }
  if (action === "create" || action === "add") {
    const item = action === "add" ? o : p;
    check(
      item &&
        !item.cancelled &&
        item.mentor === u &&
        item.title.trim() &&
        item.category.trim() &&
        levels.includes(item.level) &&
        [30, 60].includes(item.duration) &&
        Number.isInteger(item.cost) &&
        item.cost >= 1 &&
        item.cost <= 5,
      "Check all offer details.",
    );
    check(
      Array.isArray(p.slots) && p.slots.length,
      "Add at least one time slot.",
    );
    const busy = s.offers
      .filter((x) => !x.cancelled && x.mentor === u)
      .flatMap((x) => x.slots.map((time) => ({ time, duration: x.duration })));
    for (const time of p.slots) {
      check(
        time > now && time <= now + 7 * day,
        "Choose times within the next seven days.",
      );
      const t = { time, duration: item.duration };
      check(
        !busy.some((x) => overlap(x, t)),
        "Your teaching slots overlap. Choose a different time.",
      );
      const conflict = scheduleConflict(s, u, t);
      if (conflict)
        throw Error(
          "This teaching slot overlaps with your " +
            (conflict.learner === u ? "learning" : "teaching") +
            " session for " +
            conflict.title +
            ". Choose a different time.",
        );
      busy.push(t);
    }
    if (action === "add") {
      o.slots.push(...p.slots);
      watch(s, o);
    } else s.offers.unshift({ ...p, id: uid() });
    return;
  }
  check(b, "Booking not found.");
  if (action === "rate") {
    check(
      b.learner === u &&
        b.status === "Completed" &&
        !b.rating &&
        [1, 2, 3, 4, 5].includes(p.rating),
      "Only completed sessions can be rated once.",
    );
    const review = (p.review ?? "").trim();
    check(review.length <= 500, "Keep your review under 501 characters.");
    b.rating = p.rating;
    b.review = review;
    b.reviewedAt = now;
    notify(s, b.mentor, "New rating for " + b.title);
    return;
  }
  check(b.status === "Booked", "Only booked sessions can change.");
  if (action === "cancel") {
    check(b.learner === u, "Only the learner can cancel.");
    check(
      p.amount === refund(b, now),
      "Refund changed. Review the new amount.",
    );
    b.status = "Cancelled";
    b.refunded = p.amount;
    entry(s, u, b, "Refund", p.amount, now);
    notify(s, b.mentor, b.title + " was cancelled");
    notify(
      s,
      u,
      b.title +
        " cancelled. Refund of " +
        p.amount +
        " credit" +
        (p.amount === 1 ? "" : "s") +
        " recorded in your wallet.",
    );
    if (b.time > now)
      watch(
        s,
        s.offers.find((x) => x.id === b.offer),
      );
  } else if (action === "complete") {
    check(
      canComplete(b, u, now),
      "Only the mentor can complete after the start time.",
    );
    b.status = "Completed";
    entry(s, u, b, "Earning", b.cost, now);
    notify(
      s,
      b.learner,
      b.title + " completed. Leave a review in My Sessions.",
    );
  } else throw Error("Unknown operation");
}
function watch(s, o) {
  s.users.forEach((x, u) => {
    if (x.saved.includes(o.id)) notify(s, u, "New availability for " + o.title);
  });
}

// Rank bookable courses for one member without changing marketplace order.
export function recommendations(s, u, now) {
  const history = s.bookings.filter(
    (b) => b.learner === u && b.status !== "Cancelled",
  );
  const active = history.filter((b) => b.status === "Booked");
  if (active.length >= 3) return [];
  const saved = s.users[u].saved;
  const budget = balance(s, u);
  const categories = new Map();
  for (const b of history) {
    const category = s.offers.find((o) => o.id === b.offer)?.category;
    categories.set(category, (categories.get(category) || 0) + 1);
  }
  const result = [];
  for (const o of s.offers) {
    if (
      o.mentor === u ||
      o.cost > budget ||
      active.some((b) => b.offer === o.id)
    )
      continue;
    const time = open(s, o, now).find(
      (time) => !scheduleConflict(s, u, { time, duration: o.duration }),
    );
    if (!time) continue;
    const count = categories.get(o.category) || 0;
    const favorite = saved.includes(o.id);
    const related = s.offers.some(
      (x) => !x.cancelled && x.category === o.category && saved.includes(x.id),
    );
    const rating = score(s, o);
    const reason = favorite
      ? "Saved by you"
      : count
        ? "Based on your " + o.category + " sessions"
        : related
          ? "Similar to your saved skills"
          : rating >= 4.5
            ? "Highly rated in " + o.category
            : "Fits your schedule";
    result.push({
      o,
      time,
      reason,
      rank: (favorite ? 15 : 0) + count * 10 + (related ? 5 : 0) + rating,
    });
  }
  return result.sort((a, b) => b.rank - a.rank || a.time - b.time);
}
