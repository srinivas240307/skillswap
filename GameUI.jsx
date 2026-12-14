import React, { useState } from "react";
import * as I from "lucide-react";
const sprites = {
  coin: [
    "   oooo   ",
    "  oyyyyo  ",
    " oywwyyyo ",
    "oywyooyyyo",
    "oyyyoyyyyo",
    "oyyyoyyyyo",
    "oyyyooyyyo",
    " oyyyyyyo ",
    "  oyyyyo  ",
    "   oooo   ",
  ],
  calendar: [
    "  b    b  ",
    " bbb  bbb ",
    "bbbbbbbbbb",
    "bwwwwwwwwb",
    "bbbbbbbbbb",
    "bwwwwwwwwb",
    "bwbbwwbbwb",
    "bwwwwwwwwb",
    "bwbbwwbbwb",
    "bbbbbbbbbb",
  ],
  book: [
    "          ",
    "gggg  gggg",
    "gwwwggwwwg",
    "gwwwggwwwg",
    "gwwwggwwwg",
    "gwwwggwwwg",
    "gwwwggwwwg",
    "gggggggggg",
    "    gg    ",
  ],
  trophy: [
    "  pppppp  ",
    "pppwwppppp",
    "p ppwppp p",
    "p pppppp p",
    " pppppppp ",
    "   pppp   ",
    "    pp    ",
    "    pp    ",
    "  pppppp  ",
    "  pwwppp  ",
  ],
  bot: [
    "    gg    ",
    "    g     ",
    "  wwwwww  ",
    " wbbbbbbw ",
    "gw b  b wg",
    "gw g  g wg",
    " wbbbbbbw ",
    "  wwwwww  ",
    "  g ww g  ",
    "   g  g   ",
  ],
};
const ink = {
  g: "#4ee78a",
  o: "#dc8a23",
  y: "#ffce42",
  b: "#649eff",
  w: "#edfff6",
  p: "#bc92ff",
};
export function Pixel({ name }) {
  return (
    <svg
      aria-hidden="true"
      className={"pixel " + name}
      viewBox="0 0 10 10"
      shapeRendering="crispEdges"
    >
      {Object.entries(ink).map(([key, color]) => (
        <path
          key={key}
          fill={color}
          d={sprites[name]
            .map((row, y) =>
              [...row]
                .map((c, x) =>
                  c === key ? "M" + x + " " + y + "h1v1h-1z" : "",
                )
                .join(""),
            )
            .join("")}
        />
      ))}
    </svg>
  );
}
export function Dashboard({ money, upcoming, learned, taught, navigate }) {
  const hours = (minutes) =>
    Math.floor(minutes / 60) + (minutes % 60 ? ".5" : "") + " h";
  return (
    <section className="dashboard" aria-label="Your dashboard">
      {[
        ["coin", "Credits", money, "Wallet"],
        ["calendar", "Upcoming", upcoming, "My Sessions", "Booked"],
        ["book", "Learning", hours(learned), "My Sessions", "Completed"],
        ["trophy", "Teaching", hours(taught), "Mentor Desk", "Completed"],
      ].map(([name, label, value, page, tab]) => (
        <button
          key={label}
          className={"metric " + name + "Tile"}
          onClick={() => navigate(page, tab)}
        >
          <span className="tileIcon">
            <Pixel name={name} />
          </span>
          <span>
            <small>{label}</small>
            <strong>{value}</strong>
          </span>
          <I.ChevronRight />
        </button>
      ))}
    </section>
  );
}
export function Level({ xp }) {
  return (
    <span
      className="level"
      title="Earn one XP per completed minute of learning or teaching. Each level takes 100 XP."
    >
      <strong>LVL {Math.floor(xp / 100) + 1}</strong>
      <progress
        aria-label="Experience toward next level"
        value={xp % 100}
        max="100"
      />
      <span>{xp % 100} / 100 XP</span>
      <I.Info />
    </span>
  );
}
export function Steps({ step }) {
  return (
    <ol className="bookSteps" aria-label="Booking progress">
      {["Select slot", "Review", "Confirmed"].map((name, i) => (
        <li
          key={name}
          aria-current={step === i ? "step" : undefined}
          className={i <= step ? "reached" : ""}
        >
          <span>{i < step ? <I.Check /> : i + 1}</span>
          {name}
        </li>
      ))}
    </ol>
  );
}
export function Celebrate() {
  return (
    <div aria-hidden="true" className="celebrate">
      {Array.from({ length: 24 }, (_, i) => (
        <i
          key={i}
          style={{
            left: ((i * 37) % 100) + "%",
            background: Object.values(ink)[i % 6],
            animationDelay: (i % 7) * 0.05 + "s",
          }}
        />
      ))}
    </div>
  );
}
const guide = [
  [
    "Explore the marketplace",
    "Search by skill or mentor. Combine category and level filters to find a lesson you can afford.",
    "Select Figma",
  ],
  [
    "Choose a slot",
    "Pick an open time. You can hold three active bookings. Teaching and learning times can’t overlap.",
    "Book for 3 credits",
  ],
  [
    "Check your wallet",
    "Booking deducts credits immediately. Open Wallet to find the amount and booking ID. The mentor earns credits only on completion.",
    "Review cancellation",
  ],
  [
    "Cancel and get a refund",
    "At least two hours before the start, all 3 credits return. Later, half rounds down to 1 credit. Cancelling releases the slot.",
    "Try full refund",
  ],
  [
    "Complete a session",
    "Switch to Maya in the member menu. In Mentor Desk, mark a different, started lesson complete to earn the session cost.",
    "Complete practice session",
  ],
  [
    "Leave a review",
    "Switch to the learner and open My Sessions → To review. Choose 1–5 stars and add optional feedback. Each session gets one review.",
    "Finish tour",
  ],
];
export function Tour({ close }) {
  const [n, set] = useState(0),
    [stars, rate] = useState(0);
  const [title, copy, label] = guide[n];
  return (
    <section className="tour">
      <div className="split">
        <b className="green">Step {n + 1} of 6</b>
        <small>Practice only · No account changes</small>
      </div>
      <progress value={n + 1} max="6" aria-label="Tour progress" />
      <div aria-live="polite">
        <h2>{title}</h2>
        <p>{copy}</p>
      </div>
      <div className="practice">
        {n < 2 ? (
          <>
            <img src={window.skillImages?.[0] || "/0.jpg"} alt="" />
            <strong>UI/UX Design in Figma</strong>
            <small>Maya Chen · Beginner · 60 min</small>
            {n === 1 && (
              <b className="green">
                <I.CalendarDays />
                Today’s example · Starts in 5 hours
              </b>
            )}
          </>
        ) : n === 2 ? (
          <>
            <Pixel name="coin" />
            <h2>10 → 7 credits</h2>
            <small>Booking #DEMO-01 · Figma · −3 credits</small>
          </>
        ) : n === 3 ? (
          <>
            <I.Undo2 />
            <h2>7 → 10 credits</h2>
            <small>5 hours before start · Full refund of 3 credits</small>
          </>
        ) : n === 4 ? (
          <>
            <small>Previous booking refunded · +3 credits</small>
            <h3>Figma with Noah</h3>
            <p>Booking #DEMO-02 · Started 30 minutes ago</p>
            <b className="green">Maya earns 3 credits</b>
          </>
        ) : (
          <>
            <b className="green">
              <I.CheckCircle />
              Completed · Maya earned 3 credits
            </b>
            <div className="actions starInput">
              {[1, 2, 3, 4, 5].map((i) => (
                <button
                  key={i}
                  aria-label={i + " practice stars"}
                  aria-pressed={stars === i}
                  onClick={() => rate(i)}
                >
                  <I.Star fill={i <= stars ? "currentColor" : "none"} />
                </button>
              ))}
            </div>
            <small>
              {stars
                ? stars + " out of 5 · Practice review"
                : "Try a rating as Noah"}
            </small>
          </>
        )}
      </div>
      <div className="actions">
        <button onClick={() => (n ? set(n - 1) : close())}>
          {n ? "Back" : "Skip"}
        </button>
        <button
          className="primary"
          onClick={() => (n === 5 ? close() : set(n + 1))}
        >
          {label}
          <I.ArrowRight />
        </button>
      </div>
    </section>
  );
}
