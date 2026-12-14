import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/manrope";
import * as I from "lucide-react";
import * as M from "./model";
import Arcade from "./Arcade";
import { Pixel, Dashboard, Level, Steps, Celebrate, Tour } from "./GameUI";
import "./style.css";
import "./game.css";
const { names, levels, hour, day } = M,
  roll = "2601010021",
  key = "skillswap-v1";
const date = (t) =>
  new Date(t).toLocaleDateString("en-GB", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
const clock = (t) =>
  new Date(t).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
const credits = (n) => n + " credit" + (n === 1 ? "" : "s");
const stamp = (t) => date(t) + " · " + clock(t);
const iso = (t) =>
  new Date(t - new Date(t).getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
const liveTime = new Intl.DateTimeFormat(undefined, {
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  timeZoneName: "short",
});
function Timer({ booking, now }) {
  const started = now >= booking.time;
  return (
    <span
      className={
        "timer" + (!started && booking.time - now <= hour ? " soon" : "")
      }
    >
      <I.Timer />
      {started ? (
        "Session started"
      ) : (
        <>
          {booking.time - now <= hour ? "Starting soon · " : "Starts in "}
          <strong role="timer">{M.remaining(booking.time, now)}</strong>
        </>
      )}
    </span>
  );
}
const sum = (a, f) => a.reduce((v, x) => v + f(x), 0);
const nav = [
  ["Marketplace", I.Compass],
  ["My Sessions", I.CalendarDays],
  ["Mentor Desk", I.GraduationCap],
  ["Leaderboard", I.Trophy],
];
const cats = ["All skills", ...M.categories],
  icons = [
    I.LayoutGrid,
    I.PenTool,
    I.CodeXml,
    I.Music2,
    I.Camera,
    I.BriefcaseBusiness,
    I.Languages,
  ];
const initial = {
  cat: cats[0],
  q: "",
  level: "",
  sort: "Featured",
  available: false,
  cheap: false,
  duration: "",
  date: "",
  saved: false,
};
const read = () => {
  const data = JSON.parse(localStorage.getItem(key));
  return data ? M.includeClosedExample(data) : null;
};
function start() {
  if (!read()) localStorage.setItem(key, JSON.stringify(M.seed()));
  return read();
}
function download(file, content, type = "text/plain") {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = file;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function calendar(b) {
  const fmt = (t) =>
    new Date(t).toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  download(
    "session.ics",
    [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//SkillSwap//EN",
      "BEGIN:VEVENT",
      "UID:" + b.id + "@skillswap",
      "DTSTAMP:" + fmt(Date.now()),
      "DTSTART:" + fmt(b.time),
      "DTEND:" + fmt(b.time + b.duration * 60000),
      "SUMMARY:" +
        b.title.replace(/[;,\\]/g, "\\$&") +
        " with " +
        names[b.mentor],
      "END:VEVENT",
      "END:VCALENDAR",
      "",
    ].join("\r\n"),
    "text/calendar",
  );
}
const picture = (i) => window.skillImages?.[i] || "/" + i + ".jpg";
function Avatar({ u }) {
  if (u === 6)
    return (
      <span aria-hidden="true" className="avatar initials">
        LG
      </span>
    );
  return <img className="avatar" src={picture(12 + u)} alt="" />;
}
function Select({ label, value, options, onChange }) {
  return (
    <label>
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((x) => (
          <option key={x} value={x}>
            {x || "Any"}
          </option>
        ))}
      </select>
    </label>
  );
}
function Empty({ children }) {
  return (
    <div className="panel empty">
      <Pixel name="bot" />
      <p>{children}</p>
    </div>
  );
}
function Stats({ items }) {
  return (
    <div className="stats">
      {Object.entries(items).map(([k, v]) => (
        <div key={k}>
          <small>{k}</small>
          <h2>{v}</h2>
        </div>
      ))}
    </div>
  );
}
function Modal({ title, close, children, step }) {
  const ref = useRef();
  useEffect(() => {
    const node = ref.current;
    node.showModal();
    return () => node.close();
  }, []);
  useEffect(() => {
    const dialog = ref.current;
    dialog.scrollTop = 0;
    if (step !== undefined)
      dialog.querySelector("h2")?.focus({ preventScroll: true });
  }, [step]);
  return (
    <dialog
      className={
        title === "Compare skills"
          ? "compare"
          : ["Skill details", "Booking confirmed"].includes(title)
            ? "bookDialog"
            : ""
      }
      ref={ref}
      aria-label={title === "Skill details" && step ? "Review booking" : title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="body">
        <div className="row">
          <h2 tabIndex={-1}>
            {title === "Skill details" && step ? "Review booking" : title}
          </h2>
          <button aria-label="Close" onClick={close}>
            <I.X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
function App() {
  const [s, set] = useState(start),
    [page, P] = useState("Marketplace"),
    [f, F] = useState(initial),
    [modal, D] = useState({}),
    [err, E] = useState(""),
    [toast, T] = useState(""),
    [now, N] = useState(Date.now),
    [compare, C] = useState([]),
    [tab, B] = useState("All"),
    [week, W] = useState(0),
    [dt, H] = useState(""),
    [kind, K] = useState(""),
    [query, Q] = useState("");
  const timer = useRef(),
    search = useRef();
  const u = s.me,
    user = s.users[u],
    money = M.balance(s, u),
    mine = s.bookings.filter((b) => b.learner === u),
    nextBooking = mine
      .filter((b) => b.status === "Booked" && b.time > now)
      .sort((a, b) => a.time - b.time)[0],
    courses = s.offers.filter((o) => o.mentor === u && !o.deleted),
    teaching = s.bookings.filter((b) => b.mentor === u),
    ledger = s.log.filter((x) => x.u === u),
    alerts = s.alerts.filter((a) => a.u === u);
  const offer = (id) => s.offers.find((x) => x.id === id),
    slots = (o) => M.open(s, o, now),
    done = (a) => a.filter((b) => b.status === "Completed"),
    saved = (o) => user.saved.includes(o.id);
  const learned = sum(done(mine), (b) => b.duration),
    taught = sum(done(teaching), (b) => b.duration);
  const xp = learned + taught;
  const upcoming = mine.filter(
    (b) => b.status === "Booked" && b.time > now,
  ).length;
  const open = (type, data = {}) => {
      if (type) T("");
      D({ type, ...data });
      E("");
      N(Date.now());
    },
    close = () => open(null);
  const msg = (t) => {
    T(t);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => T(""), 3200);
  };
  function go(p) {
    close();
    P(p);
    B(p === "Mentor Desk" ? "Booked" : "All");
    H("");
    K("");
    Q("");
    W(0);
    window.scrollTo(0, 0);
    requestAnimationFrame(() => {
      if (!document.querySelector("dialog[open]"))
        document.getElementById("main")?.focus({ preventScroll: true });
    });
  }
  function update(fn, success) {
    try {
      const x = read();
      if (x.me !== u) throw Error("Member changed. Refresh and try again.");
      const result = fn(x, x.users[u]);
      if (!M.audit(x).ok) throw Error("Wallet mismatch. Changes were stopped.");
      localStorage.setItem(key, JSON.stringify(x));
      set(x);
      E("");
      if (success) msg(success);
      return result ?? true;
    } catch (e) {
      E(e.message);
      N(Date.now());
      return false;
    }
  }
  const lightMode =
    s.theme === "Light" ||
    (s.theme === "System" &&
      window.matchMedia("(prefers-color-scheme: light)").matches);
  const themeLabel = lightMode ? "Switch to dark mode" : "Switch to light mode";
  const setTheme = (theme) =>
    update((x) => {
      x.theme = theme;
    });
  const act = (a, p, t) => update((x) => M.transact(x, u, a, p), t);
  useEffect(() => {
    const sync = (e) => {
      if (e.key !== key) return;
      N(Date.now());
      const x = read();
      if (x) {
        set(x);
        close();
        C([]);
        F(initial);
        Q("");
        B("All");
      }
    };
    const keys = (e) => {
      if (
        e.key === "/" &&
        !document.querySelector("dialog") &&
        !["INPUT", "TEXTAREA"].includes(e.target.tagName)
      ) {
        e.preventDefault();
        search.current?.focus();
      }
    };
    const refreshTime = () => N(Date.now());
    const tick = setInterval(refreshTime, 1000);
    document.addEventListener("visibilitychange", refreshTime);
    window.addEventListener("focus", refreshTime);
    window.addEventListener("storage", sync);
    window.addEventListener("keydown", keys);
    const follow = () => {
      const id = location.hash.slice(1),
        linked = read().offers.find((o) => String(o.id) === id);
      if (linked && !linked.deleted) open("Skill details", { id: linked.id });
    };
    follow();
    window.addEventListener("hashchange", follow);
    return () => {
      clearInterval(tick);
      document.removeEventListener("visibilitychange", refreshTime);
      window.removeEventListener("focus", refreshTime);
      window.removeEventListener("hashchange", follow);
      window.removeEventListener("storage", sync);
      window.removeEventListener("keydown", keys);
    };
  }, []);
  const filter = (p) => F({ ...f, ...p });
  const matches = s.offers.filter(
    (o) => o.mentor !== u && slots(o).length && o.cost <= money,
  );
  const picks = M.recommendations(s, u, now);
  const suggested = picks.filter(
    ({ o }) => !modal.cat || modal.cat === cats[0] || o.category === modal.cat,
  );
  function suggestion({ o, time, reason }) {
    return (
      <button
        key={o.id}
        className="suggestion"
        onClick={() => open("Skill details", { id: o.id, time })}
      >
        <img src={picture(o.image)} alt="" />
        <span>
          <strong>{o.title}</strong>
          <small className="green">{reason}</small>
          <small>
            {stamp(time)} · {credits(o.cost)}
          </small>
        </span>
      </button>
    );
  }
  const filtered = s.offers.filter(
    (o) =>
      !o.cancelled &&
      (!f.saved || saved(o)) &&
      (f.cat === cats[0] || f.cat === o.category) &&
      (!f.level || o.level === f.level) &&
      (!f.duration || String(o.duration) === f.duration) &&
      (!f.available || slots(o).length) &&
      (!f.cheap || o.cost <= money) &&
      (!f.date || slots(o).some((t) => iso(t) === f.date)) &&
      (o.title + " " + names[o.mentor])
        .toLowerCase()
        .includes(f.q.trim().toLowerCase()),
  );
  const sorts = {
    Featured: () => 0,
    "Cost ↑": (a, b) => a.cost - b.cost,
    "Cost ↓": (a, b) => b.cost - a.cost,
    "Top rated": (a, b) => M.score(s, b) - M.score(s, a),
    "Next available": (a, b) =>
      (slots(a)[0] || Infinity) - (slots(b)[0] || Infinity),
  };
  filtered.sort(sorts[f.sort]);
  function remember() {
    let q = f.q.trim();
    if (q)
      update((x, v) => {
        v.recent = [q, ...v.recent.filter((z) => z !== q)].slice(0, 5);
      });
  }
  function save(o) {
    update(
      (x, v) => {
        v.saved = saved(o)
          ? v.saved.filter((i) => i !== o.id)
          : [...v.saved, o.id];
      },
      saved(o) ? "Removed from saved" : "Skill saved",
    );
  }
  const details = (o) => open("Skill details", { id: o.id });
  function rating(o) {
    let rs = M.reviews(s, o);
    return (
      <span className="rating">
        <I.Star size={15} fill="currentColor" />
        {rs.length ? M.avg(rs).toFixed(1) : "New"} <small>({rs.length})</small>
      </span>
    );
  }
  function reviewPrompt() {
    const pending = done(mine)
      .filter((b) => !b.rating)
      .sort((a, b) => b.time - a.time);
    if (!pending.length) return null;
    const b = pending[0];
    return (
      <aside className="policy split">
        <div>
          <b>
            <I.MessageSquare />
            How was {b.title}?
          </b>
          <small>
            Completed with {names[b.mentor]} · {date(b.time)}
          </small>
        </div>
        {reviewButton(b)}
      </aside>
    );
  }
  function feedback(b) {
    return (
      <div className="feedback" key={b.id}>
        <div className="split">
          <b>
            <Avatar u={b.learner} />
            {names[b.learner]}
          </b>
          <span className="stars" aria-label={b.rating + " out of 5 stars"}>
            {"★".repeat(b.rating)}
            {"☆".repeat(5 - b.rating)}
          </span>
        </div>
        {b.review && <p>{b.review}</p>}
        <small>{date(b.reviewedAt || b.time)}</small>
      </div>
    );
  }
  function card(o) {
    const n = slots(o).length;
    return (
      <article key={o.id} className="card">
        <button
          className="cover"
          onClick={() => details(o)}
          aria-label={"View " + o.title}
        >
          <img src={picture(o.image)} alt="" />
          <span className={"difficulty " + o.level}>{o.level}</span>
          {picks.slice(0, 3).some((x) => x.o.id === o.id) && (
            <span className="pickBadge">
              <I.Sparkles />
              Recommended
            </span>
          )}
        </button>
        <button
          className={"mark " + (saved(o) ? "on" : "")}
          aria-label={(saved(o) ? "Unsave " : "Save ") + o.title}
          onClick={() => save(o)}
        >
          <I.Bookmark fill={saved(o) ? "currentColor" : "none"} />
        </button>
        <div className="content">
          <div className="row">
            <button
              className="plain person"
              onClick={() => open("Mentor profile", { u: o.mentor })}
            >
              <Avatar u={o.mentor} />
              {names[o.mentor]}
            </button>
            {rating(o)}
          </div>
          <small className="courseCategory">{o.category}</small>
          <h3>
            <button className="plain" onClick={() => details(o)}>
              {o.title}
            </button>
          </h3>
          <p className="skillDescription">{M.description(o)}</p>
          <div className="meta">
            <I.Clock3 />
            {o.duration} min <i /> <I.CalendarDays />
            {n ? n + " open slot" + (n === 1 ? "" : "s") : "No open slots"}
          </div>
          {n > 0 && (
            <small className="nextSlot">
              <I.CalendarClock />
              Next · {stamp(slots(o)[0])}
            </small>
          )}
          <div className="row bottom">
            <b className="gold">
              <I.Coins />
              {o.cost} credit{o.cost > 1 ? "s" : ""}
            </b>
            {!n ? (
              <button disabled className="sold">
                <I.LockKeyhole /> Fully Booked
              </button>
            ) : (
              <button
                className={o.mentor === u ? "" : "primary"}
                onClick={() => details(o)}
              >
                {o.mentor === u ? "Your offer" : "Book now"} <I.ArrowUpRight />
              </button>
            )}
          </div>
        </div>
      </article>
    );
  }
  function market() {
    return (
      <>
        <section className="hero">
          <Arcade />
          <div>
            <button
              className="plain xpInfo"
              onClick={() => open("My progress")}
              aria-label="View XP and achievements"
            >
              <Level xp={xp} />
            </button>
            <h1>
              Welcome back, <em>{names[u].split(" ")[0]}!</em>
            </h1>
            <p>Learn a skill. Share a skill. Earn time credits.</p>
            <div className="heroActions">
              <button
                className="primary"
                onClick={() => open("Recommended courses")}
              >
                <I.Sparkles />
                Find my match <I.ArrowUpRight />
              </button>
              <button
                className="refundLink"
                onClick={() => open("Bookings & refunds")}
              >
                <I.Undo2 />
                Bookings & refunds
              </button>
            </div>
          </div>
        </section>
        <Dashboard
          money={money}
          upcoming={upcoming}
          learned={learned}
          taught={taught}
          navigate={(p, tab) => {
            go(p);
            if (tab) B(tab);
          }}
        />
        {reviewPrompt()}
        {picks.length > 0 && JSON.stringify(f) === JSON.stringify(initial) && (
          <section className="recommendations" aria-label="Recommended courses">
            <div className="row">
              <h2>Recommended courses</h2>
              <button
                className="plain green"
                onClick={() => open("Recommended courses")}
              >
                See all <I.ArrowRight />
              </button>
            </div>
            <div className="picks">{picks.slice(0, 3).map(suggestion)}</div>
          </section>
        )}
        <div className="toolbar">
          <h2>Explore skills</h2>
          <div className="search">
            <I.Search />
            <input
              aria-label="Search skills or mentors"
              ref={search}
              placeholder="Search skills or mentors"
              list="recent"
              value={f.q}
              onChange={(e) => filter({ q: e.target.value })}
              onBlur={remember}
              onKeyDown={(e) => {
                if (e.key === "Enter") e.target.blur();
              }}
            />
            <datalist id="recent">
              {user.recent.map((q) => (
                <option key={q}>{q}</option>
              ))}
            </datalist>
            {f.q ? (
              <button
                className="plain"
                aria-label="Clear search"
                onClick={() => filter({ q: "" })}
              >
                <I.X />
              </button>
            ) : (
              <kbd>/</kbd>
            )}
          </div>
          <button
            className={
              Object.keys(f).some(
                (k) =>
                  !["cat", "saved", "q"].includes(k) && initial[k] !== f[k],
              )
                ? "on"
                : ""
            }
            onClick={() => open("Filters & sorting")}
          >
            <I.SlidersHorizontal />
            Filters
          </button>
          <button
            aria-label="Saved skills"
            aria-pressed={f.saved}
            title="Saved skills"
            className={f.saved ? "on" : ""}
            onClick={() => filter({ saved: !f.saved })}
          >
            <I.Bookmark />
          </button>
        </div>
        <div className="chips">
          {cats.map((cat, i) => {
            let Icon = icons[i];
            return (
              <button
                key={cat}
                aria-pressed={f.cat === cat}
                className={f.cat === cat ? "active" : ""}
                onClick={() => filter({ cat })}
              >
                <Icon />
                {cat}
              </button>
            );
          })}
        </div>
        {JSON.stringify(f) !== JSON.stringify(initial) && (
          <div className="row">
            <p>
              {filtered.length} {f.saved ? "saved " : ""}result(s) · {f.sort}
            </p>
            <button onClick={() => F(initial)}>Clear filters</button>
          </div>
        )}
        <div className="grid">{filtered.map(card)}</div>
        {!filtered.length && (
          <Empty>
            No matching skills. Try clearing filters or saving a skill.
          </Empty>
        )}
        {compare.length > 0 && (
          <button
            className="primary floating"
            onClick={() => open("Compare skills")}
          >
            Compare ({compare.length})
          </button>
        )}
      </>
    );
  }
  function refundHistory() {
    go("Wallet");
    K("Refund");
  }
  function cancelPrompt(b) {
    open("Cancel session", { id: b.id, amount: M.refund(b, Date.now()) });
  }
  function refundQuote(b, showBalance = false) {
    const value = M.refund(b, now),
      full = now <= M.deadline(b);
    return (
      <aside className="policy">
        <b>
          <I.Undo2 />
          {full ? "Full refund" : "Late refund"} · {credits(value)}
        </b>
        <p>
          {full ? (
            <>
              Cancel by {stamp(M.deadline(b))} for all {credits(b.cost)}. After
              that, you get {credits(Math.floor(b.cost / 2))}.
            </>
          ) : (
            <>
              The full refund deadline was {stamp(M.deadline(b))}. You get 50%
              of {credits(b.cost)}, rounded down to {credits(value)}.
            </>
          )}
        </p>
        {showBalance && (
          <div className="split">
            <span>Wallet after cancellation</span>
            <strong>
              {money} → {credits(money + value)}
            </strong>
          </div>
        )}
      </aside>
    );
  }
  function refundSummary(b) {
    const r = M.refundRecord(s, b);
    if (!r) return null;
    const reopened = slots(offer(b.offer)).includes(b.time);
    return (
      <aside className="policy">
        <b>
          <I.CheckCircle2 />
          {r.full ? "Full refund" : "Late refund"} · {credits(r.amount)}{" "}
          returned
        </b>
        <p>
          {stamp(r.date)} · {r.full ? "100% refunded" : "50% rounded down"} ·{" "}
          {credits(r.retained)} retained
        </p>
        <small>
          {offer(b.offer).cancelled
            ? "Offer cancelled by mentor"
            : reopened
              ? "Slot available again"
              : b.time <= now
                ? "Session time has passed"
                : "Slot has been rebooked"}
        </small>
      </aside>
    );
  }
  function refundHub() {
    const active = mine
      .filter((b) => b.status === "Booked")
      .sort((a, b) => a.time - b.time);
    const choices = matches
      .flatMap((o) => slots(o).map((time) => ({ ...o, time })))
      .filter((o) => !M.scheduleConflict(s, u, o))
      .sort(
        (a, b) =>
          Math.abs(a.cost - 3) - Math.abs(b.cost - 3) || a.time - b.time,
      );
    return (
      <>
        <div className="split">
          <b>{names[u]}</b>
          <button className="plain green" onClick={refundHistory}>
            <I.History />
            Refund history
          </button>
        </div>
        <p>
          Cancel a booked session at least 2 hours before it starts for a full
          refund. Later cancellations return 50%, rounded down. Completed and
          cancelled sessions are final.
        </p>
        <h3>Active bookings · {active.length}/3</h3>
        {active.map((b) => (
          <div className="panel" key={b.id}>
            <strong>{b.title}</strong>
            <small>
              {stamp(b.time)} · {credits(b.cost)}
            </small>
            <Timer booking={b} now={now} />
            {refundQuote(b)}
            <button onClick={() => cancelPrompt(b)}>Cancel session</button>
          </div>
        ))}
        {!active.length && (
          <p>
            No active bookings. Select a time below to review the cost before
            booking.
          </p>
        )}
        {active.length < 3 && (
          <>
            <h3>Available sessions</h3>
            {[true, false].map((full) => {
              const o = choices.find((x) => now <= M.deadline(x) === full);
              return o ? (
                <button
                  key={String(full)}
                  className="example"
                  onClick={() =>
                    open("Skill details", { id: o.id, time: o.time })
                  }
                >
                  <span>
                    <b>{o.title}</b>
                    <small>
                      {stamp(o.time)} · {credits(o.cost)}
                    </small>
                    <small className="green">
                      {full ? "Full" : "Late"} refund now ·{" "}
                      {credits(M.refund(o, now))}
                    </small>
                  </span>
                  <I.ChevronRight />
                </button>
              ) : (
                <p key={String(full)}>
                  No eligible slots{" "}
                  {full ? "at least 2 hours away" : "starting within 2 hours"}.
                </p>
              );
            })}
          </>
        )}
        <div className="actions">
          <button onClick={() => go("My Sessions")}>My Sessions</button>
          <button onClick={() => go("Wallet")}>
            Wallet · {credits(money)}
          </button>
        </div>
      </>
    );
  }
  function showEarning(id) {
    go("Wallet");
    K("Earning");
    Q(id);
  }
  function switchMember(member, destination = "Marketplace") {
    if (
      !update((x) => {
        x.me = member;
      })
    )
      return false;
    F(initial);
    C([]);
    go(destination);
    return true;
  }
  function completeButton(b) {
    if (b.status !== "Booked" || b.mentor !== u) return null;
    return (
      <button
        disabled={!M.canComplete(b, u, now)}
        className="primary"
        onClick={() => {
          if (act("complete", b)) {
            if (page === "Mentor Desk") B("Completed");
            open("Session completed", { id: b.id });
          }
        }}
      >
        <I.CircleCheck />
        Mark session as completed
      </button>
    );
  }
  function reviewButton(b) {
    if (b.status !== "Completed" || b.rating || b.learner !== u) return null;
    return (
      <button
        className="primary"
        onClick={() => open("Leave a review", { id: b.id })}
      >
        <I.Star />
        Give review
      </button>
    );
  }
  function mentorShortcut(b) {
    if (b.status !== "Booked" || b.learner !== u) return null;
    return (
      <div className="handoff">
        <small>
          Only {names[b.mentor]} can mark this session completed after it
          starts. You can then give a review.
        </small>
        <button
          className="plain green"
          onClick={() => {
            if (switchMember(b.mentor, "Mentor Desk"))
              open("Receipt", { id: b.id });
          }}
        >
          <I.ArrowLeftRight />
          Switch to {names[b.mentor]} (mentor)
        </button>
      </div>
    );
  }
  function sessionRow(b, mentor = false) {
    const booked = b.status === "Booked",
      ready = M.canComplete(b, u, now);
    return (
      <section className="panel" key={b.id}>
        <div className="row">
          <h3>{b.title}</h3>
          <b className={"status " + b.status}>{b.status}</b>
        </div>
        {booked && (
          <p className="skillDescription">{M.description(offer(b.offer))}</p>
        )}
        <p>
          {names[mentor ? b.learner : b.mentor]} · {stamp(b.time)} –{" "}
          {clock(b.time + b.duration * 60000)} · {credits(b.cost)}
        </p>
        <button className="plain" onClick={() => open("Receipt", { id: b.id })}>
          #{b.id} <I.Receipt />
        </button>
        {b.status === "Completed" && b.rating && feedback(b)}
        {mentor && b.status === "Completed" && (
          <div className="actions">
            <b className="green">+{credits(b.cost)} earned</b>
            <button onClick={() => showEarning(b.id)}>
              <I.Receipt />
              View ledger entry
            </button>
          </div>
        )}
        {b.status === "Cancelled" && refundSummary(b)}
        {!mentor && booked && refundQuote(b)}
        {mentor && b.status === "Cancelled" && (
          <p>Cancelled sessions cannot be completed. No credits earned.</p>
        )}
        {booked && <Timer booking={b} now={now} />}
        {booked && mentor && (
          <small>
            {ready
              ? "Mark completed to receive " + credits(b.cost) + "."
              : "Completion unlocks after the start time."}
          </small>
        )}
        <div className="actions">
          {booked && (
            <button onClick={() => calendar(b)}>
              <I.CalendarPlus />
              Calendar
            </button>
          )}
          {mentor ? (
            completeButton(b)
          ) : (
            <>
              {booked ? (
                <button onClick={() => cancelPrompt(b)}>Cancel session</button>
              ) : offer(b.offer).cancelled ? (
                <button onClick={() => details(offer(b.offer))}>
                  View past offer
                </button>
              ) : (
                <button onClick={() => details(offer(b.offer))}>
                  Book again
                </button>
              )}
              {reviewButton(b)}
              <button onClick={() => open("Private notes", { id: b.id })}>
                <I.NotebookPen />
                Notes
              </button>
            </>
          )}
        </div>
        {mentorShortcut(b)}
      </section>
    );
  }
  function myCourses() {
    return (
      <>
        <div className="split">
          <h2>My courses</h2>
          <button className="primary" onClick={() => open("Create offer")}>
            <I.Plus />
            Create course
          </button>
        </div>
        <p>
          Created by {names[u]} · {courses.length}{" "}
          {courses.length === 1 ? "course" : "courses"}
        </p>
        {!courses.length && (
          <Empty>Your courses will appear here after you publish them.</Empty>
        )}
        {courses.map((o) => (
          <section key={o.id} className="panel course">
            <div className="courseTitle">
              <img src={picture(o.image)} alt="" />
              <div>
                <h3>{o.title}</h3>
                <p className="skillDescription">{M.description(o)}</p>
                <button
                  className="plain green editDescription"
                  onClick={() => open("Edit description", { id: o.id })}
                >
                  <I.Pencil />
                  Edit description
                </button>
                <small>
                  {o.cancelled
                    ? "Cancelled · " + stamp(o.cancelledAt)
                    : slots(o).length
                      ? slots(o).length + " open slots"
                      : "Fully Booked"}{" "}
                  · {M.pendingForOffer(s, o.id).length} booked ·{" "}
                  {credits(
                    sum(
                      done(teaching).filter((b) => b.offer === o.id),
                      (b) => b.cost,
                    ),
                  )}{" "}
                  earned
                </small>
              </div>
            </div>
            {M.pendingForOffer(s, o.id).map((b) => (
              <div key={b.id} className="split courseBooking">
                <span>
                  {names[b.learner]} · {stamp(b.time)}
                  <small>
                    {now > b.time
                      ? "Started · " + credits(b.cost)
                      : "Starts in " + M.remaining(b.time, now)}
                  </small>
                </span>
                {completeButton(b)}
              </div>
            ))}
            <div className="actions">
              <button onClick={() => details(o)}>View course</button>
              {!o.cancelled && (
                <>
                  <button
                    onClick={() => open("Add availability", { id: o.id })}
                  >
                    Add slots
                  </button>
                  <button onClick={() => open("Cancel offer", { id: o.id })}>
                    Cancel offer
                  </button>
                </>
              )}
              <button
                className="danger"
                onClick={() => open("Delete course", { id: o.id })}
              >
                <I.Trash2 />
                Delete course
              </button>
            </div>
          </section>
        ))}
      </>
    );
  }
  function sessions(mentor) {
    const all = mentor ? teaching : mine,
      finished = done(all),
      minutes = sum(finished, (b) => b.duration);
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
    const progress = sum(
      finished.filter((b) => b.time >= +start),
      (b) => b.duration,
    );
    const list = all
      .filter(
        (b) =>
          tab === "All" ||
          (tab === "To review" && b.status === "Completed" && !b.rating) ||
          b.status === tab ||
          (tab === "Calendar" && b.status === "Booked" && iso(b.time) === dt),
      )
      .sort((a, b) =>
        mentor
          ? a.time - b.time
          : tab === "Cancelled"
            ? M.refundRecord(s, b).date - M.refundRecord(s, a).date
            : (b.status === "Booked") - (a.status === "Booked") ||
              (a.status === "Booked" ? a.time - b.time : b.time - a.time),
      );
    return (
      <>
        <div className="row">
          <h2>{page}</h2>
          <button
            className="primary"
            onClick={() => open(mentor ? "Create offer" : "Weekly goal")}
          >
            {mentor ? <I.Plus /> : <I.Target />}
            {mentor ? "Create offer" : "Set goal"}
          </button>
        </div>
        {mentor && (
          <div className="split deskInfo">
            <span>
              Teaching as <strong>{names[u]}</strong> ·{" "}
              {credits(sum(finished, (b) => b.cost))} earned
            </span>
            <button className="plain green" onClick={() => go("Wallet")}>
              <I.Wallet />
              View wallet
            </button>
          </div>
        )}
        <Stats
          items={{
            Booked: all.filter((b) => b.status === "Booked").length,
            Completed: finished.length,
            "Total minutes": minutes,
            "This week":
              progress + (mentor ? " min" : " / " + user.goal + " min"),
          }}
        />
        {!mentor && (
          <div className="actions">
            <button onClick={() => open("Bookings & refunds")}>
              <I.Undo2 />
              Bookings & refunds
            </button>
            <button onClick={refundHistory}>
              <I.History />
              Refund history
            </button>
            {[
              finished.length > 0 && "First lesson",
              minutes >= 60 && "Hour unlocked",
              progress >= user.goal && "Weekly goal reached",
              done(teaching).length >= 5 && "Peer mentor",
            ]
              .filter(Boolean)
              .map((t) => (
                <b className="green badge" key={t}>
                  <I.Award />
                  {t}
                </b>
              ))}
          </div>
        )}
        <div className="chips sessionTabs">
          {[
            "All",
            "Booked",
            "Completed",
            "Cancelled",
            "Calendar",
            ...(!mentor ? ["To review"] : []),
          ].map((t) => (
            <button
              key={t}
              aria-pressed={tab === t}
              className={tab === t ? "active" : ""}
              onClick={() => {
                B(t);
                H(iso(now));
                W(0);
              }}
            >
              {t}
            </button>
          ))}
        </div>
        {tab === "Calendar" && (
          <>
            <div className="row">
              <button
                onClick={() => {
                  W(week - 1);
                  H(iso(+start + (week - 1) * 7 * day));
                }}
              >
                ← Prev
              </button>
              <button
                onClick={() => {
                  W(0);
                  H(iso(now));
                }}
              >
                Today
              </button>
              <button
                onClick={() => {
                  W(week + 1);
                  H(iso(+start + (week + 1) * 7 * day));
                }}
              >
                Next →
              </button>
            </div>
            <div className="chips">
              {Array.from({ length: 7 }, (_, i) => {
                let t = +start + (week * 7 + i) * day;
                return (
                  <button
                    key={t}
                    className={dt === iso(t) ? "active" : ""}
                    onClick={() => H(iso(t))}
                  >
                    {date(t)} (
                    {
                      all.filter(
                        (b) => b.status === "Booked" && iso(b.time) === iso(t),
                      ).length
                    }
                    )
                  </button>
                );
              })}
            </div>
          </>
        )}
        {list.length ? (
          list.map((b) => sessionRow(b, mentor))
        ) : (
          <div className="panel empty">
            <Pixel name="bot" />
            <p>
              {tab === "To review"
                ? "No reviews due. Your next completed session will appear here."
                : mentor && tab === "Booked"
                  ? "No pending bookings. Once a learner books your offer, you can mark it completed after the start time."
                  : "No sessions here yet."}
            </p>
            <button
              onClick={() =>
                mentor ? open("Create offer") : go("Marketplace")
              }
            >
              {mentor ? "Teach a skill" : "Browse skills"}
            </button>
          </div>
        )}
      </>
    );
  }
  function wallet() {
    let total = money;
    const rows = ledger
      .map((l) => {
        const r = { ...l, total, b: s.bookings.find((b) => b.id === l.id) };
        total -= l.amount;
        return r;
      })
      .filter(
        (l) =>
          (!kind || l.type === kind) &&
          (!dt || iso(l.date) === dt) &&
          (l.b.title + " " + l.id).toLowerCase().includes(query.toLowerCase()),
      );
    const amount = (t) =>
      Math.abs(
        sum(
          ledger.filter((l) => l.type === t),
          (l) => l.amount,
        ),
      );
    function csv() {
      const data = [
        ["Date", "Type", "Session", "Booking ID", "Amount", "Balance"],
        ...rows.map((l) => [
          new Date(l.date).toISOString(),
          l.type,
          l.b.title,
          l.id,
          l.amount,
          l.total,
        ]),
      ];
      download(
        "skillswap-ledger.csv",
        data
          .map((row) =>
            row
              .map(
                (v) =>
                  '"' +
                  (typeof v === "string" && /^[\s=+@-]/.test(v) ? "'" : "") +
                  String(v).replaceAll('"', '""') +
                  '"',
              )
              .join(","),
          )
          .join("\r\n"),
        "text/csv",
      );
    }
    return (
      <>
        <div className="row">
          <h2>Credit wallet</h2>
          <button onClick={csv}>
            <I.Download />
            Export CSV
          </button>
        </div>
        <Stats
          items={{
            Balance: money,
            Spent: amount("Booking"),
            Earned: amount("Earning"),
            Refunded: amount("Refund"),
          }}
        />
        <p>
          Starting balance 10 ·{" "}
          {M.audit(s).ok ? "All credits accounted for" : "Check balances"}{" "}
          <button
            className="plain green"
            onClick={() => open("Credit accounting")}
          >
            Details
          </button>
        </p>
        <div className="actions">
          <button
            className={kind === "Refund" ? "on" : ""}
            onClick={refundHistory}
          >
            <I.History />
            Refund history
          </button>
          <button onClick={() => open("Bookings & refunds")}>
            <I.Undo2 />
            Bookings & refunds
          </button>
          {(kind || query || dt) && (
            <button onClick={() => go("Wallet")}>All transactions</button>
          )}
        </div>
        <div className="actions">
          <Select
            label="Transaction"
            value={kind}
            options={["", "Booking", "Earning", "Refund"]}
            onChange={K}
          />
          <label>
            Date
            <input type="date" value={dt} onChange={(e) => H(e.target.value)} />
          </label>
          <label>
            Search
            <input
              value={query}
              placeholder="Skill or booking ID"
              onChange={(e) => Q(e.target.value)}
            />
          </label>
        </div>
        {rows.map((l) => (
          <button
            key={l.id + l.type}
            className="row panel full"
            onClick={() => open("Receipt", { id: l.id })}
          >
            <span>
              {l.type} · {l.b.title}
              <small>
                {stamp(l.date)} · #{l.id}
              </small>
              {l.type === "Refund" && (
                <small className="green">
                  {l.b.cancelledByMentor
                    ? "Full refund · Mentor cancelled"
                    : M.refundRecord(s, l.b).full
                      ? "Full refund"
                      : "Late refund · 50% rounded down"}{" "}
                  · {credits(l.b.cost - l.amount)} retained
                </small>
              )}
            </span>
            <span className="green">
              {l.amount > 0 ? "+" : ""}
              {l.amount}
              <small>Balance {l.total}</small>
            </span>
          </button>
        ))}
        {!rows.length && (
          <Empty>
            {kind === "Refund"
              ? "No matching refunds. Cancelling a booked session records a refund here, even when the amount rounds down to zero."
              : "No transactions to show."}
          </Empty>
        )}
      </>
    );
  }
  function leaders() {
    let prev = -1,
      rank;
    return (
      <>
        <h2>Mentor leaderboard</h2>
        <p>Ranked by completed sessions</p>
        {names
          .map((n, i) => ({
            n,
            i,
            list: done(s.bookings.filter((b) => b.mentor === i)),
          }))
          .sort((a, b) => b.list.length - a.list.length)
          .map(({ n, i, list }, j) => {
            if (prev !== list.length) {
              prev = list.length;
              rank = j + 1;
            }
            return (
              <button
                className="panel full row"
                key={i}
                onClick={() => open("Mentor profile", { u: i })}
              >
                <b>
                  #{rank} <Avatar u={i} />
                  {n}
                </b>
                <span>
                  {list.length} sessions · ★{" "}
                  {M.avg(list.filter((b) => b.rating)).toFixed(1)}
                </span>
              </button>
            );
          })}
      </>
    );
  }
  function create(o) {
    function submit(e) {
      e.preventDefault();
      const a = new FormData(e.target),
        category = a.get("category");
      const slots = a
        .getAll("slot")
        .filter(Boolean)
        .map((t) => new Date(t).getTime());
      const data = o
        ? { offer: o.id, slots }
        : {
            mentor: u,
            title: a.get("title").trim(),
            description: a.get("description").trim(),
            category,
            level: a.get("level"),
            duration: +a.get("duration"),
            cost: +a.get("cost"),
            slots,
            image: s.offers.find((x) => x.category === category).image,
          };
      if (
        act(
          o ? "add" : "create",
          data,
          o ? "Availability updated" : "Offer published",
        )
      ) {
        go("My courses");
      }
    }
    const count = modal.count || 1;
    return (
      <form onSubmit={submit}>
        {o ? (
          <h3>{o.title}</h3>
        ) : (
          <>
            <label>
              Skill title
              <input name="title" required maxLength={65} />
            </label>
            <label>
              Short description (optional)
              <textarea
                name="description"
                maxLength={160}
                placeholder="What will the learner practice or create?"
              />
            </label>
            {Object.entries({
              category: M.categories,
              level: levels,
              duration: [30, 60],
              cost: [1, 2, 3, 4, 5],
            }).map(([k, opts]) => (
              <label key={k}>
                {
                  {
                    category: "Category",
                    level: "Level",
                    duration: "Duration (minutes)",
                    cost: "Credit cost",
                  }[k]
                }
                <select name={k}>
                  {opts.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
            ))}
          </>
        )}
        <p>Local times in the next seven days</p>
        <div className="actions">
          {[1, 5].map((n) => (
            <button
              type="button"
              key={n}
              onClick={(e) => {
                const t = new Date(Date.now() + n * hour);
                e.currentTarget.form.querySelector("input[name=slot]").value =
                  iso(+t) + "T" + t.toTimeString().slice(0, 5);
                E("");
              }}
            >
              First slot in {n}h
            </button>
          ))}
        </div>
        {Array.from({ length: count }, (_, i) => (
          <label key={i}>
            Slot {i + 1}
            <input
              name="slot"
              type="datetime-local"
              required={count > 1}
              defaultValue={modal.template?.[i] || ""}
            />
          </label>
        ))}
        <div className="actions">
          <button
            type="button"
            onClick={() => D({ ...modal, count: count + 1 })}
          >
            + Slot
          </button>
          {count > 1 && (
            <button
              type="button"
              onClick={() => D({ ...modal, count: count - 1 })}
            >
              Remove last
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              const a = Array.from(
                document.querySelectorAll("input[name=slot]"),
              );
              if (!a[0].value) return E("Set the first slot to repeat it.");
              let first = new Date(a[0].value);
              D({
                ...modal,
                count: 3,
                template: [0, 1, 2].map(
                  (i) => iso(+first + i * day) + "T" + a[0].value.slice(11),
                ),
              });
              a.slice(1, 3).forEach(
                (x, i) =>
                  (x.value =
                    iso(+first + (i + 1) * day) + "T" + a[0].value.slice(11)),
              );
            }}
          >
            Repeat for 3 days
          </button>
        </div>
        <button className="primary full">
          {o ? "Add availability" : "Publish offer"}
        </button>
      </form>
    );
  }
  function popup() {
    const { type, id, time } = modal,
      o = offer(id),
      b = s.bookings.find((b) => b.id === id);
    const copy = (t) =>
      navigator.clipboard
        .writeText(t)
        .then(() => msg("Copied"))
        .catch(() => E("Copy unavailable. " + t));
    switch (type) {
      case "My progress":
        return (
          <>
            <div className="policy">
              <b>
                <I.Trophy />
                Level {Math.floor(xp / 100) + 1} · {xp} XP earned
              </b>
              <p>
                Every completed minute of teaching or learning earns 1 XP. Earn{" "}
                {100 - (xp % 100)} more XP to level up. XP doesn’t change your
                wallet balance.
              </p>
            </div>
            <h3>Achievements</h3>
            {[
              ["First lesson", done(mine).length, 1, "lessons completed"],
              ["Hour unlocked", learned, 60, "minutes learned"],
              ["Peer mentor", done(teaching).length, 5, "sessions taught"],
            ].map(([label, value, target, unit]) => (
              <div className="feedback" key={label}>
                <b className={value >= target ? "green" : ""}>
                  {value >= target ? <I.Award /> : <I.LockKeyhole />}
                  {label}
                </b>
                <small>
                  {value} / {target} {unit}
                </small>
              </div>
            ))}
            <button className="primary" onClick={() => go("My Sessions")}>
              My Sessions
            </button>
          </>
        );
      case "Quick tour":
        return <Tour close={close} />;

      case "Delete course":
      case "Cancel offer": {
        const deleting = type === "Delete course";
        const pending = M.pendingForOffer(s, id),
          total = sum(pending, (b) => b.cost);
        return (
          <>
            <h3>{o.title}</h3>
            <p>
              {deleting
                ? "This permanently removes the course from My courses and the marketplace."
                : "This removes the offer from the marketplace but keeps it in My courses."}{" "}
              Completed sessions, earnings and reviews stay in your history.
            </p>
            <div className="policy">
              <b>
                {pending.length} active{" "}
                {pending.length === 1 ? "booking" : "bookings"} ·{" "}
                {credits(total)} to refund
              </b>
              {pending.length > 0 ? (
                <p>
                  All booked sessions will be cancelled, including any already
                  started. Each learner gets a full refund regardless of the
                  start time.
                </p>
              ) : (
                <p>No learners need a refund.</p>
              )}
              {pending.map((b) => (
                <div key={b.id} className="split">
                  <span>
                    {names[b.learner]}
                    <small>{stamp(b.time)}</small>
                  </span>
                  <strong>+{credits(b.cost)}</strong>
                </div>
              ))}
            </div>
            <div className="actions">
              <button onClick={close}>
                {deleting ? "Keep course" : "Keep offer"}
              </button>
              <button
                className="danger"
                onClick={() => {
                  if (
                    act(
                      deleting ? "deleteCourse" : "cancelOffer",
                      { offer: id, ids: pending.map((b) => b.id) },
                      (deleting ? "Course deleted" : "Offer cancelled") +
                        (total ? " · " + credits(total) + " refunded" : ""),
                    )
                  ) {
                    C(compare.filter((x) => x !== id));
                    close();
                  }
                }}
              >
                {deleting ? "Confirm deletion" : "Confirm cancellation"}
              </button>
            </div>
          </>
        );
      }
      case "Bookings & refunds":
        return refundHub();
      case "Member & settings":
        return (
          <>
            <p>Switch demo member · {names[u]}</p>
            <div className="people">
              {names.map((n, i) => (
                <button
                  key={n}
                  className={u === i ? "on" : ""}
                  onClick={() => switchMember(i)}
                >
                  <Avatar u={i} />
                  {n}
                </button>
              ))}
            </div>
            <Select
              label="Appearance"
              value={s.theme}
              options={["Dark", "Light", "System"]}
              onChange={setTheme}
            />
            <div className="actions">
              <button onClick={() => open("Demo guide")}>Demo guide</button>
              <button onClick={() => open("Reset demo")}>Reset demo</button>
            </div>
          </>
        );
      case "Demo guide":
        return (
          <p>
            Start with Alex. Book Figma, then try Python at the same time to see
            the overlap check. Cancel Figma for a full refund. Guitar’s first
            slot gives a late refund of 1 out of 3 credits. Switch to Maya and
            complete Noah’s started Figma session in Mentor Desk. Switch to Noah
            to rate it. These examples use the first hour after reset.
          </p>
        );
      case "Reset demo":
        return (
          <>
            <p>
              Replace all local SkillSwap data with fresh demo members, offers
              and times?
            </p>
            <button
              className="primary"
              onClick={() => {
                if (update((x) => Object.assign(x, M.seed()))) {
                  F(initial);
                  Q("");
                  C([]);
                  go("Marketplace");
                }
              }}
            >
              Reset everything
            </button>
          </>
        );
      case "Notifications":
        return alerts.length ? (
          <>
            <button
              onClick={() =>
                update((x) =>
                  x.alerts.forEach((a) => {
                    if (a.u === u) a.read = true;
                  }),
                )
              }
            >
              Mark all read
            </button>
            {alerts.map((a, i) => (
              <p key={i} className={a.read ? "" : "green"}>
                {a.text}
                <small>{stamp(a.date)}</small>
              </p>
            ))}
          </>
        ) : (
          <p>
            No notifications yet. Bookings and saved skill updates will appear
            here.
          </p>
        );
      case "Recommended courses":
        return (
          <>
            <p>
              For {names[u]} · {credits(money)} available
            </p>
            <p>
              Based on your bookings, saved skills and ratings. Each suggestion
              includes a time that fits your schedule.
            </p>
            <div className="chips">
              {cats.map((c) => (
                <button
                  className={(modal.cat || cats[0]) === c ? "active" : ""}
                  key={c}
                  onClick={() => D({ ...modal, cat: c })}
                >
                  {c}
                </button>
              ))}
            </div>
            <div className="allPicks">{suggested.map(suggestion)}</div>
            {!suggested.length && (
              <p>
                {mine.filter((b) => b.status === "Booked").length >= 3
                  ? "You have three active bookings. Manage them in My Sessions to see more suggestions."
                  : "No other courses fit your schedule and credits here."}
              </p>
            )}
          </>
        );
      case "Compare skills":
        return (
          <div className="comparegrid">
            {compare.map((i) => (
              <div key={i}>
                {card(offer(i))}
                <button
                  onClick={() => {
                    C(compare.filter((x) => x !== i));
                    if (compare.length === 1) close();
                  }}
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        );
      case "Mentor profile":
        return (
          <>
            <h3>
              <Avatar u={modal.u} /> {names[modal.u]}
            </h3>
            <p>
              {done(s.bookings.filter((x) => x.mentor === modal.u)).length}{" "}
              completed sessions
            </p>
            {s.offers
              .filter((x) => !x.cancelled && x.mentor === modal.u)
              .map(card)}
          </>
        );
      case "Filters & sorting":
        return (
          <>
            <Select
              label="Sort by"
              value={f.sort}
              options={Object.keys(sorts)}
              onChange={(sort) => filter({ sort })}
            />
            <Select
              label="Level"
              value={f.level}
              options={["", ...levels]}
              onChange={(level) => filter({ level })}
            />
            <Select
              label="Duration (minutes)"
              value={f.duration}
              options={["", "30", "60"]}
              onChange={(duration) => filter({ duration })}
            />
            <label>
              Available date
              <input
                type="date"
                value={f.date}
                onChange={(e) => filter({ date: e.target.value })}
              />
            </label>
            {["available", "cheap"].map((k) => (
              <label key={k}>
                <input
                  type="checkbox"
                  checked={f[k]}
                  onChange={() => filter({ [k]: !f[k] })}
                />
                {k === "cheap" ? "Affordable only" : "Open slots only"}
              </label>
            ))}
            <div className="actions">
              <button onClick={() => F(initial)}>Reset</button>
              <button className="primary" onClick={close}>
                Show {filtered.length} results
              </button>
            </div>
          </>
        );
      case "Skill details":
        return (
          <>
            {!o.cancelled && slots(o).length > 0 && o.mentor !== u && (
              <Steps step={time ? 1 : 0} />
            )}
            <div className="bookingTitle">
              <img src={picture(o.image)} alt="" />
              <h3>{o.title}</h3>
            </div>
            {!time && <p className="skillDescription">{M.description(o)}</p>}
            <div className="row">
              <button
                className="plain"
                onClick={() => open("Mentor profile", { u: o.mentor })}
              >
                <Avatar u={o.mentor} />
                {names[o.mentor]}
              </button>
              {rating(o)}
            </div>
            <p>
              {o.category} · {o.level} · {o.duration} min · {credits(o.cost)}
            </p>
            {o.cancelled ? (
              <aside className="policy">
                <b>Offer cancelled</b>
                <p>This offer is no longer available for booking.</p>
              </aside>
            ) : (
              <>
                {!time && (
                  <div className="actions">
                    <button onClick={() => save(o)}>
                      {saved(o) ? "Unsave" : "Save"}
                    </button>
                    <button
                      onClick={() => {
                        if (!compare.includes(id) && compare.length >= 3)
                          return E("Compare up to three skills.");
                        C(
                          compare.includes(id)
                            ? compare.filter((x) => x !== id)
                            : [...compare, id],
                        );
                        close();
                      }}
                    >
                      {compare.includes(id) ? "Remove comparison" : "+ Compare"}
                    </button>
                    <button
                      onClick={() =>
                        copy(location.href.split("#")[0] + "#" + id)
                      }
                    >
                      Copy link
                    </button>
                  </div>
                )}
                {!time && o.slots.some((t) => !slots(o).includes(t)) && (
                  <details className="unavailable">
                    <summary>
                      Unavailable times ({o.slots.length - slots(o).length})
                    </summary>
                    {o.slots
                      .filter((t) => !slots(o).includes(t))
                      .sort((a, b) => a - b)
                      .map((t) => (
                        <small key={t}>
                          {stamp(t)} · {M.slotIssue(s, o, t, now)}
                        </small>
                      ))}
                  </details>
                )}
                {!slots(o).length ? (
                  <>
                    <button disabled className="sold full">
                      <I.LockKeyhole />
                      Fully Booked
                    </button>
                    {o.mentor === u ? (
                      <button
                        className="keep"
                        onClick={() => open("Add availability", { id: o.id })}
                      >
                        Add slots
                      </button>
                    ) : (
                      <p>
                        No open slots. Save this skill for availability alerts.
                      </p>
                    )}
                  </>
                ) : o.mentor === u ? (
                  <p>Your offer · You cannot book your own skill.</p>
                ) : (
                  <>
                    {time && (
                      <div className="selection">
                        <div className="split">
                          <b>
                            {stamp(time)} – {clock(time + o.duration * 60000)}
                          </b>
                          <button
                            className="plain green"
                            onClick={() => {
                              D({ ...modal, time: null });
                              E("");
                            }}
                          >
                            Change slot
                          </button>
                        </div>
                        {time <= now ? (
                          <p>This slot is in the past. Choose a future time.</p>
                        ) : (
                          refundQuote({ ...o, time })
                        )}
                      </div>
                    )}
                    {!time && (
                      <>
                        <h3>Choose a slot</h3>
                        <small>
                          {Intl.DateTimeFormat().resolvedOptions().timeZone}
                        </small>
                        <div className="slotGrid">
                          {Array.from(new Set(slots(o).map(date))).map((d) => (
                            <div key={d}>
                              <small>{d}</small>
                              <div className="actions">
                                {slots(o)
                                  .filter((t) => date(t) === d)
                                  .map((t) => (
                                    <button
                                      className={time === t ? "on" : ""}
                                      key={t}
                                      onClick={() => {
                                        D({ ...modal, time: t });
                                        E("");
                                      }}
                                    >
                                      {clock(t)} –{" "}
                                      {clock(t + o.duration * 60000)}
                                    </button>
                                  ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      </>
                    )}
                    {time && (
                      <>
                        <p>
                          {money >= o.cost
                            ? "Balance after booking · " +
                              money +
                              " − " +
                              o.cost +
                              " = " +
                              credits(money - o.cost)
                            : M.creditMessage(o.cost, money)}
                        </p>
                        <button
                          className="primary full"
                          disabled={!time || time <= now}
                          onClick={() => {
                            const result = act("book", { offer: id, time });
                            if (result)
                              open("Booking confirmed", { id: result });
                          }}
                        >
                          Confirm booking · {credits(o.cost)}
                        </button>
                      </>
                    )}
                  </>
                )}
              </>
            )}
            {!time && (
              <details
                className="reviews"
                open={M.reviews(s, o).some((x) => x.review)}
              >
                <summary>Learner reviews ({M.reviews(s, o).length})</summary>
                {M.reviews(s, o)
                  .sort(
                    (a, b) =>
                      (b.reviewedAt || b.time) - (a.reviewedAt || a.time),
                  )
                  .map(feedback)}
                {!M.reviews(s, o).length && <p>No reviews yet.</p>}
              </details>
            )}
          </>
        );
      case "Session completed":
        return (
          <>
            <Celebrate />
            <b className="badge green">
              <I.Award />+{b.duration} XP ·{" "}
              {done(teaching).length === 1
                ? "First lesson taught"
                : done(teaching).length === 5
                  ? "Peer mentor unlocked"
                  : "Teaching progress"}
            </b>
            <h3>{b.title}</h3>
            <p>{names[b.learner]} can now review this session.</p>
            <div className="policy">
              <b>
                <I.Coins />+{credits(b.cost)} earned
              </b>
              <p>
                Wallet balance · {money - b.cost} → {credits(money)}
              </p>
              <small>Booking #{b.id}</small>
            </div>
            <div className="actions">
              <button className="primary" onClick={() => showEarning(b.id)}>
                View ledger entry
              </button>
              <button onClick={close}>Done</button>
              <button
                className="full"
                onClick={() => {
                  if (switchMember(b.learner, "My Sessions")) {
                    B("To review");
                    open("Leave a review", { id });
                  }
                }}
              >
                <I.Star />
                Switch to {names[b.learner]} to give review
              </button>
            </div>
          </>
        );
      case "Booking confirmed":
        return (
          <>
            <Steps step={2} />
            <div className="bookingTitle">
              <img src={picture(offer(b.offer).image)} alt="" />
              <h3>{b.title}</h3>
            </div>
            <p>
              With {names[b.mentor]} · {stamp(b.time)} –{" "}
              {clock(b.time + b.duration * 60000)}
            </p>
            <Timer booking={b} now={now} />
            <div className="split">
              <button onClick={() => copy(id)}>
                #{id} <I.Copy />
              </button>
              <strong>{credits(money)} left</strong>
            </div>
            <p>We deducted {credits(b.cost)} from your wallet.</p>
            {refundQuote(b)}
            <div className="actions">
              <button
                className="primary"
                onClick={() => {
                  go("My Sessions");
                  B("Booked");
                }}
              >
                View sessions
              </button>
              <button onClick={() => cancelPrompt(b)}>Cancel session</button>
            </div>
            {mentorShortcut(b)}
          </>
        );
      case "Receipt":
        return (
          <>
            <h3>{b.title}</h3>
            <p className="skillDescription">{M.description(offer(b.offer))}</p>
            <p>
              {stamp(b.time)} · {b.status}
            </p>
            <p>
              {names[b.learner]} with {names[b.mentor]} · {credits(b.cost)}
            </p>
            <button onClick={() => copy(id)}>
              #{id} <I.Copy />
            </button>
            {ledger
              .filter((l) => l.id === id)
              .map((l) => (
                <p key={l.type}>
                  {l.type} · {l.amount} · {stamp(l.date)}
                </p>
              ))}
            {b.status === "Cancelled" && refundSummary(b)}
            {b.status === "Booked" && <Timer booking={b} now={now} />}
            {b.status === "Booked" && b.learner === u && (
              <>
                {refundQuote(b)}
                <button onClick={() => cancelPrompt(b)}>Cancel session</button>
              </>
            )}
            {mentorShortcut(b)}
            {b.status === "Booked" && b.mentor === u && (
              <div className="policy">
                <b>Mentor · {names[u]}</b>
                <p>
                  {M.canComplete(b, u, now)
                    ? "Complete this session to earn " + credits(b.cost) + "."
                    : "Completion unlocks after the scheduled start."}
                </p>
                {completeButton(b)}
              </div>
            )}
            {reviewButton(b)}
            {b.rating && feedback(b)}
            <p>Balance · {credits(money)}</p>
            <button
              className="primary"
              onClick={() => {
                go(b.learner === u ? "My Sessions" : "Mentor Desk");
                B(b.status);
              }}
            >
              View sessions
            </button>
          </>
        );
      case "Cancel session":
        return (
          <>
            <h3>{b.title}</h3>
            <p>{stamp(b.time)}</p>
            {refundQuote(b, true)}
            <p>Your slot will be released. This cancellation is final.</p>
            {modal.amount !== M.refund(b, now) ? (
              <button className="primary full" onClick={() => cancelPrompt(b)}>
                Refund changed · review new amount
              </button>
            ) : (
              <button
                className="primary full"
                onClick={() => {
                  if (act("cancel", { id, amount: modal.amount })) {
                    go("My Sessions");
                    B("Cancelled");
                    msg(
                      "Session cancelled · " +
                        credits(modal.amount) +
                        " refunded",
                    );
                  }
                }}
              >
                Cancel & refund {credits(modal.amount)}
              </button>
            )}
            <button className="full keep" onClick={close}>
              Keep booking
            </button>
          </>
        );
      case "Leave a review":
        return (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const review = new FormData(e.target).get("text");
              if (act("rate", { id, rating: modal.rating, review })) {
                open("Review posted", { id });
              }
            }}
          >
            <h3>{b.title}</h3>
            <p>
              Reviewing as {names[u]} · Mentor {names[b.mentor]} ·{" "}
              {stamp(b.time)}
            </p>
            <fieldset className="starInput">
              <legend>Your rating</legend>
              <div className="actions">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    aria-label={n + " stars"}
                    aria-pressed={modal.rating === n}
                    onClick={() => D({ ...modal, rating: n })}
                  >
                    <I.Star
                      fill={modal.rating >= n ? "currentColor" : "none"}
                    />
                  </button>
                ))}
              </div>
              {modal.rating ? modal.rating + " / 5" : "Choose 1 to 5 stars"}
            </fieldset>
            <label>
              Public review (optional)
              <textarea
                name="text"
                placeholder="What did you learn? What helped you most?"
                maxLength={500}
              />
            </label>
            <p>
              You can review this session once. Your rating and feedback will
              appear on the offer.
            </p>
            <button className="primary full" disabled={!modal.rating}>
              Post review
            </button>
          </form>
        );
      case "Review posted":
        return (
          <>
            <h3>{b.title}</h3>
            {feedback(b)}
            <div className="split">
              <span>Updated rating</span>
              {rating(offer(b.offer))}
            </div>
            <button
              className="primary full keep"
              onClick={() => details(offer(b.offer))}
            >
              View offer
            </button>
          </>
        );
      case "Private notes":
      case "Weekly goal":
        return (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const text = new FormData(e.target).get("text");
              if (
                update((x, v) => {
                  if (b) v.notes[id] = text;
                  else v.goal = +text;
                }, "Saved")
              )
                close();
            }}
          >
            {b ? (
              <label>
                Your notes
                <textarea
                  name="text"
                  maxLength={500}
                  defaultValue={user.notes[id]}
                />
              </label>
            ) : (
              <label>
                Minutes per week
                <input
                  type="number"
                  min="1"
                  max="10080"
                  required
                  name="text"
                  defaultValue={user.goal}
                />
              </label>
            )}
            <button className="primary">Save</button>
          </form>
        );
      case "Credit accounting":
        return (
          <p>
            Across all members, {M.audit(s).held} credits are held for booked
            sessions and {M.audit(s).reserve} are reserved from late
            cancellations. Mentors earn only on completion. Total including
            wallets is {names.length * 10} credits.
          </p>
        );
      case "Create offer":
        return create();
      case "Edit description":
        return (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (
                act(
                  "describe",
                  {
                    offer: id,
                    description: new FormData(e.currentTarget).get(
                      "description",
                    ),
                  },
                  "Description updated",
                )
              )
                close();
            }}
          >
            <h3>{o.title}</h3>
            <label>
              What will learners practice or create?
              <textarea
                name="description"
                required
                maxLength={160}
                defaultValue={M.description(o)}
              />
            </label>
            <button className="primary">Save description</button>
          </form>
        );
      case "Add availability":
        return create(o);
    }
  }
  return (
    <div className={"app " + s.theme}>
      <a href="#main" className="skip">
        Skip to content
      </a>
      <header>
        <div className="wrap bar">
          <button
            className="plain logo"
            onClick={() => {
              F(initial);
              go("Marketplace");
            }}
          >
            <I.ArrowLeftRight />
            <span>
              SkillSwap<small>Roll No. {roll}</small>
            </span>
          </button>
          <nav>
            {nav.map(([n, Icon]) => (
              <button
                key={n}
                aria-current={page === n ? "page" : undefined}
                className={page === n ? "current" : ""}
                onClick={() => go(n)}
              >
                <Icon />
                {n}
              </button>
            ))}
          </nav>
          <div className="right">
            <button
              className="wallet"
              aria-label="Wallet"
              onClick={() => go("Wallet")}
            >
              <span key={money} className="coinPulse">
                <Pixel name="coin" />
              </span>
              <span className="walletLabel">Wallet ·</span> {money}
            </button>
            <button
              className="themeToggle"
              aria-label={themeLabel}
              title={themeLabel}
              onClick={() => setTheme(lightMode ? "Dark" : "Light")}
            >
              {lightMode ? <I.Moon /> : <I.Sun />}
            </button>
            <button
              className="bell"
              aria-label="Notifications"
              onClick={() => open("Notifications")}
            >
              <I.Bell />
              {alerts.some((a) => !a.read) && <i />}
            </button>
            <button
              className="plain profile"
              aria-label={"Switch member: " + names[u]}
              onClick={() => open("Member & settings")}
            >
              <Avatar u={u} />
              <span className="memberName">
                {names[u].split(" ")[0]}
                <small>Switch member</small>
              </span>
              <I.ChevronDown />
            </button>
          </div>
        </div>
      </header>
      <main
        id="main"
        tabIndex={-1}
        className={"wrap " + (page === "Marketplace" ? "" : "narrow")}
      >
        <div className="quickbar">
          <time className="localClock" dateTime={new Date(now).toISOString()}>
            <I.Clock3 />
            {liveTime.format(now)}
          </time>
          <div className="quickTools">
            <button
              className="plain tourButton"
              onClick={() => open("Quick tour")}
            >
              <I.CirclePlay />
              Quick tour
            </button>
            {page === "My courses" ? (
              <button className="plain green" onClick={() => go("Mentor Desk")}>
                <I.GraduationCap />
                Mentor Desk
              </button>
            ) : (
              <button className="plain green" onClick={() => go("My courses")}>
                <I.LibraryBig />
                My courses
              </button>
            )}
          </div>
        </div>
        {page === "Marketplace" && nextBooking && (
          <button
            className="upNext"
            onClick={() => open("Receipt", { id: nextBooking.id })}
          >
            <span>Up next · {nextBooking.title}</span>
            <Timer booking={nextBooking} now={now} />
          </button>
        )}
        {page === "My courses"
          ? myCourses()
          : page === "Marketplace"
            ? market()
            : page === "Wallet"
              ? wallet()
              : page === "Leaderboard"
                ? leaders()
                : sessions(page === "Mentor Desk")}
      </main>
      {modal.type && (
        <Modal
          key={modal.type + modal.id}
          title={modal.type}
          close={close}
          step={
            modal.type === "Skill details" ? (modal.time ? 1 : 0) : undefined
          }
        >
          {popup()}
          {err && <div role="alert">{err}</div>}
          {toast && <small role="status">{toast}</small>}
        </Modal>
      )}
      {!modal.type && (err || toast) && (
        <button
          className="toast"
          role="status"
          onClick={() => {
            E("");
            T("");
          }}
        >
          {err || toast}
        </button>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")).render(<App />);
