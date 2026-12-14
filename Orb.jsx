import React, { useEffect, useRef } from "react";
export default function Orb() {
  const ref = useRef();
  useEffect(() => {
    const c = ref.current,
      g = c.getContext("2d");
    g.setTransform(2, 0, 0, 2, 0, 0);
    g.clearRect(0, 0, 820, 320);
    let seed = 121,
      rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const { sin, cos, PI } = Math;
    g.globalCompositeOperation = "lighter";
    function glow(x, y, r, color) {
      let a = g.createRadialGradient(x, y, 0, x, y, r);
      a.addColorStop(0, color);
      a.addColorStop(1, "transparent");
      g.fillStyle = a;
      g.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    glow(520, 155, 320, "#00b94a55");
    for (let i = 0; i < 1200; i++) {
      let x = rnd() * 820,
        y = rnd() * 320;
      glow(x, y, rnd() * 2.6, "rgba(72,255,128," + rnd() * 0.75 + ")");
    }
    for (let j = 0; j < 64; j++) {
      g.beginPath();
      for (let x = 0; x <= 820; x += 2) {
        const y =
          182 +
          sin(x / 104 + j * 0.012) * 57 +
          cos(x / 57 + j * 0.026) * 26 +
          (j - 32) * (0.84 + 0.59 * sin(x / 79));
        g.lineTo(x, y);
      }
      g.lineWidth = 0.52;
      g.strokeStyle = "rgba(33,255,100," + (0.05 + 0.22 * (j / 64) ** 5) + ")";
      g.stroke();
    }
    g.globalCompositeOperation = "source-over";
    g.translate(523, 158);
    g.beginPath();
    g.arc(0, 0, 112, 0, 2 * PI);
    g.fillStyle = "#031809";
    g.fill();
    g.globalCompositeOperation = "lighter";
    glow(-50, -52, 146, "#00b34255");
    glow(40, 55, 95, "#0ada4744");
    for (let j = 0; j < 170; j++) {
      const a = (j / 170) * 2 * PI;
      g.beginPath();
      for (let i = 0; i <= 280; i++) {
        const t = (i / 280) * 2 * PI,
          r = 110 + 6 * sin(t * 3 + a * 2) + 3 * cos(5 * t - a);
        let x = r * cos(t),
          y = r * sin(t) * (0.68 + 0.3 * cos(a)) + 17 * sin(a + t * 2);
        let xx = x * cos(a * 0.5) - y * sin(a * 0.5),
          yy = y * cos(a * 0.5) + x * sin(a * 0.5);
        g.lineTo(xx, yy);
        if (rnd() < 0.42) {
          g.fillStyle = "rgba(103,255,140," + rnd() * 0.78 + ")";
          let size = rnd() * 1.5;
          g.fillRect(xx + rnd() * 5, yy + rnd() * 5, size, size);
        }
      }
      g.lineWidth = 0.55;
      g.strokeStyle = "rgba(37,255,88," + (0.034 + 0.07 * rnd()) + ")";
      g.stroke();
    }
    for (let j = 0; j < 6500; j++) {
      const a = rnd() * 2 * PI,
        r = rnd() ** 0.45 * 114;
      g.fillStyle = "rgba(100,255,125," + rnd() * 0.62 + ")";
      g.fillRect(r * cos(a), r * sin(a), 1, 1);
    }
    g.setTransform(2, 0, 0, 2, 0, 0);
  }, []);
  return <canvas aria-hidden="true" ref={ref} width="1640" height="640" />;
}
