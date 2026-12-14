import React, { useState, useRef, useEffect } from "react";
import { Pause, Play } from "lucide-react";
import "@fontsource/jersey-10/latin-400.css";

const motion = () => matchMedia("(prefers-reduced-motion: reduce)");
const { sin, cos, round, floor, abs, PI } = Math;
const palette = {
  x: "#03151e",
  w: "#f5ffff",
  a: "#b0d9e4",
  b: "#618898",
  g: "#56ff82",
  l: "#d8ff9f",
  d: "#0e3040",
  s: "#089461",
};
const face = [
  "        xxx        ",
  "       xlg gx      ".replace("g g", "gg"),
  "       xgggx       ",
  "        xbx        ",
  "    xxxxxxxxxxx    ",
  "   xwwwwwwwwwwwx   ",
  "  xwwwaaaaaaawwwx  ",
  "  xwaxxxxxxxxxwax  ",
  " xxwxxxxxxxxxxxwxx ",
  "xaxwxxxdxxxxdxxwxax",
  "xgxwxxxxxxxxxxxwxgx",
  "xgxwxxxxxxxxxxxwxgx",
  "xsxwxxxxxxxxxxxwxsx",
  " xxaaxxxxxxxxxaaxx ",
  "  xbaaaaaaaaaaabx  ",
  "   xxbbbbbbbbbxx   ",
  "     xxxxxxxxx     ",
];
const body = [
  "   xxxxxxx   ",
  "  xwwwwwwwx  ",
  " xawxxgxxwax ",
  " xawxgggxwax ",
  "  xaxxsxxax  ",
  "  xbaaaaabx  ",
  "   xxxxxxx   ",
  "   xdx xdx   ",
  "   xxx xxx   ",
];
const arm = [" xxx ", "xwwwx", "xwaax", "xaabx", " xbx ", " xxx "];
function setup(canvas) {
  const ctx = canvas.getContext("2d", { alpha: false });
  let seed = 211;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const stars = Array.from({ length: 550 }, () => [
    random(),
    random(),
    random() * 6,
  ]);
  const peaks = Array.from({ length: 4 }, (_, k) =>
    Array.from({ length: 1024 }, (_, i) => {
      const a = (i * PI) / 512;
      return round(
        109 +
          15 * k +
          sin(a * 6 + k * 4) * 12 +
          sin(a * 13) * 6 +
          cos(a * 21 + k) * 3 +
          random() * 2,
      );
    }),
  );
  function box(x, y, w, h, c) {
    ctx.fillStyle = c;
    ctx.fillRect(round(x), round(y), w, h);
  }
  function glow(x, y, r, c) {
    let gr = ctx.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, c);
    gr.addColorStop(1, c.slice(0, 7) + "00");
    box(x - r, y - r, 2 * r, 2 * r, gr);
  }
  function sprite(rows, x, y) {
    rows.forEach((row, j) =>
      [...row].forEach((c, i) => {
        if (palette[c]) box(x + i * 3, y + j * 3, 3, 3, palette[c]);
      }),
    );
  }
  let px = 0,
    py = 0;
  return (t, aim, age) => {
    const w = canvas.width,
      h = canvas.height,
      compact = w < 320;
    const cx = w * 0.765,
      cy = 72;
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#060d21");
    sky.addColorStop(0.42, "#123648");
    sky.addColorStop(0.73, "#259a83");
    sky.addColorStop(1, "#041920");
    box(0, 0, w, h, sky);
    glow(cx, 90, 130, "#00ffa354");
    for (const [u, v, r] of stars) {
      const x = (u * w - ((t * (1 + r * 0.3)) % w) + w) % w,
        y = v * 121;
      ctx.globalAlpha = 0.56 + 0.43 * sin(t * 2 + r * 17);
      box(x, y, 1, 1, "#d5ffff");
      if (r > 5.8) {
        box(x - 1, y, 3, 1, "#a5ffe0");
        box(x, y - 2, 1, 5, "#edffe1");
      }
    }
    ctx.globalAlpha = 1;
    const mx = w * 0.895,
      my = compact ? 26 : 36,
      R = compact ? 14 : 23;
    glow(mx, my, R * 3, "#46ffb59c");
    for (let i = -R; i <= R; i++) {
      const d = round(Math.sqrt(R * R - i * i));
      box(mx - d, my + i, d * 2, 1, i < 0 ? "#d5ffda" : "#92ffbf");
    }
    for (let i = 0; i < 24; i++) {
      let x = ((w * 1.5 + i * 72 - ((t * 4) % (w + 120))) % (w + 120)) - 60;
      box(x, 48 + ((i * 23) % 50), 12 + (i % 6) * 8, 1, "#80ffdc42");
    }
    const layers = ["#126064", "#0c414b", "#082b38", "#041923"];
    layers.forEach((color, k) => {
      const offset = floor(t * [3, 6, 12, 22][k]);
      for (let i = 0; i < w; i++) {
        const j = (i + offset) % 1024,
          y = peaks[k][j];
        box(i, y, 1, 180 - y, color);
        if (k >= 2 && j % 7 === 0) {
          const size = 5 + ((j * 17) % 11) + (k - 2) * 8;
          for (let m = 0; m < size; m++) {
            const d = floor(((m % 6) + m) * 0.19);
            box(i - d, y - size + m, 1 + d * 2, 1, color);
          }
        }
      }
    });
    for (const [u, v, r] of stars.slice(0, 100)) {
      const x = (u * w + w - ((t * (8 + r * 3)) % w)) % w,
        y = 97 + v * 80 + sin(t + r) * 4;
      if (r > 4) glow(x, y, 5, "#57ff8555");
      box(x, y, 1, 1, "#83ffac");
    }
    px += (aim.x - px) * 0.1;
    py += (aim.y - py) * 0.1;
    const lift = age < 0.85 ? sin((age / 0.85) * PI) * 19 : 0;
    const x = round(cx + sin(t * 1.25) * (compact ? 5 : 12) + px),
      y = round(cy + sin(t * 2.4) * 5 + py - lift);
    glow(x, y, 68, "#00ff9560");
    if (age < 0.9)
      for (let i = 0; i < 22; i++) {
        const d = age * 90 + 12,
          a = i * 2.4;
        box(
          x + cos(a) * d,
          y + sin(a) * d,
          2,
          2,
          i % 2 ? "#abff7a" : "#f5fff6",
        );
      }
    for (const side of [-1, 1]) {
      const jet = x + side * 6;
      glow(jet, y + 45, 22, "#31ff89bc");
      for (let i = 0; i < 7; i++) {
        const drop = (t * 43 + i * 6) % 42;
        box(jet + (sin(i * 4 + t) * drop) / 6, y + 35 + drop, 2, 2, "#50ff96");
      }
      box(
        jet - 3,
        y + 32,
        6,
        11 + round(lift * 0.6 + 3 * sin(t * 24 + side)),
        "#36ff88",
      );
      box(jet - 1, y + 32, 2, 9, "#f4ffae");
      sprite(
        arm,
        x - 7 + side * 23,
        y + 11 + sin(t * 3 + side) * 3 - lift * 0.7,
      );
    }
    sprite(body, x - 19, y + 9);
    sprite(face, x - 28, y - 39 + sin(t * 2));
    glow(x, y - 35, 10, "#5aff8388");
    const blink = t % 4.6 > 4.42;
    for (const side of [-1, 1]) {
      const ex = x + side * 10 + round(px * 0.17),
        ey = y - 9 + round(py * 0.15);
      glow(ex, ey, 10, "#37ff7966");
      box(ex - 3, ey - 3, 6, blink ? 2 : 10, "#4aff93");
      if (!blink) box(ex - 1, ey - 3, 2, 3, "#d9ffdd");
    }
    box(x - 3, y + 3, 7, 2, "#5aff8a");
    for (let i = 0; i < 3; i++) {
      const a = t * 0.85 + (i * 2 * PI) / 3,
        dx = x + cos(a) * (compact ? 43 : 79),
        dy = y + sin(a) * 48;
      if (abs(dx - x) < 31) continue;
      glow(dx, dy, 14, "#47ff8585");
      for (let j = -7; j <= 7; j++) {
        const d = round((7 - abs(j)) * (0.6 + 0.2 * cos(a * 4)));
        box(dx - d, dy + j, 2 * d + 1, 1, "#41f88c");
        box(dx - d, dy + j, d, 1, "#c4ffd7");
      }
    }
  };
}
export default function Arcade() {
  const ref = useRef(),
    control = useRef({ paused: motion().matches, x: 0, y: 0, boost: -9, t: 0 });
  const [paused, pause] = useState(control.current.paused);
  useEffect(() => {
    const c = ref.current,
      a = control.current,
      draw = setup(c);
    let frame,
      last = 0,
      visible = true;
    function loop(ms) {
      if (!visible || a.paused) return;
      if (ms - last >= 1000 / 45) {
        a.t += Math.min(0.06, (ms - last) / 1000);
        last = ms;
        draw(a.t, a, a.t - a.boost);
      }
      frame = requestAnimationFrame(loop);
    }
    function restart() {
      cancelAnimationFrame(frame);
      last = performance.now();
      loop(last);
    }
    function change(value) {
      a.paused = value;
      pause(value);
      localStorage.setItem("skill-motion", value ? "off" : "on");
      restart();
    }
    function pref(e) {
      change(e.matches);
    }
    const media = motion();
    a.change = change;
    if (!media.matches && localStorage.getItem("skill-motion") === "off") {
      a.paused = true;
      pause(true);
    }
    const resize = new ResizeObserver(() => {
      c.width = Math.round((180 * c.clientWidth) / c.clientHeight);
      draw(a.t, a, a.t - a.boost);
    });
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      restart();
    });
    resize.observe(c);
    observer.observe(c);
    media.addEventListener("change", pref);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      observer.disconnect();
      media.removeEventListener("change", pref);
    };
  }, []);
  const a = control.current;
  return (
    <>
      <canvas
        ref={ref}
        width="640"
        height="180"
        aria-hidden="true"
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          a.x =
            Math.max(
              -1,
              Math.min(1, ((e.clientX - r.left) / r.width - 0.765) * 5),
            ) * (r.width < 500 ? 6 : 20);
          a.y = ((e.clientY - r.top) / r.height - 0.5) * 25;
        }}
        onPointerLeave={() => {
          a.x = a.y = 0;
        }}
        onPointerDown={() => (a.boost = a.t)}
      />
      <button
        className="motion"
        aria-label={paused ? "Play animation" : "Pause animation"}
        onClick={() => a.change(!paused)}
      >
        {paused ? <Play /> : <Pause />}
      </button>
    </>
  );
}
